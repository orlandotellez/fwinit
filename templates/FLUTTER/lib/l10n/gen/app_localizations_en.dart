// ignore: unused_import
import 'package:intl/intl.dart' as intl;
import 'app_localizations.dart';

// ignore_for_file: type=lint

/// The translations for English (`en`).
class AppLocalizationsEn extends AppLocalizations {
  AppLocalizationsEn([String locale = 'en']) : super(locale);

  @override
  String get appTitle => 'fwiflu';

  @override
  String get appTagline =>
      'Clean Architecture, Riverpod and one design system for light and dark.';

  @override
  String get homeTitle => 'Home';

  @override
  String get homeWelcome => 'Start from a real design system.';

  @override
  String get homeSubtitle =>
      'Every colour, size and motion token is defined once, then spent everywhere.';

  @override
  String get homeCounterSubtitle => 'One screen, one synchronous Notifier.';

  @override
  String get homeComponentsSubtitle => 'Every shared widget, with its states.';

  @override
  String get homeDesignSubtitle => 'Tokens, colour, type, spacing and motion.';

  @override
  String get homeExamplesSection => 'Examples';

  @override
  String get counterTitle => 'Counter';

  @override
  String get counterReset => 'Reset';

  @override
  String get counterIncrement => 'Increment';

  @override
  String get counterDecrement => 'Decrement';

  @override
  String counterValue(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count times',
      one: 'once',
      zero: 'no times',
    );
    return 'You have pushed the button $_temp0';
  }

  @override
  String get postsTitle => 'Posts';

  @override
  String get postsSubtitle =>
      'Read from a remote API through the repository layer.';

  @override
  String get postDetailTitle => 'Post detail';

  @override
  String postAuthor(int userId) {
    return 'Author #$userId';
  }

  @override
  String get retry => 'Retry';

  @override
  String get cancel => 'Cancel';

  @override
  String get comingSoon => 'Coming soon.';

  @override
  String get emptyPosts => 'No posts to show yet.';

  @override
  String routeNotFound(String location) {
    return 'Page not found: $location';
  }

  @override
  String get tabHome => 'Home';

  @override
  String get tabPosts => 'Posts';

  @override
  String get tabProfile => 'Profile';

  @override
  String get tabProyecto => 'Project';

  @override
  String get tabSistemas => 'Systems';

  @override
  String get themeTooltipSystem => 'System theme';

  @override
  String get themeTooltipLight => 'Light theme';

  @override
  String get themeTooltipDark => 'Dark theme';

  @override
  String get proyectoTitle => 'Project';

  @override
  String get proyectoKicker => 'Flutter template';

  @override
  String get proyectoHeadline => 'Your project, already set up';

  @override
  String get proyectoIntro =>
      'This template ships with Flutter, Riverpod, go_router and a Clean Architecture base ready to scale. This is its real tree:';

  @override
  String get proyectoTreeLabel => 'fwiflu/';

  @override
  String get proyectoStartSection => 'Getting started';

  @override
  String get proyectoStartHeadline => 'Three steps and it runs';

  @override
  String proyectoStepNumber(int number) {
    return 'Step $number';
  }

  @override
  String get proyectoStepDepsTitle => 'Install dependencies';

  @override
  String get proyectoStepRunTitle => 'Set up the flavour and run';

  @override
  String get proyectoStepVerifyTitle => 'Verify';

  @override
  String get proyectoNoteTitle => 'Local config and flavours';

  @override
  String get proyectoNoteBody =>
      'Create config/dev.json from config/dev.example.json: dev, staging and prod flavours are injected with --dart-define-from-file (make run, make run-staging, make run-prod) or directly with flutter run --dart-define-from-file=config/dev.json. The Makefile bundles setup, l10n, test and verify.';

  @override
  String get sistemasTitle => 'Systems';

  @override
  String get sistemasKicker => 'Design';

  @override
  String sistemasHeadline(int count) {
    return '$count design systems';
  }

  @override
  String get sistemasIntro =>
      'Every system ships with the 8 management apps (barbershop, inventory, POS, scheduling, restaurant, finance, HR and CRM) and its template.json. fwinit design copies them complete into your project root.';

  @override
  String get sistemasCommandLabel => 'Command';

  @override
  String get sistemasFooterTitle => 'A whole system in one line';

  @override
  String sistemasAccentLabel(String name) {
    return 'Accent $name';
  }

  @override
  String get sistemaMd3Description =>
      'The base system: tokens, seven colour themes, light and dark.';

  @override
  String get sistemaHigDescription =>
      'Grouped lists, translucent sidebar and system accent.';

  @override
  String get sistemaSkillsetDescription =>
      'Neutral system with seven accents and hairline cards.';

  @override
  String get sistemaSkeletonDescription =>
      'Dark monochrome with pills, loading skeletons and an icon rail.';

  @override
  String get sistemaPastelDescription =>
      'Solid-colour sidebar, white panel and large soft cards.';

  @override
  String get sistemaConsoleDescription =>
      'Dark, dense console: sidebar tree, tables, charts and states.';

  @override
  String get sistemaFluentDescription =>
      'Fluent 2 alias tokens, Segoe UI Variable and layered shadows.';

  @override
  String get sistemaCajoraDescription =>
      'Dark commercial console with seven accent themes.';

  @override
  String get proyectoTreeRoot =>
      'Root of the Flutter app with Clean Architecture, Riverpod and the design system.';

  @override
  String get proyectoTreeLib => 'App Dart code: shell, core and features.';

  @override
  String get proyectoTreeMain => 'Entry point → bootstrap(App.new).';

  @override
  String get proyectoTreeBootstrap =>
      'Zone guard, global errors and DI overrides.';

  @override
  String get proyectoTreeApp => 'App shell: root widget and routing.';

  @override
  String get proyectoTreeAppFile =>
      'MaterialApp.router with theme, locale and go_router.';

  @override
  String get proyectoTreeRouter => 'go_router config and typed AppRoute enum.';

  @override
  String get proyectoTreeAppRoutes => 'Typed routes with their paths.';

  @override
  String get proyectoTreeAppRouter =>
      'Router with auth guard and 5 persistent branches.';

  @override
  String get proyectoTreeCore =>
      'Feature-agnostic cross-cutting building blocks.';

  @override
  String get proyectoTreeConfig => 'AppConfig read from --dart-define.';

  @override
  String get proyectoTreeError => 'Domain Failure and data Exceptions.';

  @override
  String get proyectoTreeNetwork => 'Dio client and interceptors.';

  @override
  String get proyectoTreeProviders =>
      'Infrastructure providers (Dio, storage).';

  @override
  String get proyectoTreeStorage =>
      'KeyValueStore and SecureStore abstractions.';

  @override
  String get proyectoTreeTheme =>
      'Design tokens, AppTheme and ThemeModeController.';

  @override
  String get proyectoTreeUtils => 'Result<T> and AppLogger.';

  @override
  String get proyectoTreeWidgets => 'Shared widget kit (barrel: widgets.dart).';

  @override
  String get proyectoTreeFeatures => 'One folder per feature, with its layers.';

  @override
  String get proyectoTreeAuth => 'Login and AuthController (no real backend).';

  @override
  String get proyectoTreeCounter =>
      'Example of synchronous state with a Notifier.';

  @override
  String get proyectoTreeHome => 'Home tab: dashboard and shortcuts.';

  @override
  String get proyectoTreeProfile => 'Profile tab: account, theme and logout.';

  @override
  String get proyectoTreePosts => 'Full network → domain → UI example.';

  @override
  String get proyectoTreeShell => 'ScaffoldWithNavBar and responsive sidebar.';

  @override
  String get proyectoTreeShowcase => 'Living gallery of the widget kit.';

  @override
  String get proyectoTreeGuides =>
      'Project and Systems screens with static data.';

  @override
  String get proyectoTreeL10n =>
      'ARB strings (es/en), generated output and l10n helper.';

  @override
  String get proyectoTreeArb => 'Spanish and English translation sources.';

  @override
  String get proyectoTreeGen =>
      'AppLocalizations classes generated by gen-l10n.';

  @override
  String get proyectoTreeL10nFile => 'context.l10n extension to read strings.';

  @override
  String get proyectoTreeConfigDir =>
      'Per-flavour config injected at build time.';

  @override
  String get proyectoTreeConfigDev => 'Example config for the dev flavour.';

  @override
  String get proyectoTreeConfigStaging =>
      'Example config for the staging flavour.';

  @override
  String get proyectoTreeConfigProd => 'Example config for the prod flavour.';

  @override
  String get proyectoTreeTest => 'Unit, network and widget tests.';

  @override
  String get proyectoTreeTestSupport => 'Shared helpers such as pumpApp.';

  @override
  String get proyectoTreeTestCore => 'Core, theme, storage and widget tests.';

  @override
  String get proyectoTreeTestFeatures => 'Per-feature tests mirroring lib/.';

  @override
  String get proyectoTreeAndroid => 'Flutter-generated Android project.';

  @override
  String get proyectoTreeIos => 'Flutter-generated iOS project.';

  @override
  String get proyectoTreeWeb => 'Flutter-generated web project.';

  @override
  String get proyectoTreeLinux => 'Linux desktop runner.';

  @override
  String get proyectoTreeMacos => 'macOS desktop runner.';

  @override
  String get proyectoTreeWindows => 'Windows desktop runner.';

  @override
  String get proyectoTreeMakefile =>
      'Shortcuts: setup, l10n, test, verify, run.';

  @override
  String get proyectoTreePubspec => 'Dependencies and Flutter configuration.';

  @override
  String get proyectoTreeAnalysisOptions => 'Strict analyzer rules and lints.';

  @override
  String get proyectoTreeL10nYaml => 'gen-l10n configuration.';

  @override
  String get proyectoTreeReadme =>
      'Installation, architecture and commands guide.';

  @override
  String get proyectoTreeAgents => 'Operational contract for AI agents.';

  @override
  String get proyectoTreeClaude => 'Claude Code entry point to AGENTS.md.';

  @override
  String get proyectoTreeContributing => 'Template contribution guide.';

  @override
  String get proyectoTreeTemplateJson =>
      'Template metadata for the fwinit CLI.';

  @override
  String get loginTitle => 'Welcome back';

  @override
  String get loginSubtitle =>
      'There is no backend yet. Sign in to see the navigation flow.';

  @override
  String get emailLabel => 'Email';

  @override
  String get emailInvalid => 'Enter a valid email address.';

  @override
  String get passwordLabel => 'Password';

  @override
  String get passwordTooShort => 'Password is too short.';

  @override
  String get showPassword => 'Show password';

  @override
  String get hidePassword => 'Hide password';

  @override
  String get loginButton => 'Sign in';

  @override
  String get logout => 'Log out';

  @override
  String get logoutConfirmTitle => 'Log out?';

  @override
  String get logoutConfirmMessage => 'You will need to sign in again.';

  @override
  String get guestName => 'Demo User';

  @override
  String get guestEmail => 'demo@example.com';

  @override
  String get profileAccountSection => 'Account';

  @override
  String get profileAppearanceSection => 'Appearance';

  @override
  String get themeModeLabel => 'Theme';

  @override
  String get themeModeSubtitle => 'Follows your device by default.';

  @override
  String get themeSystem => 'System';

  @override
  String get themeLight => 'Light';

  @override
  String get themeDark => 'Dark';

  @override
  String get profileNotifications => 'Notifications';

  @override
  String get profileAbout => 'About';

  @override
  String get profileAboutBody =>
      'Clean Architecture, Riverpod and one design system for light and dark.';

  @override
  String get componentsTitle => 'Components';

  @override
  String get componentsBrand => 'Brand';

  @override
  String get componentsFoundation => 'Foundation';

  @override
  String get componentsColors => 'Colour';

  @override
  String get componentsTypographySection => 'Typography';

  @override
  String get componentsSpacing => 'Spacing and radii';

  @override
  String get componentsMotion => 'Motion';

  @override
  String get componentsStates => 'States';

  @override
  String get componentsButtons => 'Buttons';

  @override
  String get componentsInputs => 'Inputs';

  @override
  String get componentsFeedback => 'Feedback';

  @override
  String get componentsData => 'Data display';

  @override
  String get componentsCardExample => 'Cards group related content.';

  @override
  String get errorNetwork => 'No internet connection. Please try again.';

  @override
  String get errorServer =>
      'Something went wrong on our end. Please try again later.';

  @override
  String get errorData => 'We received unexpected data. Please try again.';

  @override
  String get errorCache => 'Could not read local data.';

  @override
  String get errorUnknown => 'An unexpected error occurred.';
}
