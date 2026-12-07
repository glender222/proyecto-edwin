import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../core/config/app_config.dart';
import '../core/remote/remote_client.dart';
import '../core/router/app_router.dart';
import '../core/theme/app_theme.dart';
import '../core/theme/theme_controller.dart';
import '../features/connect/presentation/connect_screen.dart';

/// Widget raíz que conecta enrutamiento, tema y controlador WebSocket.
class ProyectoEdwinApp extends StatefulWidget {
  const ProyectoEdwinApp({
    super.key,
    this.initialThemeMode = ThemeMode.dark,
    this.remoteController,
    this.scannerBuilder,
  });

  final ThemeMode initialThemeMode;
  final RemoteController? remoteController;
  final QrScannerBuilder? scannerBuilder;

  @override
  State<ProyectoEdwinApp> createState() => _ProyectoEdwinAppState();
}

class _ProyectoEdwinAppState extends State<ProyectoEdwinApp> {
  late final ThemeController _themeController;
  late final RemoteController _remoteController;
  late final bool _ownsRemoteController;
  late final GoRouter _router;

  @override
  void initState() {
    super.initState();
    _themeController = ThemeController(widget.initialThemeMode);
    _ownsRemoteController = widget.remoteController == null;
    _remoteController = widget.remoteController ?? WebSocketRemoteController();
    _router = createAppRouter(
      remoteController: _remoteController,
      scannerBuilder: widget.scannerBuilder,
    );
  }

  @override
  void dispose() {
    _router.dispose();
    if (_ownsRemoteController) {
      _remoteController.dispose();
    }
    _themeController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return ThemeScope(
      controller: _themeController,
      child: AnimatedBuilder(
        animation: _themeController,
        builder: (context, _) {
          return MaterialApp.router(
            title: AppConfig.appName,
            debugShowCheckedModeBanner: false,
            theme: AppTheme.light(),
            darkTheme: AppTheme.dark(),
            themeMode: _themeController.themeMode,
            routerConfig: _router,
          );
        },
      ),
    );
  }
}
