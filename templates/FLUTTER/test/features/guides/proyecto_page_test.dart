// Widget tests for the Project guide screen.
import 'package:flutter_test/flutter_test.dart';
import 'package:fwiflu/features/guides/presentation/proyecto_page.dart';

import '../../support/pump_app.dart';

void main() {
  group('ProyectoPage', () {
    testWidgets('renders the title, real template tree and start steps', (
      tester,
    ) async {
      await tester.pumpApp(const ProyectoPage());

      expect(find.text('Project'), findsOneWidget);
      expect(find.textContaining('lib/'), findsOneWidget);
      expect(find.textContaining('app/'), findsOneWidget);
      expect(find.textContaining('pubspec.yaml'), findsOneWidget);
      expect(find.textContaining('├── Makefile'), findsOneWidget);
      expect(find.text('Install dependencies'), findsOneWidget);
      expect(find.text('flutter pub get'), findsOneWidget);
      expect(
        find.text('cp config/dev.example.json config/dev.json\nmake run'),
        findsOneWidget,
      );
      expect(find.text('Verify'), findsOneWidget);
      expect(find.text('make verify'), findsOneWidget);
      expect(find.text('Local config and flavours'), findsOneWidget);
      expect(find.textContaining('--dart-define-from-file'), findsOneWidget);
      expect(tester.takeException(), isNull);
    });
  });
}
