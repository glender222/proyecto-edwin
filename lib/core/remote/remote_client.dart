import 'dart:async';
import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:web_socket_channel/web_socket_channel.dart';

import 'remote_models.dart';

typedef WebSocketChannelFactory = WebSocketChannel Function(Uri uri);

/// Contrato abstracto para controlar presentaciones de forma remota.
abstract class RemoteController extends ChangeNotifier {
  RemoteSessionState get state;

  Future<bool> connect(QrConnectionPayload payload);

  Future<void> sendCommand(RemoteCommandAction action);

  Future<void> disconnect();
}

/// Implementación real por WebSocket directo en red local o Wi-Fi.
class WebSocketRemoteController extends RemoteController {
  WebSocketRemoteController({WebSocketChannelFactory? channelFactory})
    : _channelFactory = channelFactory ?? WebSocketChannel.connect;

  final WebSocketChannelFactory _channelFactory;

  RemoteSessionState _state = const RemoteSessionState();
  WebSocketChannel? _channel;
  StreamSubscription<dynamic>? _subscription;
  Timer? _heartbeatTimer;
  Timer? _reconnectTimer;
  Completer<bool>? _joinCompleter;
  bool _manualDisconnect = false;
  bool _disposed = false;
  int _seq = 0;

  @override
  RemoteSessionState get state => _state;

  void _updateState(RemoteSessionState next) {
    if (_disposed) return;
    _state = next;
    notifyListeners();
  }

  @override
  Future<bool> connect(QrConnectionPayload payload) async {
    _manualDisconnect = false;
    _reconnectTimer?.cancel();
    await _closeChannel();

    _updateState(
      _state.copyWith(
        phase: RemoteConnectionPhase.connecting,
        payload: payload,
        clearLastAck: true,
        clearError: true,
      ),
    );

    final completer = Completer<bool>();
    _joinCompleter = completer;

    try {
      final channel = _channelFactory(Uri.parse(payload.wsUrl));
      _channel = channel;

      await channel.ready.timeout(const Duration(seconds: 5));

      _subscription = channel.stream.listen(
        _handleMessage,
        onError: (Object error) => _handleDisconnect('Error de red: $error'),
        onDone: () => _handleDisconnect('Conexión cerrada con la laptop'),
      );

      channel.sink.add(
        jsonEncode({
          'type': 'join',
          'role': 'remote',
          'room': payload.room,
          'token': payload.token,
        }),
      );

      _heartbeatTimer?.cancel();
      _heartbeatTimer = Timer.periodic(const Duration(seconds: 15), (_) {
        if (_state.isConnected) {
          _channel?.sink.add(jsonEncode({'type': 'ping'}));
        }
      });

      return await completer.future.timeout(
        const Duration(seconds: 5),
        onTimeout: () {
          _finishJoin(false);
          _updateState(
            _state.copyWith(
              phase: RemoteConnectionPhase.error,
              errorMessage: 'Tiempo agotado esperando respuesta de la laptop',
            ),
          );
          return false;
        },
      );
    } catch (error) {
      _finishJoin(false);
      _updateState(
        _state.copyWith(
          phase: RemoteConnectionPhase.error,
          errorMessage: 'No se pudo conectar a ${payload.wsUrl}',
        ),
      );
      return false;
    }
  }

  void _handleMessage(dynamic raw) {
    if (raw is! String) return;

    Map<String, dynamic> msg;
    try {
      final decoded = jsonDecode(raw);
      if (decoded is! Map<String, dynamic>) return;
      msg = decoded;
    } on FormatException {
      return;
    }

    final type = msg['type'] as String?;
    switch (type) {
      case 'joined':
        _updateState(
          _state.copyWith(
            phase: RemoteConnectionPhase.connected,
            clearError: true,
          ),
        );
        _finishJoin(true);
      case 'state':
        _updateState(
          _state.copyWith(
            currentSlide: (msg['currentSlide'] as num?)?.toInt(),
            totalSlides: (msg['totalSlides'] as num?)?.toInt(),
            remoteCount: (msg['remoteCount'] as num?)?.toInt(),
            injectKeysEnabled: msg['injectKeysEnabled'] as bool?,
          ),
        );
      case 'ack':
        final actionWire = msg['action'] as String?;
        final ok = msg['ok'] as bool? ?? true;
        final matched = RemoteCommandAction.values.where(
          (item) => item.wireName == actionWire,
        );
        final label = matched.isNotEmpty ? matched.first.label : actionWire;
        _updateState(
          _state.copyWith(
            lastAckLabel: ok ? '$label ✓' : 'Error al enviar $label',
            errorMessage: ok ? null : (msg['error'] as String?),
            clearError: ok,
          ),
        );
      case 'error':
        final code = msg['code'] as String?;
        final message = msg['message'] as String? ?? 'Error de conexión';
        if (code == 'AUTH_FAILED') {
          _manualDisconnect = true;
        }
        _updateState(
          _state.copyWith(
            phase: RemoteConnectionPhase.error,
            errorMessage: message,
          ),
        );
        _finishJoin(false);
    }
  }

  void _handleDisconnect(String reason) {
    _heartbeatTimer?.cancel();
    _finishJoin(false);

    if (_manualDisconnect || _disposed) {
      _updateState(_state.copyWith(phase: RemoteConnectionPhase.disconnected));
      return;
    }

    final activePayload = _state.payload;
    if (activePayload == null) {
      _updateState(
        _state.copyWith(
          phase: RemoteConnectionPhase.error,
          errorMessage: reason,
        ),
      );
      return;
    }

    _updateState(
      _state.copyWith(
        phase: RemoteConnectionPhase.reconnecting,
        errorMessage: reason,
      ),
    );

    _reconnectTimer?.cancel();
    _reconnectTimer = Timer(const Duration(seconds: 2), () {
      if (!_manualDisconnect && !_disposed && _state.payload != null) {
        connect(_state.payload!);
      }
    });
  }

  void _finishJoin(bool success) {
    final pending = _joinCompleter;
    if (pending != null && !pending.isCompleted) {
      pending.complete(success);
    }
    _joinCompleter = null;
  }

  @override
  Future<void> sendCommand(RemoteCommandAction action) async {
    final channel = _channel;
    if (channel == null || !_state.isConnected) {
      return;
    }
    _seq++;
    channel.sink.add(
      jsonEncode({'type': 'command', 'action': action.wireName, 'seq': _seq}),
    );
  }

  Future<void> _closeChannel() async {
    _heartbeatTimer?.cancel();
    _heartbeatTimer = null;
    await _subscription?.cancel();
    _subscription = null;
    await _channel?.sink.close();
    _channel = null;
  }

  @override
  Future<void> disconnect() async {
    _manualDisconnect = true;
    _reconnectTimer?.cancel();
    _finishJoin(false);
    await _closeChannel();
    _updateState(const RemoteSessionState());
  }

  @override
  void dispose() {
    _disposed = true;
    _manualDisconnect = true;
    _reconnectTimer?.cancel();
    _heartbeatTimer?.cancel();
    _subscription?.cancel();
    _channel?.sink.close();
    super.dispose();
  }
}
