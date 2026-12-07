import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:proyecto_edwin/app/app.dart';
import 'package:proyecto_edwin/core/remote/remote_client.dart';
import 'package:proyecto_edwin/core/remote/remote_models.dart';

class FakeRemoteController extends RemoteController {
  RemoteSessionState _state = const RemoteSessionState();
  final List<RemoteCommandAction> sentActions = [];
  QrConnectionPayload? lastPayload;
  bool shouldSucceed = true;

  @override
  RemoteSessionState get state => _state;

  @override
  Future<bool> connect(QrConnectionPayload payload) async {
    lastPayload = payload;
    if (!shouldSucceed) {
      _state = _state.copyWith(
        phase: RemoteConnectionPhase.error,
        errorMessage: 'Sala o token incorrecto',
      );
      notifyListeners();
      return false;
    }
    _state = RemoteSessionState(
      phase: RemoteConnectionPhase.connected,
      payload: payload,
      currentSlide: 1,
      totalSlides: 5,
      remoteCount: 1,
      injectKeysEnabled: true,
    );
    notifyListeners();
    return true;
  }

  @override
  Future<void> sendCommand(RemoteCommandAction action) async {
    sentActions.add(action);
    var nextSlide = _state.currentSlide;
    if (action == RemoteCommandAction.next) {
      nextSlide = nextSlide >= _state.totalSlides ? 1 : nextSlide + 1;
    } else if (action == RemoteCommandAction.prev) {
      nextSlide = nextSlide <= 1 ? _state.totalSlides : nextSlide - 1;
    }
    _state = _state.copyWith(
      currentSlide: nextSlide,
      lastAckLabel: '${action.label} ✓',
    );
    notifyListeners();
  }

  @override
  Future<void> disconnect() async {
    _state = const RemoteSessionState();
    notifyListeners();
  }
}

void main() {
  testWidgets('Escanea QR simulado, navega al control remoto y envía comandos', (
    WidgetTester tester,
  ) async {
    final fakeController = FakeRemoteController();

    await tester.pumpWidget(
      ProyectoEdwinApp(
        remoteController: fakeController,
        scannerBuilder: (context, onQrScanned) {
          return Center(
            child: ElevatedButton(
              key: const Key('fake_qr_trigger'),
              onPressed: () {
                onQrScanned(
                  '{"v":1,"ws":"ws://192.168.1.45:3000/ws","room":"A8F2","token":"941205"}',
                );
              },
              child: const Text('Simular escaneo QR'),
            ),
          );
        },
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('Escanea el QR de tu laptop'), findsOneWidget);

    await tester.tap(find.byKey(const Key('fake_qr_trigger')));
    await tester.pumpAndSettle();

    expect(find.text('Control Remoto'), findsOneWidget);
    expect(find.text('Conectado · Sala A8F2'), findsOneWidget);
    expect(find.text('Demo: Slide 1 / 5'), findsOneWidget);

    await tester.tap(find.byKey(const Key('remote_next_button')));
    await tester.pumpAndSettle();
    expect(find.text('Demo: Slide 2 / 5'), findsOneWidget);
    expect(find.text('Siguiente (→) ✓'), findsOneWidget);

    await tester.tap(find.byKey(const Key('remote_prev_button')));
    await tester.pumpAndSettle();
    expect(find.text('Demo: Slide 1 / 5'), findsOneWidget);
    expect(find.text('Atrás (←) ✓'), findsOneWidget);

    await tester.tap(find.byKey(const Key('remote_black_button')));
    await tester.pumpAndSettle();

    await tester.tap(find.byKey(const Key('remote_start_button')));
    await tester.pumpAndSettle();

    expect(fakeController.sentActions, [
      RemoteCommandAction.next,
      RemoteCommandAction.prev,
      RemoteCommandAction.black,
      RemoteCommandAction.start,
    ]);

    await tester.tap(find.byKey(const Key('remote_disconnect_button')));
    await tester.pumpAndSettle();
    expect(find.text('Escanea el QR de tu laptop'), findsOneWidget);
  });

  testWidgets(
    'Permite conexión manual y muestra error si falla autenticación',
    (WidgetTester tester) async {
      final fakeController = FakeRemoteController()..shouldSucceed = false;

      await tester.pumpWidget(
        ProyectoEdwinApp(
          remoteController: fakeController,
          scannerBuilder: (context, onQrScanned) => const SizedBox.shrink(),
        ),
      );
      await tester.pumpAndSettle();

      await tester.tap(find.byKey(const Key('toggle_manual_button')));
      await tester.pumpAndSettle();

      await tester.enterText(
        find.byKey(const Key('manual_host_field')),
        '10.0.2.2:3000',
      );
      await tester.enterText(
        find.byKey(const Key('manual_room_field')),
        'A1B2',
      );
      await tester.enterText(
        find.byKey(const Key('manual_token_field')),
        '000000',
      );

      await tester.ensureVisible(
        find.byKey(const Key('manual_connect_button')),
      );
      await tester.pumpAndSettle();
      await tester.tap(find.byKey(const Key('manual_connect_button')));
      await tester.pumpAndSettle();

      expect(fakeController.lastPayload?.wsUrl, 'ws://10.0.2.2:3000/ws');
      expect(find.text('Sala o token incorrecto'), findsOneWidget);
    },
  );
}
