import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:go_router/go_router.dart';

import '../../../core/remote/remote_client.dart';
import '../../../core/remote/remote_models.dart';
import '../../../core/router/app_router.dart';

/// Pantalla principal del control remoto ergonómico para exposiciones.
class RemoteScreen extends StatelessWidget {
  const RemoteScreen({super.key, required this.remoteController});

  final RemoteController remoteController;

  Future<void> _triggerAction(RemoteCommandAction action) async {
    switch (action) {
      case RemoteCommandAction.next:
        HapticFeedback.mediumImpact().ignore();
      case RemoteCommandAction.prev:
        HapticFeedback.lightImpact().ignore();
      case RemoteCommandAction.black:
      case RemoteCommandAction.start:
        HapticFeedback.selectionClick().ignore();
    }
    await remoteController.sendCommand(action);
  }

  Future<void> _disconnectAndReturn(BuildContext context) async {
    await remoteController.disconnect();
    if (context.mounted) {
      context.go(AppRoutes.connect);
    }
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colorScheme = theme.colorScheme;

    return AnimatedBuilder(
      animation: remoteController,
      builder: (context, _) {
        final state = remoteController.state;
        final canSend = state.isConnected;

        final (statusText, statusColor) = switch (state.phase) {
          RemoteConnectionPhase.connected => (
            'Conectado · Sala ${state.payload?.room ?? ''}',
            const Color(0xFF22C55E),
          ),
          RemoteConnectionPhase.connecting => (
            'Conectando...',
            colorScheme.tertiary,
          ),
          RemoteConnectionPhase.reconnecting => (
            'Reconectando con la laptop...',
            const Color(0xFFF59E0B),
          ),
          RemoteConnectionPhase.error => (
            state.errorMessage ?? 'Error de conexión',
            colorScheme.error,
          ),
          RemoteConnectionPhase.disconnected => (
            'Desconectado',
            colorScheme.onSurfaceVariant,
          ),
        };

        return PopScope(
          canPop: false,
          onPopInvokedWithResult: (didPop, _) {
            if (!didPop) {
              _disconnectAndReturn(context);
            }
          },
          child: Scaffold(
            appBar: AppBar(
              title: const Text('Control Remoto'),
              actions: [
                IconButton(
                  key: const Key('remote_disconnect_button'),
                  onPressed: () => _disconnectAndReturn(context),
                  icon: const Icon(Icons.qr_code_scanner),
                  tooltip: 'Cambiar presentación / Desconectar',
                ),
              ],
            ),
            body: SafeArea(
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Card(
                      child: Padding(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 16,
                          vertical: 14,
                        ),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              children: [
                                Container(
                                  width: 10,
                                  height: 10,
                                  decoration: BoxDecoration(
                                    color: statusColor,
                                    shape: BoxShape.circle,
                                  ),
                                ),
                                const SizedBox(width: 8),
                                Expanded(
                                  child: Text(
                                    statusText,
                                    key: const Key('remote_status_text'),
                                    style: theme.textTheme.titleSmall?.copyWith(
                                      fontWeight: FontWeight.w700,
                                    ),
                                  ),
                                ),
                                Text(
                                  state.injectKeysEnabled
                                      ? 'Teclas SO activas'
                                      : 'Solo demo web',
                                  style: theme.textTheme.labelSmall?.copyWith(
                                    color: colorScheme.primary,
                                  ),
                                ),
                              ],
                            ),
                            const SizedBox(height: 8),
                            Row(
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: [
                                Text(
                                  'Demo: Slide ${state.currentSlide} / ${state.totalSlides}',
                                  style: theme.textTheme.bodySmall?.copyWith(
                                    color: colorScheme.onSurfaceVariant,
                                  ),
                                ),
                                if (state.lastAckLabel != null)
                                  Text(
                                    state.lastAckLabel!,
                                    key: const Key('remote_last_ack_text'),
                                    style: theme.textTheme.bodySmall?.copyWith(
                                      color: colorScheme.primary,
                                      fontWeight: FontWeight.w600,
                                    ),
                                  ),
                              ],
                            ),
                          ],
                        ),
                      ),
                    ),
                    const SizedBox(height: 14),
                    SizedBox(
                      height: 112,
                      child: FilledButton.tonal(
                        key: const Key('remote_prev_button'),
                        onPressed: canSend
                            ? () => _triggerAction(RemoteCommandAction.prev)
                            : null,
                        style: FilledButton.styleFrom(
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(24),
                          ),
                        ),
                        child: const Row(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            Icon(Icons.arrow_back_rounded, size: 32),
                            SizedBox(width: 12),
                            Text(
                              'ATRÁS',
                              style: TextStyle(
                                fontSize: 22,
                                fontWeight: FontWeight.w700,
                                letterSpacing: 1,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                    const SizedBox(height: 14),
                    Expanded(
                      child: FilledButton(
                        key: const Key('remote_next_button'),
                        onPressed: canSend
                            ? () => _triggerAction(RemoteCommandAction.next)
                            : null,
                        style: FilledButton.styleFrom(
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(28),
                          ),
                        ),
                        child: const Column(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            Icon(Icons.arrow_forward_rounded, size: 64),
                            SizedBox(height: 10),
                            Text(
                              'SIGUIENTE',
                              style: TextStyle(
                                fontSize: 30,
                                fontWeight: FontWeight.w800,
                                letterSpacing: 1.5,
                              ),
                            ),
                            SizedBox(height: 4),
                            Text(
                              'Avanza diapositiva o animación',
                              style: TextStyle(fontSize: 13),
                            ),
                          ],
                        ),
                      ),
                    ),
                    const SizedBox(height: 14),
                    Row(
                      children: [
                        Expanded(
                          child: OutlinedButton.icon(
                            key: const Key('remote_start_button'),
                            onPressed: canSend
                                ? () =>
                                      _triggerAction(RemoteCommandAction.start)
                                : null,
                            icon: const Icon(Icons.play_arrow_rounded),
                            label: const Text('Iniciar (F5)'),
                          ),
                        ),
                        const SizedBox(width: 10),
                        Expanded(
                          child: OutlinedButton.icon(
                            key: const Key('remote_black_button'),
                            onPressed: canSend
                                ? () =>
                                      _triggerAction(RemoteCommandAction.black)
                                : null,
                            icon: const Icon(Icons.visibility_off_outlined),
                            label: const Text('Negro (B)'),
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            ),
          ),
        );
      },
    );
  }
}
