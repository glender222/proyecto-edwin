import 'dart:convert';

/// Acciones soportadas entre el control remoto móvil y el receptor de la laptop.
enum RemoteCommandAction {
  next('next', 'Siguiente (→)'),
  prev('prev', 'Atrás (←)'),
  black('black', 'Pantalla negra (B)'),
  start('start', 'Iniciar (F5)');

  const RemoteCommandAction(this.wireName, this.label);

  final String wireName;
  final String label;
}

/// Estado del ciclo de vida de la conexión WebSocket.
enum RemoteConnectionPhase {
  disconnected,
  connecting,
  connected,
  reconnecting,
  error,
}

/// Datos de emparejamiento contenidos en el QR o ingresados manualmente.
class QrConnectionPayload {
  const QrConnectionPayload({
    required this.wsUrl,
    required this.room,
    required this.token,
  });

  final String wsUrl;
  final String room;
  final String token;

  /// Parsea el JSON crudo obtenido al escanear el código QR de la web.
  static QrConnectionPayload? tryParse(String raw) {
    final trimmed = raw.trim();
    if (trimmed.isEmpty) {
      return null;
    }

    try {
      final decoded = jsonDecode(trimmed);
      if (decoded is! Map<String, dynamic>) {
        return null;
      }

      final ws = (decoded['ws'] as String?)?.trim() ?? '';
      final room = (decoded['room'] as String?)?.trim().toUpperCase() ?? '';
      final token = (decoded['token'] as String?)?.trim() ?? '';

      final uri = Uri.tryParse(ws);
      if (uri == null ||
          (uri.scheme != 'ws' && uri.scheme != 'wss') ||
          uri.host.isEmpty ||
          room.isEmpty ||
          token.isEmpty) {
        return null;
      }

      return QrConnectionPayload(wsUrl: ws, room: room, token: token);
    } on FormatException {
      return null;
    }
  }

  /// Normaliza dirección IP o URL WebSocket ingresada manualmente.
  static QrConnectionPayload? fromManualFields({
    required String hostOrUrl,
    required String room,
    required String token,
  }) {
    final cleanHost = hostOrUrl.trim();
    final cleanRoom = room.trim().toUpperCase();
    final cleanToken = token.trim();

    if (cleanHost.isEmpty || cleanRoom.isEmpty || cleanToken.isEmpty) {
      return null;
    }

    String normalizedUrl;
    if (cleanHost.startsWith('ws://') || cleanHost.startsWith('wss://')) {
      final parsed = Uri.tryParse(cleanHost);
      if (parsed == null || parsed.host.isEmpty) {
        return null;
      }
      final withPath = parsed.path.isEmpty || parsed.path == '/'
          ? parsed.replace(path: '/ws')
          : parsed;
      normalizedUrl = withPath.toString();
    } else {
      final hasPort = cleanHost.contains(':');
      final candidate = hasPort
          ? 'ws://$cleanHost/ws'
          : 'ws://$cleanHost:3000/ws';
      final parsed = Uri.tryParse(candidate);
      if (parsed == null || parsed.host.isEmpty) {
        return null;
      }
      normalizedUrl = parsed.toString();
    }

    return QrConnectionPayload(
      wsUrl: normalizedUrl,
      room: cleanRoom,
      token: cleanToken,
    );
  }
}

/// Estado observable en tiempo real de la sesión remota.
class RemoteSessionState {
  const RemoteSessionState({
    this.phase = RemoteConnectionPhase.disconnected,
    this.payload,
    this.currentSlide = 1,
    this.totalSlides = 5,
    this.remoteCount = 0,
    this.injectKeysEnabled = true,
    this.lastAckLabel,
    this.errorMessage,
  });

  final RemoteConnectionPhase phase;
  final QrConnectionPayload? payload;
  final int currentSlide;
  final int totalSlides;
  final int remoteCount;
  final bool injectKeysEnabled;
  final String? lastAckLabel;
  final String? errorMessage;

  bool get isConnected => phase == RemoteConnectionPhase.connected;

  RemoteSessionState copyWith({
    RemoteConnectionPhase? phase,
    QrConnectionPayload? payload,
    bool clearPayload = false,
    int? currentSlide,
    int? totalSlides,
    int? remoteCount,
    bool? injectKeysEnabled,
    String? lastAckLabel,
    bool clearLastAck = false,
    String? errorMessage,
    bool clearError = false,
  }) {
    return RemoteSessionState(
      phase: phase ?? this.phase,
      payload: clearPayload ? null : (payload ?? this.payload),
      currentSlide: currentSlide ?? this.currentSlide,
      totalSlides: totalSlides ?? this.totalSlides,
      remoteCount: remoteCount ?? this.remoteCount,
      injectKeysEnabled: injectKeysEnabled ?? this.injectKeysEnabled,
      lastAckLabel: clearLastAck ? null : (lastAckLabel ?? this.lastAckLabel),
      errorMessage: clearError ? null : (errorMessage ?? this.errorMessage),
    );
  }
}
