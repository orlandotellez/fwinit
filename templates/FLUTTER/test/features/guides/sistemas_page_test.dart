// Widget tests for the Systems guide screen.
import 'package:flutter_test/flutter_test.dart';
import 'package:fwiflu/features/guides/presentation/sistemas_page.dart';

import '../../support/pump_app.dart';

void main() {
  group('SistemasPage', () {
    testWidgets('renders the title and all eight systems with their commands', (
      tester,
    ) async {
      await tester.pumpApp(const SistemasPage());

      expect(find.text('Systems'), findsOneWidget);
      expect(find.text('8 design systems'), findsOneWidget);

      const ids = [
        'md3',
        'hig',
        'skillset',
        'skeleton',
        'pastel',
        'console',
        'fluent',
        'cajora',
      ];
      for (final id in ids) {
        expect(find.text('/$id'), findsOneWidget);
        final command = 'fwinit design $id mi-proyecto';
        if (id == 'md3') {
          expect(find.text(command), findsNWidgets(2));
        } else {
          expect(find.text(command), findsOneWidget);
        }
      }

      expect(find.text('A whole system in one line'), findsOneWidget);
      expect(tester.takeException(), isNull);
    });
  });
}
