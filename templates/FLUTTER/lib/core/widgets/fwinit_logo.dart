import 'package:flutter/material.dart';
import 'package:fwiflu/core/theme/app_colors.dart';
import 'package:fwiflu/core/theme/app_typography.dart';

/// The fwinit wordmark, drawn with the same monospace ASCII art as the CLI.
///
/// It scales down to fit its available width (never up), so it stays crisp and
/// unclipped on narrow phones. Defaults to the palette accent, which follows
/// light and dark mode.
class FwinitLogo extends StatelessWidget {
  const FwinitLogo({super.key, this.fontSize = 12, this.color});

  /// Base font size of the ASCII art, in logical pixels.
  final double fontSize;

  /// Glyph colour. Defaults to [AppPalette.accent].
  final Color? color;

  static const List<String> _lines = [
    '███████╗ ██╗    ██╗ ██╗ ███╗   ██╗ ██╗ ████████╗',
    '██╔════╝ ██║    ██║ ██║ ████╗  ██║ ██║ ╚══██╔══╝',
    '█████╗   ██║ █╗ ██║ ██║ ██╔██╗ ██║ ██║    ██║   ',
    '██╔══╝   ██║███╗██║ ██║ ██║╚██╗██║ ██║    ██║   ',
    '██║      ╚███╔███╔╝ ██║ ██║ ╚████║ ██║    ██║   ',
    '╚═╝       ╚══╝╚══╝  ╚═╝ ╚═╝  ╚═══╝ ╚═╝    ╚═╝   ',
  ];

  @override
  Widget build(BuildContext context) {
    final palette = context.palette;

    return Semantics(
      label: 'fwinit',
      image: true,
      child: ExcludeSemantics(
        child: FittedBox(
          fit: BoxFit.scaleDown,
          alignment: AlignmentDirectional.centerStart,
          child: Text(
            _lines.join('\n'),
            softWrap: false,
            style: TextStyle(
              fontFamily: AppTypography.monoFontFamily,
              fontFamilyFallback: AppTypography.monoFontFallback,
              fontSize: fontSize,
              height: 1.08,
              fontWeight: FontWeight.w700,
              letterSpacing: 0,
              color: color ?? palette.accent,
            ),
          ),
        ),
      ),
    );
  }
}
