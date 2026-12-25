import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:intl/intl.dart' as intl;

import 'app_localizations_en.dart';
import 'app_localizations_es.dart';

// ignore_for_file: type=lint

/// Callers can lookup localized strings with an instance of AppLocalizations
/// returned by `AppLocalizations.of(context)`.
///
/// Applications need to include `AppLocalizations.delegate()` in their app's
/// `localizationDelegates` list, and the locales they support in the app's
/// `supportedLocales` list. For example:
///
/// ```dart
/// import 'gen/app_localizations.dart';
///
/// return MaterialApp(
///   localizationsDelegates: AppLocalizations.localizationsDelegates,
///   supportedLocales: AppLocalizations.supportedLocales,
///   home: MyApplicationHome(),
/// );
/// ```
///
/// ## Update pubspec.yaml
///
/// Please make sure to update your pubspec.yaml to include the following
/// packages:
///
/// ```yaml
/// dependencies:
///   # Internationalization support.
///   flutter_localizations:
///     sdk: flutter
///   intl: any # Use the pinned version from flutter_localizations
///
///   # Rest of dependencies
/// ```
///
/// ## iOS Applications
///
/// iOS applications define key application metadata, including supported
/// locales, in an Info.plist file that is built into the application bundle.
/// To configure the locales supported by your app, you’ll need to edit this
/// file.
///
/// First, open your project’s ios/Runner.xcworkspace Xcode workspace file.
/// Then, in the Project Navigator, open the Info.plist file under the Runner
/// project’s Runner folder.
///
/// Next, select the Information Property List item, select Add Item from the
/// Editor menu, then select Localizations from the pop-up menu.
///
/// Select and expand the newly-created Localizations item then, for each
/// locale your application supports, add a new item and select the locale
/// you wish to add from the pop-up menu in the Value field. This list should
/// be consistent with the languages listed in the AppLocalizations.supportedLocales
/// property.
abstract class AppLocalizations {
  AppLocalizations(String locale)
    : localeName = intl.Intl.canonicalizedLocale(locale.toString());

  final String localeName;

  static AppLocalizations of(BuildContext context) {
    return Localizations.of<AppLocalizations>(context, AppLocalizations)!;
  }

  static const LocalizationsDelegate<AppLocalizations> delegate =
      _AppLocalizationsDelegate();

  /// A list of this localizations delegate along with the default localizations
  /// delegates.
  ///
  /// Returns a list of localizations delegates containing this delegate along with
  /// GlobalMaterialLocalizations.delegate, GlobalCupertinoLocalizations.delegate,
  /// and GlobalWidgetsLocalizations.delegate.
  ///
  /// Additional delegates can be added by appending to this list in
  /// MaterialApp. This list does not have to be used at all if a custom list
  /// of delegates is preferred or required.
  static const List<LocalizationsDelegate<dynamic>> localizationsDelegates =
      <LocalizationsDelegate<dynamic>>[
        delegate,
        GlobalMaterialLocalizations.delegate,
        GlobalCupertinoLocalizations.delegate,
        GlobalWidgetsLocalizations.delegate,
      ];

  /// A list of this localizations delegate's supported locales.
  static const List<Locale> supportedLocales = <Locale>[
    Locale('en'),
    Locale('es'),
  ];

  /// The application title
  ///
  /// In en, this message translates to:
  /// **'fwiflu'**
  String get appTitle;

  /// No description provided for @appTagline.
  ///
  /// In en, this message translates to:
  /// **'Clean Architecture, Riverpod and one design system for light and dark.'**
  String get appTagline;

  /// No description provided for @homeTitle.
  ///
  /// In en, this message translates to:
  /// **'Home'**
  String get homeTitle;

  /// No description provided for @homeWelcome.
  ///
  /// In en, this message translates to:
  /// **'Start from a real design system.'**
  String get homeWelcome;

  /// No description provided for @homeSubtitle.
  ///
  /// In en, this message translates to:
  /// **'Every colour, size and motion token is defined once, then spent everywhere.'**
  String get homeSubtitle;

  /// No description provided for @homeCounterSubtitle.
  ///
  /// In en, this message translates to:
  /// **'One screen, one synchronous Notifier.'**
  String get homeCounterSubtitle;

  /// No description provided for @homeComponentsSubtitle.
  ///
  /// In en, this message translates to:
  /// **'Every shared widget, with its states.'**
  String get homeComponentsSubtitle;

  /// No description provided for @homeDesignSubtitle.
  ///
  /// In en, this message translates to:
  /// **'Tokens, colour, type, spacing and motion.'**
  String get homeDesignSubtitle;

  /// No description provided for @homeExamplesSection.
  ///
  /// In en, this message translates to:
  /// **'Examples'**
  String get homeExamplesSection;

  /// No description provided for @counterTitle.
  ///
  /// In en, this message translates to:
  /// **'Counter'**
  String get counterTitle;

  /// No description provided for @counterReset.
  ///
  /// In en, this message translates to:
  /// **'Reset'**
  String get counterReset;

  /// No description provided for @counterIncrement.
  ///
  /// In en, this message translates to:
  /// **'Increment'**
  String get counterIncrement;

  /// No description provided for @counterDecrement.
  ///
  /// In en, this message translates to:
  /// **'Decrement'**
  String get counterDecrement;

  /// Counter value with pluralization
  ///
  /// In en, this message translates to:
  /// **'You have pushed the button {count, plural, =0{no times} =1{once} other{{count} times}}'**
  String counterValue(int count);

  /// No description provided for @postsTitle.
  ///
  /// In en, this message translates to:
  /// **'Posts'**
  String get postsTitle;

  /// No description provided for @postsSubtitle.
  ///
  /// In en, this message translates to:
  /// **'Read from a remote API through the repository layer.'**
  String get postsSubtitle;

  /// No description provided for @postDetailTitle.
  ///
  /// In en, this message translates to:
  /// **'Post detail'**
  String get postDetailTitle;

  /// Author label on the post detail screen
  ///
  /// In en, this message translates to:
  /// **'Author #{userId}'**
  String postAuthor(int userId);

  /// No description provided for @retry.
  ///
  /// In en, this message translates to:
  /// **'Retry'**
  String get retry;

  /// No description provided for @cancel.
  ///
  /// In en, this message translates to:
  /// **'Cancel'**
  String get cancel;

  /// No description provided for @comingSoon.
  ///
  /// In en, this message translates to:
  /// **'Coming soon.'**
  String get comingSoon;

  /// No description provided for @emptyPosts.
  ///
  /// In en, this message translates to:
  /// **'No posts to show yet.'**
  String get emptyPosts;

  /// Shown when a route cannot be resolved
  ///
  /// In en, this message translates to:
  /// **'Page not found: {location}'**
  String routeNotFound(String location);

  /// No description provided for @tabHome.
  ///
  /// In en, this message translates to:
  /// **'Home'**
  String get tabHome;

  /// No description provided for @tabPosts.
  ///
  /// In en, this message translates to:
  /// **'Posts'**
  String get tabPosts;

  /// No description provided for @tabProfile.
  ///
  /// In en, this message translates to:
  /// **'Profile'**
  String get tabProfile;

  /// No description provided for @tabProyecto.
  ///
  /// In en, this message translates to:
  /// **'Project'**
  String get tabProyecto;

  /// No description provided for @tabSistemas.
  ///
  /// In en, this message translates to:
  /// **'Systems'**
  String get tabSistemas;

  /// No description provided for @themeTooltipSystem.
  ///
  /// In en, this message translates to:
  /// **'System theme'**
  String get themeTooltipSystem;

  /// No description provided for @themeTooltipLight.
  ///
  /// In en, this message translates to:
  /// **'Light theme'**
  String get themeTooltipLight;

  /// No description provided for @themeTooltipDark.
  ///
  /// In en, this message translates to:
  /// **'Dark theme'**
  String get themeTooltipDark;

  /// No description provided for @proyectoTitle.
  ///
  /// In en, this message translates to:
  /// **'Project'**
  String get proyectoTitle;

  /// No description provided for @proyectoKicker.
  ///
  /// In en, this message translates to:
  /// **'Flutter template'**
  String get proyectoKicker;

  /// No description provided for @proyectoHeadline.
  ///
  /// In en, this message translates to:
  /// **'Your project, already set up'**
  String get proyectoHeadline;

  /// No description provided for @proyectoIntro.
  ///
  /// In en, this message translates to:
  /// **'This template ships with Flutter, Riverpod, go_router and a Clean Architecture base ready to scale. This is its real tree:'**
  String get proyectoIntro;

  /// No description provided for @proyectoTreeLabel.
  ///
  /// In en, this message translates to:
  /// **'fwiflu/'**
  String get proyectoTreeLabel;

  /// No description provided for @proyectoStartSection.
  ///
  /// In en, this message translates to:
  /// **'Getting started'**
  String get proyectoStartSection;

  /// No description provided for @proyectoStartHeadline.
  ///
  /// In en, this message translates to:
  /// **'Three steps and it runs'**
  String get proyectoStartHeadline;

  /// Accessibility label for a step badge
  ///
  /// In en, this message translates to:
  /// **'Step {number}'**
  String proyectoStepNumber(int number);

  /// No description provided for @proyectoStepDepsTitle.
  ///
  /// In en, this message translates to:
  /// **'Install dependencies'**
  String get proyectoStepDepsTitle;

  /// No description provided for @proyectoStepRunTitle.
  ///
  /// In en, this message translates to:
  /// **'Set up the flavour and run'**
  String get proyectoStepRunTitle;

  /// No description provided for @proyectoStepVerifyTitle.
  ///
  /// In en, this message translates to:
  /// **'Verify'**
  String get proyectoStepVerifyTitle;

  /// No description provided for @proyectoNoteTitle.
  ///
  /// In en, this message translates to:
  /// **'Local config and flavours'**
  String get proyectoNoteTitle;

  /// No description provided for @proyectoNoteBody.
  ///
  /// In en, this message translates to:
  /// **'Create config/dev.json from config/dev.example.json: dev, staging and prod flavours are injected with --dart-define-from-file (make run, make run-staging, make run-prod) or directly with flutter run --dart-define-from-file=config/dev.json. The Makefile bundles setup, l10n, test and verify.'**
  String get proyectoNoteBody;

  /// No description provided for @sistemasTitle.
  ///
  /// In en, this message translates to:
  /// **'Systems'**
  String get sistemasTitle;

  /// No description provided for @sistemasKicker.
  ///
  /// In en, this message translates to:
  /// **'Design'**
  String get sistemasKicker;

  /// Heading count for the systems screen
  ///
  /// In en, this message translates to:
  /// **'{count} design systems'**
  String sistemasHeadline(int count);

  /// No description provided for @sistemasIntro.
  ///
  /// In en, this message translates to:
  /// **'Every system ships with the 8 management apps (barbershop, inventory, POS, scheduling, restaurant, finance, HR and CRM) and its template.json. fwinit design copies them complete into your project root.'**
  String get sistemasIntro;

  /// No description provided for @sistemasCommandLabel.
  ///
  /// In en, this message translates to:
  /// **'Command'**
  String get sistemasCommandLabel;

  /// No description provided for @sistemasFooterTitle.
  ///
  /// In en, this message translates to:
  /// **'A whole system in one line'**
  String get sistemasFooterTitle;

  /// Accessibility label for a design system accent swatch
  ///
  /// In en, this message translates to:
  /// **'Accent {name}'**
  String sistemasAccentLabel(String name);

  /// No description provided for @sistemaMd3Description.
  ///
  /// In en, this message translates to:
  /// **'The base system: tokens, seven colour themes, light and dark.'**
  String get sistemaMd3Description;

  /// No description provided for @sistemaHigDescription.
  ///
  /// In en, this message translates to:
  /// **'Grouped lists, translucent sidebar and system accent.'**
  String get sistemaHigDescription;

  /// No description provided for @sistemaSkillsetDescription.
  ///
  /// In en, this message translates to:
  /// **'Neutral system with seven accents and hairline cards.'**
  String get sistemaSkillsetDescription;

  /// No description provided for @sistemaSkeletonDescription.
  ///
  /// In en, this message translates to:
  /// **'Dark monochrome with pills, loading skeletons and an icon rail.'**
  String get sistemaSkeletonDescription;

  /// No description provided for @sistemaPastelDescription.
  ///
  /// In en, this message translates to:
  /// **'Solid-colour sidebar, white panel and large soft cards.'**
  String get sistemaPastelDescription;

  /// No description provided for @sistemaConsoleDescription.
  ///
  /// In en, this message translates to:
  /// **'Dark, dense console: sidebar tree, tables, charts and states.'**
  String get sistemaConsoleDescription;

  /// No description provided for @sistemaFluentDescription.
  ///
  /// In en, this message translates to:
  /// **'Fluent 2 alias tokens, Segoe UI Variable and layered shadows.'**
  String get sistemaFluentDescription;

  /// No description provided for @sistemaCajoraDescription.
  ///
  /// In en, this message translates to:
  /// **'Dark commercial console with seven accent themes.'**
  String get sistemaCajoraDescription;

  /// No description provided for @proyectoTreeRoot.
  ///
  /// In en, this message translates to:
  /// **'Root of the Flutter app with Clean Architecture, Riverpod and the design system.'**
  String get proyectoTreeRoot;

  /// No description provided for @proyectoTreeLib.
  ///
  /// In en, this message translates to:
  /// **'App Dart code: shell, core and features.'**
  String get proyectoTreeLib;

  /// No description provided for @proyectoTreeMain.
  ///
  /// In en, this message translates to:
  /// **'Entry point → bootstrap(App.new).'**
  String get proyectoTreeMain;

  /// No description provided for @proyectoTreeBootstrap.
  ///
  /// In en, this message translates to:
  /// **'Zone guard, global errors and DI overrides.'**
  String get proyectoTreeBootstrap;

  /// No description provided for @proyectoTreeApp.
  ///
  /// In en, this message translates to:
  /// **'App shell: root widget and routing.'**
  String get proyectoTreeApp;

  /// No description provided for @proyectoTreeAppFile.
  ///
  /// In en, this message translates to:
  /// **'MaterialApp.router with theme, locale and go_router.'**
  String get proyectoTreeAppFile;

  /// No description provided for @proyectoTreeRouter.
  ///
  /// In en, this message translates to:
  /// **'go_router config and typed AppRoute enum.'**
  String get proyectoTreeRouter;

  /// No description provided for @proyectoTreeAppRoutes.
  ///
  /// In en, this message translates to:
  /// **'Typed routes with their paths.'**
  String get proyectoTreeAppRoutes;

  /// No description provided for @proyectoTreeAppRouter.
  ///
  /// In en, this message translates to:
  /// **'Router with auth guard and 5 persistent branches.'**
  String get proyectoTreeAppRouter;

  /// No description provided for @proyectoTreeCore.
  ///
  /// In en, this message translates to:
  /// **'Feature-agnostic cross-cutting building blocks.'**
  String get proyectoTreeCore;

  /// No description provided for @proyectoTreeConfig.
  ///
  /// In en, this message translates to:
  /// **'AppConfig read from --dart-define.'**
  String get proyectoTreeConfig;

  /// No description provided for @proyectoTreeError.
  ///
  /// In en, this message translates to:
  /// **'Domain Failure and data Exceptions.'**
  String get proyectoTreeError;

  /// No description provided for @proyectoTreeNetwork.
  ///
  /// In en, this message translates to:
  /// **'Dio client and interceptors.'**
  String get proyectoTreeNetwork;

  /// No description provided for @proyectoTreeProviders.
  ///
  /// In en, this message translates to:
  /// **'Infrastructure providers (Dio, storage).'**
  String get proyectoTreeProviders;

  /// No description provided for @proyectoTreeStorage.
  ///
  /// In en, this message translates to:
  /// **'KeyValueStore and SecureStore abstractions.'**
  String get proyectoTreeStorage;

  /// No description provided for @proyectoTreeTheme.
  ///
  /// In en, this message translates to:
  /// **'Design tokens, AppTheme and ThemeModeController.'**
  String get proyectoTreeTheme;

  /// No description provided for @proyectoTreeUtils.
  ///
  /// In en, this message translates to:
  /// **'Result<T> and AppLogger.'**
  String get proyectoTreeUtils;

  /// No description provided for @proyectoTreeWidgets.
  ///
  /// In en, this message translates to:
  /// **'Shared widget kit (barrel: widgets.dart).'**
  String get proyectoTreeWidgets;

  /// No description provided for @proyectoTreeFeatures.
  ///
  /// In en, this message translates to:
  /// **'One folder per feature, with its layers.'**
  String get proyectoTreeFeatures;

  /// No description provided for @proyectoTreeAuth.
  ///
  /// In en, this message translates to:
  /// **'Login and AuthController (no real backend).'**
  String get proyectoTreeAuth;

  /// No description provided for @proyectoTreeCounter.
  ///
  /// In en, this message translates to:
  /// **'Example of synchronous state with a Notifier.'**
  String get proyectoTreeCounter;

  /// No description provided for @proyectoTreeHome.
  ///
  /// In en, this message translates to:
  /// **'Home tab: dashboard and shortcuts.'**
  String get proyectoTreeHome;

  /// No description provided for @proyectoTreeProfile.
  ///
  /// In en, this message translates to:
  /// **'Profile tab: account, theme and logout.'**
  String get proyectoTreeProfile;

  /// No description provided for @proyectoTreePosts.
  ///
  /// In en, this message translates to:
  /// **'Full network → domain → UI example.'**
  String get proyectoTreePosts;

  /// No description provided for @proyectoTreeShell.
  ///
  /// In en, this message translates to:
  /// **'ScaffoldWithNavBar and responsive sidebar.'**
  String get proyectoTreeShell;

  /// No description provided for @proyectoTreeShowcase.
  ///
  /// In en, this message translates to:
  /// **'Living gallery of the widget kit.'**
  String get proyectoTreeShowcase;

  /// No description provided for @proyectoTreeGuides.
  ///
  /// In en, this message translates to:
  /// **'Project and Systems screens with static data.'**
  String get proyectoTreeGuides;

  /// No description provided for @proyectoTreeL10n.
  ///
  /// In en, this message translates to:
  /// **'ARB strings (es/en), generated output and l10n helper.'**
  String get proyectoTreeL10n;

  /// No description provided for @proyectoTreeArb.
  ///
  /// In en, this message translates to:
  /// **'Spanish and English translation sources.'**
  String get proyectoTreeArb;

  /// No description provided for @proyectoTreeGen.
  ///
  /// In en, this message translates to:
  /// **'AppLocalizations classes generated by gen-l10n.'**
  String get proyectoTreeGen;

  /// No description provided for @proyectoTreeL10nFile.
  ///
  /// In en, this message translates to:
  /// **'context.l10n extension to read strings.'**
  String get proyectoTreeL10nFile;

  /// No description provided for @proyectoTreeConfigDir.
  ///
  /// In en, this message translates to:
  /// **'Per-flavour config injected at build time.'**
  String get proyectoTreeConfigDir;

  /// No description provided for @proyectoTreeConfigDev.
  ///
  /// In en, this message translates to:
  /// **'Example config for the dev flavour.'**
  String get proyectoTreeConfigDev;

  /// No description provided for @proyectoTreeConfigStaging.
  ///
  /// In en, this message translates to:
  /// **'Example config for the staging flavour.'**
  String get proyectoTreeConfigStaging;

  /// No description provided for @proyectoTreeConfigProd.
  ///
  /// In en, this message translates to:
  /// **'Example config for the prod flavour.'**
  String get proyectoTreeConfigProd;

  /// No description provided for @proyectoTreeTest.
  ///
  /// In en, this message translates to:
  /// **'Unit, network and widget tests.'**
  String get proyectoTreeTest;

  /// No description provided for @proyectoTreeTestSupport.
  ///
  /// In en, this message translates to:
  /// **'Shared helpers such as pumpApp.'**
  String get proyectoTreeTestSupport;

  /// No description provided for @proyectoTreeTestCore.
  ///
  /// In en, this message translates to:
  /// **'Core, theme, storage and widget tests.'**
  String get proyectoTreeTestCore;

  /// No description provided for @proyectoTreeTestFeatures.
  ///
  /// In en, this message translates to:
  /// **'Per-feature tests mirroring lib/.'**
  String get proyectoTreeTestFeatures;

  /// No description provided for @proyectoTreeAndroid.
  ///
  /// In en, this message translates to:
  /// **'Flutter-generated Android project.'**
  String get proyectoTreeAndroid;

  /// No description provided for @proyectoTreeIos.
  ///
  /// In en, this message translates to:
  /// **'Flutter-generated iOS project.'**
  String get proyectoTreeIos;

  /// No description provided for @proyectoTreeWeb.
  ///
  /// In en, this message translates to:
  /// **'Flutter-generated web project.'**
  String get proyectoTreeWeb;

  /// No description provided for @proyectoTreeLinux.
  ///
  /// In en, this message translates to:
  /// **'Linux desktop runner.'**
  String get proyectoTreeLinux;

  /// No description provided for @proyectoTreeMacos.
  ///
  /// In en, this message translates to:
  /// **'macOS desktop runner.'**
  String get proyectoTreeMacos;

  /// No description provided for @proyectoTreeWindows.
  ///
  /// In en, this message translates to:
  /// **'Windows desktop runner.'**
  String get proyectoTreeWindows;

  /// No description provided for @proyectoTreeMakefile.
  ///
  /// In en, this message translates to:
  /// **'Shortcuts: setup, l10n, test, verify, run.'**
  String get proyectoTreeMakefile;

  /// No description provided for @proyectoTreePubspec.
  ///
  /// In en, this message translates to:
  /// **'Dependencies and Flutter configuration.'**
  String get proyectoTreePubspec;

  /// No description provided for @proyectoTreeAnalysisOptions.
  ///
  /// In en, this message translates to:
  /// **'Strict analyzer rules and lints.'**
  String get proyectoTreeAnalysisOptions;

  /// No description provided for @proyectoTreeL10nYaml.
  ///
  /// In en, this message translates to:
  /// **'gen-l10n configuration.'**
  String get proyectoTreeL10nYaml;

  /// No description provided for @proyectoTreeReadme.
  ///
  /// In en, this message translates to:
  /// **'Installation, architecture and commands guide.'**
  String get proyectoTreeReadme;

  /// No description provided for @proyectoTreeAgents.
  ///
  /// In en, this message translates to:
  /// **'Operational contract for AI agents.'**
  String get proyectoTreeAgents;

  /// No description provided for @proyectoTreeClaude.
  ///
  /// In en, this message translates to:
  /// **'Claude Code entry point to AGENTS.md.'**
  String get proyectoTreeClaude;

  /// No description provided for @proyectoTreeContributing.
  ///
  /// In en, this message translates to:
  /// **'Template contribution guide.'**
  String get proyectoTreeContributing;

  /// No description provided for @proyectoTreeTemplateJson.
  ///
  /// In en, this message translates to:
  /// **'Template metadata for the fwinit CLI.'**
  String get proyectoTreeTemplateJson;

  /// No description provided for @loginTitle.
  ///
  /// In en, this message translates to:
  /// **'Welcome back'**
  String get loginTitle;

  /// No description provided for @loginSubtitle.
  ///
  /// In en, this message translates to:
  /// **'There is no backend yet. Sign in to see the navigation flow.'**
  String get loginSubtitle;

  /// No description provided for @emailLabel.
  ///
  /// In en, this message translates to:
  /// **'Email'**
  String get emailLabel;

  /// No description provided for @emailInvalid.
  ///
  /// In en, this message translates to:
  /// **'Enter a valid email address.'**
  String get emailInvalid;

  /// No description provided for @passwordLabel.
  ///
  /// In en, this message translates to:
  /// **'Password'**
  String get passwordLabel;

  /// No description provided for @passwordTooShort.
  ///
  /// In en, this message translates to:
  /// **'Password is too short.'**
  String get passwordTooShort;

  /// No description provided for @showPassword.
  ///
  /// In en, this message translates to:
  /// **'Show password'**
  String get showPassword;

  /// No description provided for @hidePassword.
  ///
  /// In en, this message translates to:
  /// **'Hide password'**
  String get hidePassword;

  /// No description provided for @loginButton.
  ///
  /// In en, this message translates to:
  /// **'Sign in'**
  String get loginButton;

  /// No description provided for @logout.
  ///
  /// In en, this message translates to:
  /// **'Log out'**
  String get logout;

  /// No description provided for @logoutConfirmTitle.
  ///
  /// In en, this message translates to:
  /// **'Log out?'**
  String get logoutConfirmTitle;

  /// No description provided for @logoutConfirmMessage.
  ///
  /// In en, this message translates to:
  /// **'You will need to sign in again.'**
  String get logoutConfirmMessage;

  /// No description provided for @guestName.
  ///
  /// In en, this message translates to:
  /// **'Demo User'**
  String get guestName;

  /// No description provided for @guestEmail.
  ///
  /// In en, this message translates to:
  /// **'demo@example.com'**
  String get guestEmail;

  /// No description provided for @profileAccountSection.
  ///
  /// In en, this message translates to:
  /// **'Account'**
  String get profileAccountSection;

  /// No description provided for @profileAppearanceSection.
  ///
  /// In en, this message translates to:
  /// **'Appearance'**
  String get profileAppearanceSection;

  /// No description provided for @themeModeLabel.
  ///
  /// In en, this message translates to:
  /// **'Theme'**
  String get themeModeLabel;

  /// No description provided for @themeModeSubtitle.
  ///
  /// In en, this message translates to:
  /// **'Follows your device by default.'**
  String get themeModeSubtitle;

  /// No description provided for @themeSystem.
  ///
  /// In en, this message translates to:
  /// **'System'**
  String get themeSystem;

  /// No description provided for @themeLight.
  ///
  /// In en, this message translates to:
  /// **'Light'**
  String get themeLight;

  /// No description provided for @themeDark.
  ///
  /// In en, this message translates to:
  /// **'Dark'**
  String get themeDark;

  /// No description provided for @profileNotifications.
  ///
  /// In en, this message translates to:
  /// **'Notifications'**
  String get profileNotifications;

  /// No description provided for @profileAbout.
  ///
  /// In en, this message translates to:
  /// **'About'**
  String get profileAbout;

  /// No description provided for @profileAboutBody.
  ///
  /// In en, this message translates to:
  /// **'Clean Architecture, Riverpod and one design system for light and dark.'**
  String get profileAboutBody;

  /// No description provided for @componentsTitle.
  ///
  /// In en, this message translates to:
  /// **'Components'**
  String get componentsTitle;

  /// No description provided for @componentsBrand.
  ///
  /// In en, this message translates to:
  /// **'Brand'**
  String get componentsBrand;

  /// No description provided for @componentsFoundation.
  ///
  /// In en, this message translates to:
  /// **'Foundation'**
  String get componentsFoundation;

  /// No description provided for @componentsColors.
  ///
  /// In en, this message translates to:
  /// **'Colour'**
  String get componentsColors;

  /// No description provided for @componentsTypographySection.
  ///
  /// In en, this message translates to:
  /// **'Typography'**
  String get componentsTypographySection;

  /// No description provided for @componentsSpacing.
  ///
  /// In en, this message translates to:
  /// **'Spacing and radii'**
  String get componentsSpacing;

  /// No description provided for @componentsMotion.
  ///
  /// In en, this message translates to:
  /// **'Motion'**
  String get componentsMotion;

  /// No description provided for @componentsStates.
  ///
  /// In en, this message translates to:
  /// **'States'**
  String get componentsStates;

  /// No description provided for @componentsButtons.
  ///
  /// In en, this message translates to:
  /// **'Buttons'**
  String get componentsButtons;

  /// No description provided for @componentsInputs.
  ///
  /// In en, this message translates to:
  /// **'Inputs'**
  String get componentsInputs;

  /// No description provided for @componentsFeedback.
  ///
  /// In en, this message translates to:
  /// **'Feedback'**
  String get componentsFeedback;

  /// No description provided for @componentsData.
  ///
  /// In en, this message translates to:
  /// **'Data display'**
  String get componentsData;

  /// No description provided for @componentsCardExample.
  ///
  /// In en, this message translates to:
  /// **'Cards group related content.'**
  String get componentsCardExample;

  /// No description provided for @errorNetwork.
  ///
  /// In en, this message translates to:
  /// **'No internet connection. Please try again.'**
  String get errorNetwork;

  /// No description provided for @errorServer.
  ///
  /// In en, this message translates to:
  /// **'Something went wrong on our end. Please try again later.'**
  String get errorServer;

  /// No description provided for @errorData.
  ///
  /// In en, this message translates to:
  /// **'We received unexpected data. Please try again.'**
  String get errorData;

  /// No description provided for @errorCache.
  ///
  /// In en, this message translates to:
  /// **'Could not read local data.'**
  String get errorCache;

  /// No description provided for @errorUnknown.
  ///
  /// In en, this message translates to:
  /// **'An unexpected error occurred.'**
  String get errorUnknown;
}

class _AppLocalizationsDelegate
    extends LocalizationsDelegate<AppLocalizations> {
  const _AppLocalizationsDelegate();

  @override
  Future<AppLocalizations> load(Locale locale) {
    return SynchronousFuture<AppLocalizations>(lookupAppLocalizations(locale));
  }

  @override
  bool isSupported(Locale locale) =>
      <String>['en', 'es'].contains(locale.languageCode);

  @override
  bool shouldReload(_AppLocalizationsDelegate old) => false;
}

AppLocalizations lookupAppLocalizations(Locale locale) {
  // Lookup logic when only language code is specified.
  switch (locale.languageCode) {
    case 'en':
      return AppLocalizationsEn();
    case 'es':
      return AppLocalizationsEs();
  }

  throw FlutterError(
    'AppLocalizations.delegate failed to load unsupported locale "$locale". This is likely '
    'an issue with the localizations generation tool. Please file an issue '
    'on GitHub with a reproducible sample app and the gen-l10n configuration '
    'that was used.',
  );
}
