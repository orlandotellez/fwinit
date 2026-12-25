// ignore: unused_import
import 'package:intl/intl.dart' as intl;
import 'app_localizations.dart';

// ignore_for_file: type=lint

/// The translations for Spanish Castilian (`es`).
class AppLocalizationsEs extends AppLocalizations {
  AppLocalizationsEs([String locale = 'es']) : super(locale);

  @override
  String get appTitle => 'fwiflu';

  @override
  String get appTagline =>
      'Clean Architecture, Riverpod y un sistema de diseño para claro y oscuro.';

  @override
  String get homeTitle => 'Inicio';

  @override
  String get homeWelcome => 'Empieza desde un sistema de diseño real.';

  @override
  String get homeSubtitle =>
      'Cada token de color, tamaño y movimiento se define una vez y se usa en todas partes.';

  @override
  String get homeCounterSubtitle => 'Una pantalla, un Notifier síncrono.';

  @override
  String get homeComponentsSubtitle =>
      'Todos los widgets compartidos, con sus estados.';

  @override
  String get homeDesignSubtitle =>
      'Tokens, color, tipografía, espaciado y movimiento.';

  @override
  String get homeExamplesSection => 'Ejemplos';

  @override
  String get counterTitle => 'Contador';

  @override
  String get counterReset => 'Reiniciar';

  @override
  String get counterIncrement => 'Incrementar';

  @override
  String get counterDecrement => 'Decrementar';

  @override
  String counterValue(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count veces',
      one: 'una vez',
      zero: 'ninguna vez',
    );
    return 'Has presionado el botón $_temp0';
  }

  @override
  String get postsTitle => 'Publicaciones';

  @override
  String get postsSubtitle =>
      'Se leen de una API remota a través de la capa de repositorio.';

  @override
  String get postDetailTitle => 'Detalle de la publicación';

  @override
  String postAuthor(int userId) {
    return 'Autor #$userId';
  }

  @override
  String get retry => 'Reintentar';

  @override
  String get cancel => 'Cancelar';

  @override
  String get comingSoon => 'Próximamente.';

  @override
  String get emptyPosts => 'Aún no hay publicaciones para mostrar.';

  @override
  String routeNotFound(String location) {
    return 'Página no encontrada: $location';
  }

  @override
  String get tabHome => 'Inicio';

  @override
  String get tabPosts => 'Publicaciones';

  @override
  String get tabProfile => 'Perfil';

  @override
  String get tabProyecto => 'Proyecto';

  @override
  String get tabSistemas => 'Sistemas';

  @override
  String get themeTooltipSystem => 'Tema del sistema';

  @override
  String get themeTooltipLight => 'Tema claro';

  @override
  String get themeTooltipDark => 'Tema oscuro';

  @override
  String get proyectoTitle => 'Proyecto';

  @override
  String get proyectoKicker => 'Template Flutter';

  @override
  String get proyectoHeadline => 'Tu proyecto, ya armado';

  @override
  String get proyectoIntro =>
      'Este template viene con Flutter, Riverpod, go_router y una base Clean Architecture lista para escalar. Este es su árbol real:';

  @override
  String get proyectoTreeLabel => 'fwiflu/';

  @override
  String get proyectoStartSection => 'Cómo arrancar';

  @override
  String get proyectoStartHeadline => 'Tres pasos y corre';

  @override
  String proyectoStepNumber(int number) {
    return 'Paso $number';
  }

  @override
  String get proyectoStepDepsTitle => 'Instalar dependencias';

  @override
  String get proyectoStepRunTitle => 'Configurar el flavor y correr';

  @override
  String get proyectoStepVerifyTitle => 'Verificar';

  @override
  String get proyectoNoteTitle => 'Config local y flavors';

  @override
  String get proyectoNoteBody =>
      'Crea config/dev.json a partir de config/dev.example.json: los flavors dev, staging y prod se inyectan con --dart-define-from-file (make run, make run-staging, make run-prod) o directo con flutter run --dart-define-from-file=config/dev.json. El Makefile concentra setup, l10n, test y verify.';

  @override
  String get sistemasTitle => 'Sistemas';

  @override
  String get sistemasKicker => 'Diseño';

  @override
  String sistemasHeadline(int count) {
    return '$count sistemas de diseño';
  }

  @override
  String get sistemasIntro =>
      'Cada sistema llega con las 8 apps de gestión (barbería, inventario, POS, agenda, restaurante, finanzas, RRHH y CRM) y su template.json. fwinit design los copia completos en la raíz de tu proyecto.';

  @override
  String get sistemasCommandLabel => 'Comando';

  @override
  String get sistemasFooterTitle => 'Sistema completo en una línea';

  @override
  String sistemasAccentLabel(String name) {
    return 'Acento $name';
  }

  @override
  String get sistemaMd3Description =>
      'El sistema base: tokens, siete temas de color, claro y oscuro.';

  @override
  String get sistemaHigDescription =>
      'Listas agrupadas, sidebar translúcida y acento del sistema.';

  @override
  String get sistemaSkillsetDescription =>
      'Sistema neutro con siete acentos y tarjetas hairline.';

  @override
  String get sistemaSkeletonDescription =>
      'Monocromo oscuro con píldoras, esqueletos de carga y barra de iconos.';

  @override
  String get sistemaPastelDescription =>
      'Barra lateral de color sólido, panel blanco y tarjetas grandes suaves.';

  @override
  String get sistemaConsoleDescription =>
      'Consola oscura y densa: árbol lateral, tablas, gráficos y estados.';

  @override
  String get sistemaFluentDescription =>
      'Tokens alias de Fluent 2, Segoe UI Variable y sombras en capas.';

  @override
  String get sistemaCajoraDescription =>
      'Consola comercial oscura con siete temas de acento.';

  @override
  String get proyectoTreeRoot =>
      'Raíz de la app Flutter con Clean Architecture, Riverpod y el sistema de diseño.';

  @override
  String get proyectoTreeLib =>
      'Código Dart de la app: shell, núcleo y features.';

  @override
  String get proyectoTreeMain => 'Punto de entrada → bootstrap(App.new).';

  @override
  String get proyectoTreeBootstrap =>
      'Guarda de zona, errores globales y overrides de DI.';

  @override
  String get proyectoTreeApp => 'Shell de la app: widget raíz y ruteo.';

  @override
  String get proyectoTreeAppFile =>
      'MaterialApp.router con tema, idioma y go_router.';

  @override
  String get proyectoTreeRouter =>
      'Configuración de go_router y enum AppRoute tipado.';

  @override
  String get proyectoTreeAppRoutes => 'Rutas tipadas con sus paths.';

  @override
  String get proyectoTreeAppRouter =>
      'Router con guard de auth y 5 ramas persistentes.';

  @override
  String get proyectoTreeCore => 'Bloques transversales agnósticos de feature.';

  @override
  String get proyectoTreeConfig => 'AppConfig leído desde --dart-define.';

  @override
  String get proyectoTreeError => 'Failure del dominio y Exceptions de datos.';

  @override
  String get proyectoTreeNetwork => 'Cliente Dio e interceptores.';

  @override
  String get proyectoTreeProviders =>
      'Providers de infraestructura (Dio, storage).';

  @override
  String get proyectoTreeStorage =>
      'Abstracciones KeyValueStore y SecureStore.';

  @override
  String get proyectoTreeTheme =>
      'Tokens de diseño, AppTheme y ThemeModeController.';

  @override
  String get proyectoTreeUtils => 'Result<T> y AppLogger.';

  @override
  String get proyectoTreeWidgets =>
      'Kit de widgets compartidos (barrel: widgets.dart).';

  @override
  String get proyectoTreeFeatures => 'Una carpeta por feature, con sus capas.';

  @override
  String get proyectoTreeAuth => 'Login y AuthController (sin backend real).';

  @override
  String get proyectoTreeCounter => 'Ejemplo de estado síncrono con Notifier.';

  @override
  String get proyectoTreeHome => 'Tab Inicio: dashboard y accesos.';

  @override
  String get proyectoTreeProfile => 'Tab Perfil: cuenta, tema y logout.';

  @override
  String get proyectoTreePosts => 'Ejemplo completo red → dominio → UI.';

  @override
  String get proyectoTreeShell => 'ScaffoldWithNavBar y sidebar responsive.';

  @override
  String get proyectoTreeShowcase => 'Galería viva del kit de componentes.';

  @override
  String get proyectoTreeGuides =>
      'Pantallas Proyecto y Sistemas con datos estáticos.';

  @override
  String get proyectoTreeL10n =>
      'Strings ARB (es/en), salida generada y helper l10n.';

  @override
  String get proyectoTreeArb => 'Fuentes de traducción en español e inglés.';

  @override
  String get proyectoTreeGen =>
      'Clases AppLocalizations generadas por gen-l10n.';

  @override
  String get proyectoTreeL10nFile => 'Extensión context.l10n para leer textos.';

  @override
  String get proyectoTreeConfigDir =>
      'Configuración por flavor inyectada en build.';

  @override
  String get proyectoTreeConfigDev => 'Ejemplo de config para el flavor dev.';

  @override
  String get proyectoTreeConfigStaging =>
      'Ejemplo de config para el flavor staging.';

  @override
  String get proyectoTreeConfigProd => 'Ejemplo de config para el flavor prod.';

  @override
  String get proyectoTreeTest => 'Tests unitarios, de red y de widgets.';

  @override
  String get proyectoTreeTestSupport => 'Helpers compartidos, como pumpApp.';

  @override
  String get proyectoTreeTestCore =>
      'Tests de núcleo, tema, storage y widgets.';

  @override
  String get proyectoTreeTestFeatures => 'Tests por feature, espejando lib/.';

  @override
  String get proyectoTreeAndroid => 'Proyecto Android generado por Flutter.';

  @override
  String get proyectoTreeIos => 'Proyecto iOS generado por Flutter.';

  @override
  String get proyectoTreeWeb => 'Proyecto web generado por Flutter.';

  @override
  String get proyectoTreeLinux => 'Runner de escritorio Linux.';

  @override
  String get proyectoTreeMacos => 'Runner de escritorio macOS.';

  @override
  String get proyectoTreeWindows => 'Runner de escritorio Windows.';

  @override
  String get proyectoTreeMakefile => 'Atajos: setup, l10n, test, verify, run.';

  @override
  String get proyectoTreePubspec => 'Dependencias y configuración de Flutter.';

  @override
  String get proyectoTreeAnalysisOptions =>
      'Reglas estrictas del analizador y lints.';

  @override
  String get proyectoTreeL10nYaml => 'Configuración de gen-l10n.';

  @override
  String get proyectoTreeReadme =>
      'Guía de instalación, arquitectura y comandos.';

  @override
  String get proyectoTreeAgents => 'Contrato operativo para agentes de IA.';

  @override
  String get proyectoTreeClaude =>
      'Punto de entrada de Claude Code hacia AGENTS.md.';

  @override
  String get proyectoTreeContributing => 'Guía de contribución del template.';

  @override
  String get proyectoTreeTemplateJson =>
      'Metadatos del template para el CLI de fwinit.';

  @override
  String get loginTitle => 'Bienvenido de nuevo';

  @override
  String get loginSubtitle =>
      'Todavía no hay backend. Inicia sesión para ver el flujo de navegación.';

  @override
  String get emailLabel => 'Correo';

  @override
  String get emailInvalid => 'Ingresa un correo válido.';

  @override
  String get passwordLabel => 'Contraseña';

  @override
  String get passwordTooShort => 'La contraseña es demasiado corta.';

  @override
  String get showPassword => 'Mostrar contraseña';

  @override
  String get hidePassword => 'Ocultar contraseña';

  @override
  String get loginButton => 'Iniciar sesión';

  @override
  String get logout => 'Cerrar sesión';

  @override
  String get logoutConfirmTitle => '¿Cerrar sesión?';

  @override
  String get logoutConfirmMessage => 'Tendrás que iniciar sesión de nuevo.';

  @override
  String get guestName => 'Usuario Demo';

  @override
  String get guestEmail => 'demo@example.com';

  @override
  String get profileAccountSection => 'Cuenta';

  @override
  String get profileAppearanceSection => 'Apariencia';

  @override
  String get themeModeLabel => 'Tema';

  @override
  String get themeModeSubtitle =>
      'Sigue tu dispositivo de forma predeterminada.';

  @override
  String get themeSystem => 'Sistema';

  @override
  String get themeLight => 'Claro';

  @override
  String get themeDark => 'Oscuro';

  @override
  String get profileNotifications => 'Notificaciones';

  @override
  String get profileAbout => 'Acerca de';

  @override
  String get profileAboutBody =>
      'Clean Architecture, Riverpod y un sistema de diseño para claro y oscuro.';

  @override
  String get componentsTitle => 'Componentes';

  @override
  String get componentsBrand => 'Marca';

  @override
  String get componentsFoundation => 'Fundamentos';

  @override
  String get componentsColors => 'Color';

  @override
  String get componentsTypographySection => 'Tipografía';

  @override
  String get componentsSpacing => 'Espaciado y radios';

  @override
  String get componentsMotion => 'Movimiento';

  @override
  String get componentsStates => 'Estados';

  @override
  String get componentsButtons => 'Botones';

  @override
  String get componentsInputs => 'Entradas';

  @override
  String get componentsFeedback => 'Retroalimentación';

  @override
  String get componentsData => 'Visualización de datos';

  @override
  String get componentsCardExample =>
      'Las tarjetas agrupan contenido relacionado.';

  @override
  String get errorNetwork => 'Sin conexión a internet. Inténtalo de nuevo.';

  @override
  String get errorServer =>
      'Algo salió mal de nuestro lado. Inténtalo más tarde.';

  @override
  String get errorData => 'Recibimos datos inesperados. Inténtalo de nuevo.';

  @override
  String get errorCache => 'No se pudieron leer los datos locales.';

  @override
  String get errorUnknown => 'Ocurrió un error inesperado.';
}
