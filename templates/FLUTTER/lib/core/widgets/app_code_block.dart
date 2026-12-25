// Themed code block container with mono text and horizontal scrolling.
import 'package:flutter/material.dart';
import 'package:fwiflu/core/theme/app_colors.dart';
import 'package:fwiflu/core/theme/app_spacing.dart';
import 'package:fwiflu/core/theme/app_typography.dart';
import 'package:fwiflu/core/widgets/gap.dart';

class AppCodeBlock extends StatelessWidget {
  const AppCodeBlock({
    required this.code,
    this.label,
    this.compact = false,
    super.key,
  });

  final String code;
  final String? label;
  final bool compact;

  @override
  Widget build(BuildContext context) {
    final palette = context.palette;
    final theme = Theme.of(context);
    final baseStyle = compact
        ? theme.textTheme.labelSmall
        : theme.textTheme.bodySmall;
    final codeStyle = baseStyle?.copyWith(
      fontFamily: AppTypography.monoFontFamily,
      fontFamilyFallback: AppTypography.monoFontFallback,
      color: palette.textPrimary,
    );

    return Container(
      decoration: BoxDecoration(
        color: palette.bgInset,
        borderRadius: AppRadius.mdAll,
        border: Border.all(color: palette.border),
      ),
      padding: const EdgeInsets.symmetric(
        horizontal: AppSpacing.md,
        vertical: AppSpacing.sm,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          if (label != null) ...[
            Text(
              label!.toUpperCase(),
              style: AppTypography.sectionLabel(palette.textFaint),
            ),
            const Gap(AppSpacing.xs),
          ],
          SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            child: Text(code, softWrap: false, style: codeStyle),
          ),
        ],
      ),
    );
  }
}
