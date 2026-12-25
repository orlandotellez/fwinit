import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:fwiflu/core/theme/app_colors.dart';
import 'package:fwiflu/core/widgets/fwinit_logo.dart';

import '../../support/pump_app.dart';

void main() {
  testWidgets('renders the fwinit ASCII wordmark in the palette accent', (
    tester,
  ) async {
    await tester.pumpApp(const Scaffold(body: Center(child: FwinitLogo())));

    final semantics = tester.widget<Semantics>(
      find
          .descendant(
            of: find.byType(FwinitLogo),
            matching: find.byType(Semantics),
          )
          .first,
    );
    expect(semantics.properties.label, 'fwinit');

    final text = tester.widget<Text>(find.textContaining('███████╗'));
    expect(text.style?.fontFamily, 'monospace');
    expect(text.style?.fontWeight, FontWeight.w700);

    final context = tester.element(find.byType(FwinitLogo));
    expect(text.style?.color, context.palette.accent);
  });
}
