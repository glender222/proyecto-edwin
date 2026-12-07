import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:go_router/go_router.dart';
import 'package:mobile_scanner/mobile_scanner.dart';

import '../../../core/remote/remote_client.dart';
import '../../../core/remote/remote_models.dart';
import '../../../core/router/app_router.dart';

typedef QrScannerBuilder =
    Widget Function(
      BuildContext context,
      void Function(String rawValue) onQrScanned,
    );

/// Pantalla inicial para emparejar con la laptop escaneando QR o por IP manual.
class ConnectScreen extends StatefulWidget {
  const ConnectScreen({
    super.key,
    required this.remoteController,
    this.scannerBuilder,
  });

  final RemoteController remoteController;
  final QrScannerBuilder? scannerBuilder;

  @override
  State<ConnectScreen> createState() => _ConnectScreenState();
}

class _ConnectScreenState extends State<ConnectScreen> {
  final TextEditingController _hostController = TextEditingController();
  final TextEditingController _roomController = TextEditingController();
  final TextEditingController _tokenController = TextEditingController();

  MobileScannerController? _scannerController;
  bool _showManualForm = false;
  bool _torchEnabled = false;
  bool _isHandlingScan = false;
  String? _localValidationError;

  bool get _supportsLiveCamera {
    if (widget.scannerBuilder != null) {
      return true;
    }
    if (kIsWeb) {
      return true;
    }
    return defaultTargetPlatform == TargetPlatform.android ||
        defaultTargetPlatform == TargetPlatform.iOS;
  }

  @override
  void initState() {
    super.initState();
    _showManualForm = !_supportsLiveCamera;
    if (_supportsLiveCamera && widget.scannerBuilder == null) {
      _scannerController = MobileScannerController(
        formats: const [BarcodeFormat.qrCode],
      );
    }
  }

  @override
  void dispose() {
    _hostController.dispose();
    _roomController.dispose();
    _tokenController.dispose();
    _scannerController?.dispose();
    super.dispose();
  }

  Future<void> _connectWithPayload(QrConnectionPayload payload) async {
    setState(() {
      _localValidationError = null;
    });

    final ok = await widget.remoteController.connect(payload);
    if (!mounted) return;

    if (ok) {
      HapticFeedback.mediumImpact();
      context.go(AppRoutes.remote);
    } else {
      HapticFeedback.heavyImpact();
    }
  }

  Future<void> _handleQrValue(String rawValue) async {
    if (_isHandlingScan) return;
    final parsed = QrConnectionPayload.tryParse(rawValue);
    if (parsed == null) {
      setState(() {
        _localValidationError =
            'El código QR no corresponde a una sesión válida de PresentaControl.';
      });
      return;
    }

    _isHandlingScan = true;
    try {
      await _connectWithPayload(parsed);
    } finally {
      if (mounted) {
        _isHandlingScan = false;
      }
    }
  }

  Future<void> _connectManual() async {
    final parsed = QrConnectionPayload.fromManualFields(
      hostOrUrl: _hostController.text,
      room: _roomController.text,
      token: _tokenController.text,
    );
    if (parsed == null) {
      setState(() {
        _localValidationError =
            'Completa IP/URL, sala y token (ej. 192.168.1.45:3000 o 10.0.2.2:3000).';
      });
      return;
    }
    await _connectWithPayload(parsed);
  }

  Future<void> _pasteQrJson() async {
    final data = await Clipboard.getData(Clipboard.kTextPlain);
    final raw = data?.text ?? '';
    final parsed = QrConnectionPayload.tryParse(raw);
    if (parsed == null) {
      if (!mounted) return;
      setState(() {
        _localValidationError =
            'El portapapeles no contiene un JSON válido del QR.';
      });
      return;
    }
    _hostController.text = parsed.wsUrl;
    _roomController.text = parsed.room;
    _tokenController.text = parsed.token;
    await _connectWithPayload(parsed);
  }

  Future<void> _toggleTorch() async {
    await _scannerController?.toggleTorch();
    if (!mounted) return;
    setState(() {
      _torchEnabled = !_torchEnabled;
    });
  }

  Widget _buildScannerSection(ThemeData theme) {
    if (!_supportsLiveCamera) {
      return Card(
        child: Padding(
          padding: const EdgeInsets.all(20),
          child: Row(
            children: [
              Icon(Icons.qr_code_2, size: 42, color: theme.colorScheme.primary),
              const SizedBox(width: 14),
              const Expanded(
                child: Text(
                  'Cámara QR disponible en Android/iOS/Web. '
                  'En escritorio usa conexión manual o pega el JSON del QR.',
                ),
              ),
            ],
          ),
        ),
      );
    }

    if (widget.scannerBuilder != null) {
      return SizedBox(
        height: 250,
        child: ClipRRect(
          borderRadius: BorderRadius.circular(20),
          child: widget.scannerBuilder!(context, _handleQrValue),
        ),
      );
    }

    return SizedBox(
      height: 280,
      child: ClipRRect(
        borderRadius: BorderRadius.circular(20),
        child: Stack(
          fit: StackFit.expand,
          children: [
            MobileScanner(
              controller: _scannerController,
              onDetect: (capture) {
                final raw = capture.barcodes.firstOrNull?.rawValue;
                if (raw != null) {
                  _handleQrValue(raw);
                }
              },
              errorBuilder: (context, error) {
                return ColoredBox(
                  color: theme.colorScheme.surfaceContainerHighest,
                  child: Center(
                    child: Padding(
                      padding: const EdgeInsets.all(20),
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Icon(
                            Icons.videocam_off_outlined,
                            size: 40,
                            color: theme.colorScheme.error,
                          ),
                          const SizedBox(height: 10),
                          Text(
                            'Sin acceso a la cámara (${error.errorCode.name}). '
                            'Usa la conexión manual debajo.',
                            textAlign: TextAlign.center,
                          ),
                        ],
                      ),
                    ),
                  ),
                );
              },
            ),
            IgnorePointer(
              child: Center(
                child: Container(
                  width: 190,
                  height: 190,
                  decoration: BoxDecoration(
                    border: Border.all(
                      color: theme.colorScheme.primary,
                      width: 3,
                    ),
                    borderRadius: BorderRadius.circular(18),
                  ),
                ),
              ),
            ),
            Positioned(
              right: 12,
              bottom: 12,
              child: IconButton.filledTonal(
                onPressed: _toggleTorch,
                icon: Icon(_torchEnabled ? Icons.flash_on : Icons.flash_off),
                tooltip: 'Linterna',
              ),
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colorScheme = theme.colorScheme;

    return AnimatedBuilder(
      animation: widget.remoteController,
      builder: (context, _) {
        final remoteState = widget.remoteController.state;
        final isConnecting =
            remoteState.phase == RemoteConnectionPhase.connecting;
        final errorText = _localValidationError ?? remoteState.errorMessage;

        return Scaffold(
          appBar: AppBar(title: const Text('SlideQR')),
          body: ListView(
            padding: const EdgeInsets.all(16),
            children: [
              Text(
                'Escanea el QR de tu laptop',
                style: theme.textTheme.headlineSmall?.copyWith(
                  fontWeight: FontWeight.w700,
                ),
              ),
              const SizedBox(height: 6),
              Text(
                'Abre el receptor en tu laptop, escanea el QR y controla '
                'PowerPoint, Canva, Google Slides o PDF desde aquí.',
                style: theme.textTheme.bodyMedium?.copyWith(
                  color: colorScheme.onSurfaceVariant,
                ),
              ),
              const SizedBox(height: 16),
              _buildScannerSection(theme),
              const SizedBox(height: 14),
              if (errorText != null) ...[
                Card(
                  color: colorScheme.errorContainer,
                  child: Padding(
                    padding: const EdgeInsets.all(14),
                    child: Row(
                      children: [
                        Icon(
                          Icons.error_outline,
                          color: colorScheme.onErrorContainer,
                        ),
                        const SizedBox(width: 10),
                        Expanded(
                          child: Text(
                            errorText,
                            style: TextStyle(
                              color: colorScheme.onErrorContainer,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
                const SizedBox(height: 12),
              ],
              if (isConnecting) ...[
                const LinearProgressIndicator(),
                const SizedBox(height: 12),
              ],
              Row(
                children: [
                  Expanded(
                    child: OutlinedButton.icon(
                      key: const Key('toggle_manual_button'),
                      onPressed: () {
                        setState(() {
                          _showManualForm = !_showManualForm;
                        });
                      },
                      icon: Icon(
                        _showManualForm
                            ? Icons.keyboard_arrow_up
                            : Icons.edit_outlined,
                      ),
                      label: Text(
                        _showManualForm
                            ? 'Ocultar conexión manual'
                            : 'Ingresar IP manualmente',
                      ),
                    ),
                  ),
                  const SizedBox(width: 10),
                  IconButton.outlined(
                    key: const Key('paste_qr_json_button'),
                    onPressed: isConnecting ? null : _pasteQrJson,
                    icon: const Icon(Icons.content_paste_go),
                    tooltip: 'Pegar JSON del QR',
                  ),
                ],
              ),
              if (_showManualForm) ...[
                const SizedBox(height: 12),
                Card(
                  child: Padding(
                    padding: const EdgeInsets.all(16),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        Text(
                          'Conexión manual (respaldo / emulador)',
                          style: theme.textTheme.titleMedium,
                        ),
                        const SizedBox(height: 12),
                        TextField(
                          key: const Key('manual_host_field'),
                          controller: _hostController,
                          decoration: const InputDecoration(
                            labelText: 'IP o URL WebSocket',
                            hintText: '192.168.1.45:3000 o 10.0.2.2:3000',
                            prefixIcon: Icon(Icons.wifi),
                          ),
                          keyboardType: TextInputType.url,
                        ),
                        const SizedBox(height: 10),
                        Row(
                          children: [
                            Expanded(
                              child: TextField(
                                key: const Key('manual_room_field'),
                                controller: _roomController,
                                textCapitalization:
                                    TextCapitalization.characters,
                                decoration: const InputDecoration(
                                  labelText: 'Sala',
                                  hintText: 'A8F2',
                                ),
                              ),
                            ),
                            const SizedBox(width: 10),
                            Expanded(
                              child: TextField(
                                key: const Key('manual_token_field'),
                                controller: _tokenController,
                                keyboardType: TextInputType.number,
                                decoration: const InputDecoration(
                                  labelText: 'Token',
                                  hintText: '6 dígitos',
                                ),
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 14),
                        FilledButton.icon(
                          key: const Key('manual_connect_button'),
                          onPressed: isConnecting ? null : _connectManual,
                          icon: const Icon(Icons.link),
                          label: Text(
                            isConnecting ? 'Conectando...' : 'Conectar ahora',
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ],
            ],
          ),
        );
      },
    );
  }
}
