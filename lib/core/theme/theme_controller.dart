import 'package:flutter/material.dart';

/// Controlador liviano para gestionar el modo de tema (Sistema, Claro, Oscuro).
class ThemeController extends ChangeNotifier {
  ThemeController([ThemeMode initialMode = ThemeMode.system])
    : _themeMode = initialMode;

  ThemeMode _themeMode;

  ThemeMode get themeMode => _themeMode;

  void setThemeMode(ThemeMode mode) {
    if (_themeMode == mode) {
      return;
    }
    _themeMode = mode;
    notifyListeners();
  }
}

/// Expone [ThemeController] en el árbol de widgets sin dependencias externas.
class ThemeScope extends InheritedNotifier<ThemeController> {
  const ThemeScope({
    super.key,
    required ThemeController controller,
    required super.child,
  }) : super(notifier: controller);

  static ThemeController of(BuildContext context) {
    final scope = context.dependOnInheritedWidgetOfExactType<ThemeScope>();
    assert(scope != null, 'ThemeScope no encontrado en el árbol de widgets.');
    return scope!.notifier!;
  }
}
