import 'package:go_router/go_router.dart';

import '../../features/connect/presentation/connect_screen.dart';
import '../../features/remote/presentation/remote_screen.dart';
import '../remote/remote_client.dart';

/// Rutas principales de la aplicación de control remoto.
abstract final class AppRoutes {
  static const String connect = '/';
  static const String remote = '/remote';
}

/// Enrutador principal entre emparejamiento QR y control remoto.
GoRouter createAppRouter({
  required RemoteController remoteController,
  QrScannerBuilder? scannerBuilder,
}) {
  return GoRouter(
    initialLocation: AppRoutes.connect,
    routes: [
      GoRoute(
        path: AppRoutes.connect,
        builder: (context, state) => ConnectScreen(
          remoteController: remoteController,
          scannerBuilder: scannerBuilder,
        ),
      ),
      GoRoute(
        path: AppRoutes.remote,
        builder: (context, state) =>
            RemoteScreen(remoteController: remoteController),
      ),
    ],
  );
}
