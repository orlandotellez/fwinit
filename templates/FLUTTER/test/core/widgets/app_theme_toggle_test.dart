// Widget tests for the compact theme toggle and its narrow app bar wrapper.
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:fwiflu/core/providers/core_providers.dart';
import 'package:fwiflu/core/storage/key_value_store.dart';
import 'package:fwiflu/core/theme/app_theme.dart';
import 'package:fwiflu/core/theme/theme_controller.dart';
import 'package:fwiflu/core/widgets/app_theme_toggle.dart';
import 'package:fwiflu/l10n/l10n.dart';

class _MemoryStore implements KeyValueStore {
  final Map<String, String> _values = {};

  @override
  Future<String?> getString(String key) async => _values[key];

  @override
  Future<bool> setString(String key, String value) async {
    _values[key] = value;
    return true;
  }

  @override
  Future<bool?> getBool(String key) async => null;

  @override
  Future<bool> setBool(String key, {required bool value}) async => true;

  @override
  Future<bool> remove(String key) async => _values.remove(key) != null;

  @override
  Future<bool> clear() async {
    _values.clear();
    return true;
  }
}

Future<ProviderContainer> _pumpAction(
  WidgetTester tester, {
  required Size size,
}) async {
  tester.view.physicalSize = size;
  tester.view.devicePixelRatio = 1.0;
  addTearDown(() {
    tester.view.resetPhysicalSize();
    tester.view.resetDevicePixelRatio();
  });

  final container = ProviderContainer(
    overrides: [keyValueStoreProvider.overrideWithValue(_MemoryStore())],
  );
  addTearDown(container.dispose);

  await tester.pumpWidget(
    UncontrolledProviderScope(
      container: container,
      child: MaterialApp(
        theme: AppTheme.light(),
        darkTheme: AppTheme.dark(),
        localizationsDelegates: AppLocalizations.localizationsDelegates,
        supportedLocales: AppLocalizations.supportedLocales,
        home: Scaffold(
          appBar: AppBar(
            title: const Text('Test'),
            actions: const [AppThemeAction()],
          ),
        ),
      ),
    ),
  );
  await tester.pumpAndSettle();
  return container;
}

void main() {
  group('AppThemeAction', () {
    testWidgets('is hidden on wide screens', (tester) async {
      await _pumpAction(tester, size: const Size(900, 700));

      expect(find.byType(AppThemeAction), findsOneWidget);
      expect(find.byType(AppThemeToggle), findsNothing);
      expect(find.byIcon(Icons.dark_mode), findsNothing);
    });

    testWidgets('is visible in the app bar on narrow screens', (tester) async {
      await _pumpAction(tester, size: const Size(899, 700));

      expect(find.byType(AppThemeToggle), findsOneWidget);
      expect(find.byIcon(Icons.brightness_auto), findsOneWidget);
      expect(find.byIcon(Icons.light_mode), findsOneWidget);
      expect(find.byIcon(Icons.dark_mode), findsOneWidget);
    });

    testWidgets('tapping dark updates themeModeProvider', (tester) async {
      final container = await _pumpAction(tester, size: const Size(500, 700));

      expect(container.read(themeModeProvider), ThemeMode.system);

      await tester.tap(find.byIcon(Icons.dark_mode));
      await tester.pump();

      expect(container.read(themeModeProvider), ThemeMode.dark);
    });
  });
}
