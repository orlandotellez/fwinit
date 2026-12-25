// Widget tests for the app shell sidebar, bottom navigation and theme toggle.
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:fwiflu/core/providers/core_providers.dart';
import 'package:fwiflu/core/storage/key_value_store.dart';
import 'package:fwiflu/core/theme/app_colors.dart';
import 'package:fwiflu/core/theme/app_theme.dart';
import 'package:fwiflu/core/widgets/app_theme_toggle.dart';
import 'package:fwiflu/core/widgets/fwinit_logo.dart';
import 'package:fwiflu/features/shell/presentation/scaffold_with_nav_bar.dart';
import 'package:fwiflu/features/shell/presentation/widgets/app_sidebar.dart';
import 'package:fwiflu/l10n/l10n.dart';
import 'package:go_router/go_router.dart';

class _BranchPage extends StatelessWidget {
  const _BranchPage(this.label);

  final String label;

  @override
  Widget build(BuildContext context) {
    return Scaffold(body: Center(child: Text(label)));
  }
}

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

Future<GoRouter> _pumpShell(WidgetTester tester, {required Size size}) async {
  tester.view.physicalSize = size;
  tester.view.devicePixelRatio = 1.0;
  addTearDown(() {
    tester.view.resetPhysicalSize();
    tester.view.resetDevicePixelRatio();
  });

  final router = GoRouter(
    initialLocation: '/',
    routes: [
      StatefulShellRoute.indexedStack(
        builder: (context, state, navigationShell) =>
            ScaffoldWithNavBar(navigationShell: navigationShell),
        branches: [
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/',
                builder: (context, state) => const _BranchPage('Home content'),
              ),
            ],
          ),
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/posts',
                builder: (context, state) => const _BranchPage('Posts content'),
                routes: [
                  GoRoute(
                    path: ':id',
                    builder: (context, state) => _BranchPage(
                      'Post ${state.pathParameters['id']} content',
                    ),
                  ),
                ],
              ),
            ],
          ),
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/proyecto',
                builder: (context, state) =>
                    const _BranchPage('Project content'),
              ),
            ],
          ),
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/sistemas',
                builder: (context, state) =>
                    const _BranchPage('Systems content'),
              ),
            ],
          ),
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/profile',
                builder: (context, state) =>
                    const _BranchPage('Profile content'),
              ),
            ],
          ),
        ],
      ),
    ],
  );
  addTearDown(router.dispose);

  await tester.pumpWidget(
    ProviderScope(
      overrides: [keyValueStoreProvider.overrideWithValue(_MemoryStore())],
      child: MaterialApp.router(
        locale: const Locale('es'),
        theme: AppTheme.light(),
        localizationsDelegates: AppLocalizations.localizationsDelegates,
        supportedLocales: AppLocalizations.supportedLocales,
        routerConfig: router,
      ),
    ),
  );
  await tester.pumpAndSettle();
  return router;
}

void main() {
  group('ScaffoldWithNavBar', () {
    testWidgets('shows the left sidebar without a bottom bar on wide screens', (
      tester,
    ) async {
      await _pumpShell(tester, size: const Size(1200, 800));

      expect(find.byType(AppSidebar), findsOneWidget);
      expect(find.byType(NavigationBar), findsNothing);
      expect(tester.getSize(find.byType(AppSidebar)).width, 248);
      expect(find.byType(FwinitLogo), findsOneWidget);
      expect(find.text('Inicio'), findsOneWidget);
      expect(find.text('Publicaciones'), findsOneWidget);
      expect(find.text('Proyecto'), findsOneWidget);
      expect(find.text('Sistemas'), findsOneWidget);
      expect(find.text('Perfil'), findsOneWidget);
      expect(find.byIcon(Icons.home), findsOneWidget);
      expect(find.byIcon(Icons.article_outlined), findsOneWidget);
      expect(find.byIcon(Icons.folder_outlined), findsOneWidget);
      expect(find.byIcon(Icons.grid_view_outlined), findsOneWidget);
      expect(find.byIcon(Icons.person_outline), findsOneWidget);
      expect(find.byType(AppThemeToggle), findsOneWidget);
      expect(
        tester.widget<Icon>(find.byIcon(Icons.home)).color,
        AppPalette.light.accent,
      );
      expect(
        tester.widget<Icon>(find.byIcon(Icons.article_outlined)).color,
        AppPalette.light.textMuted,
      );
    });

    testWidgets('shows the sidebar at the 900px breakpoint', (tester) async {
      await _pumpShell(tester, size: const Size(900, 700));

      expect(find.byType(AppSidebar), findsOneWidget);
      expect(find.byType(NavigationBar), findsNothing);
      expect(find.byType(AppThemeToggle), findsOneWidget);
    });

    testWidgets('keeps the bottom bar without a sidebar on narrow screens', (
      tester,
    ) async {
      await _pumpShell(tester, size: const Size(899, 700));

      expect(find.byType(NavigationBar), findsOneWidget);
      expect(find.byType(AppSidebar), findsNothing);
      expect(find.text('Inicio'), findsOneWidget);
      expect(find.text('Publicaciones'), findsOneWidget);
      expect(find.text('Proyecto'), findsOneWidget);
      expect(find.text('Sistemas'), findsOneWidget);
      expect(find.text('Perfil'), findsOneWidget);
      expect(find.byType(AppThemeToggle), findsNothing);
    });

    testWidgets('tapping a sidebar destination switches branch', (
      tester,
    ) async {
      await _pumpShell(tester, size: const Size(1200, 800));

      expect(find.text('Home content'), findsOneWidget);

      await tester.tap(find.text('Publicaciones'));
      await tester.pumpAndSettle();

      expect(find.text('Posts content'), findsOneWidget);
      expect(find.text('Home content'), findsNothing);
      expect(find.byIcon(Icons.article), findsOneWidget);
      expect(find.byIcon(Icons.home_outlined), findsOneWidget);

      await tester.tap(find.text('Proyecto'));
      await tester.pumpAndSettle();

      expect(find.text('Project content'), findsOneWidget);
      expect(find.text('Posts content'), findsNothing);
      expect(find.byIcon(Icons.folder), findsOneWidget);

      await tester.tap(find.text('Sistemas'));
      await tester.pumpAndSettle();

      expect(find.text('Systems content'), findsOneWidget);
      expect(find.text('Project content'), findsNothing);
      expect(find.byIcon(Icons.grid_view), findsOneWidget);

      await tester.tap(find.text('Perfil'));
      await tester.pumpAndSettle();

      expect(find.text('Profile content'), findsOneWidget);
      expect(find.text('Systems content'), findsNothing);
    });

    testWidgets(
      're-tapping the active sidebar destination pops to branch root',
      (tester) async {
        final router = await _pumpShell(tester, size: const Size(1200, 800));

        router.push('/posts/1');
        await tester.pumpAndSettle();
        expect(find.text('Post 1 content'), findsOneWidget);

        await tester.tap(find.text('Publicaciones'));
        await tester.pumpAndSettle();

        expect(find.text('Posts content'), findsOneWidget);
        expect(find.text('Post 1 content'), findsNothing);
      },
    );
  });
}
