import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:proyecto_edwin/core/remote/remote_client.dart';
import 'package:proyecto_edwin/core/remote/remote_models.dart';

void main() {
  group('QrConnectionPayload', () {
    test('parsea JSON válido generado por la web del receptor', () {
      const raw =
          '{"v":1,"ws":"ws://192.168.1.45:3000/ws","room":"a8f2","token":"941205"}';

      final parsed = QrConnectionPayload.tryParse(raw);

      expect(parsed, isNotNull);
      expect(parsed!.wsUrl, 'ws://192.168.1.45:3000/ws');
      expect(parsed.room, 'A8F2');
      expect(parsed.token, '941205');
    });

    test('rechaza payloads inválidos o sin esquema ws/wss', () {
      expect(QrConnectionPayload.tryParse('not-json'), isNull);
      expect(
        QrConnectionPayload.tryParse(
          '{"ws":"http://192.168.1.45:3000","room":"A8F2","token":"123"}',
        ),
        isNull,
      );
      expect(
        QrConnectionPayload.tryParse(
          '{"ws":"ws://192.168.1.45:3000/ws","room":"","token":"123"}',
        ),
        isNull,
      );
    });

    test('normaliza dirección manual con o sin esquema/puerto/ruta', () {
      final onlyIp = QrConnectionPayload.fromManualFields(
        hostOrUrl: '192.168.1.45',
        room: 'b1c2',
        token: '654321',
      );
      expect(onlyIp?.wsUrl, 'ws://192.168.1.45:3000/ws');
      expect(onlyIp?.room, 'B1C2');

      final hostPort = QrConnectionPayload.fromManualFields(
        hostOrUrl: '10.0.2.2:3000',
        room: 'A1B2',
        token: '111222',
      );
      expect(hostPort?.wsUrl, 'ws://10.0.2.2:3000/ws');

      final fullWss = QrConnectionPayload.fromManualFields(
        hostOrUrl: 'wss://presenta.example.com',
        room: 'Z9Y8',
        token: '999888',
      );
      expect(fullWss?.wsUrl, 'wss://presenta.example.com/ws');
    });
  });

  group('WebSocketRemoteController', () {
    test(
      'conecta, autentica y recibe ack de comandos por WebSocket real',
      () async {
        final server = await HttpServer.bind(InternetAddress.loopbackIPv4, 0);
        addTearDown(() async => server.close(force: true));

        final received = <Map<String, dynamic>>[];
        server.listen((request) async {
          if (request.uri.path == '/ws') {
            final socket = await WebSocketTransformer.upgrade(request);
            socket.listen((raw) {
              final msg = jsonDecode(raw as String) as Map<String, dynamic>;
              received.add(msg);
              if (msg['type'] == 'join') {
                socket.add(jsonEncode({'type': 'joined', 'room': 'A8F2'}));
                socket.add(
                  jsonEncode({
                    'type': 'state',
                    'currentSlide': 1,
                    'totalSlides': 5,
                    'remoteCount': 1,
                    'injectKeysEnabled': true,
                  }),
                );
              } else if (msg['type'] == 'command') {
                socket.add(
                  jsonEncode({
                    'type': 'ack',
                    'seq': msg['seq'],
                    'action': msg['action'],
                    'ok': true,
                  }),
                );
              }
            });
          }
        });

        final controller = WebSocketRemoteController();
        addTearDown(controller.dispose);

        final ok = await controller.connect(
          QrConnectionPayload(
            wsUrl: 'ws://127.0.0.1:${server.port}/ws',
            room: 'A8F2',
            token: '941205',
          ),
        );

        expect(ok, isTrue);
        expect(controller.state.isConnected, isTrue);

        await controller.sendCommand(RemoteCommandAction.next);
        await Future<void>.delayed(const Duration(milliseconds: 50));

        expect(controller.state.lastAckLabel, 'Siguiente (→) ✓');
        expect(
          received.any((m) => m['type'] == 'command' && m['action'] == 'next'),
          isTrue,
        );

        await controller.disconnect();
        expect(controller.state.phase, RemoteConnectionPhase.disconnected);
      },
    );
  });
}
