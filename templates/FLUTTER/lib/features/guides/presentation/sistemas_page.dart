// Systems screen: catalog of bundled design systems with their CLI command.
import 'package:flutter/material.dart';
import 'package:fwiflu/core/theme/app_colors.dart';
import 'package:fwiflu/core/theme/app_spacing.dart';
import 'package:fwiflu/core/theme/app_typography.dart';
import 'package:fwiflu/core/widgets/widgets.dart';
import 'package:fwiflu/features/guides/data/design_systems.dart';
import 'package:fwiflu/l10n/l10n.dart';

class SistemasPage extends StatelessWidget {
  const SistemasPage({super.key});

  @override
  Widget build(BuildContext context) {
    final l10n = context.l10n;
    final palette = context.palette;
    final theme = Theme.of(context);
    final systems = buildDesignSystems(l10n);

    return Scaffold(
      appBar: AppBar(
        title: Text(l10n.sistemasTitle),
        actions: const [AppThemeAction()],
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(AppSpacing.md),
        child: LayoutBuilder(
          builder: (context, constraints) {
            final width = constraints.maxWidth;
            final columns = width >= 900
                ? 3
                : width >= 560
                ? 2
                : 1;
            const spacing = AppSpacing.sm;
            final cardWidth = (width - spacing * (columns - 1)) / columns;
            final footerWidth = width < 560 ? width : 560.0;

            return Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                SectionHeader(title: l10n.sistemasKicker),
                Text(
                  l10n.sistemasHeadline(systems.length),
                  style: theme.textTheme.headlineLarge,
                ),
                const Gap(AppSpacing.sm),
                Text(
                  l10n.sistemasIntro,
                  style: theme.textTheme.bodyLarge?.copyWith(
                    color: palette.textMuted,
                  ),
                ),
                const Gap(AppSpacing.lg),
                Wrap(
                  spacing: spacing,
                  runSpacing: spacing,
                  children: [
                    for (final system in systems)
                      SizedBox(
                        width: cardWidth,
                        child: _SystemCard(system: system),
                      ),
                  ],
                ),
                const Gap(AppSpacing.lg),
                SizedBox(
                  width: footerWidth,
                  child: AppCard(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Semantics(
                          header: true,
                          child: Text(
                            l10n.sistemasFooterTitle,
                            style: theme.textTheme.titleSmall,
                          ),
                        ),
                        const Gap(AppSpacing.sm),
                        AppCodeBlock(
                          label: l10n.sistemasCommandLabel,
                          code: systems.first.command,
                          compact: true,
                        ),
                      ],
                    ),
                  ),
                ),
              ],
            );
          },
        ),
      ),
    );
  }
}

class _SystemCard extends StatelessWidget {
  const _SystemCard({required this.system});

  final DesignSystemInfo system;

  @override
  Widget build(BuildContext context) {
    final l10n = context.l10n;
    final palette = context.palette;
    final theme = Theme.of(context);
    final initial = system.id.substring(0, 2).toUpperCase();

    return AppCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Semantics(
                label: l10n.sistemasAccentLabel(system.name),
                child: Container(
                  width: 40,
                  height: 40,
                  alignment: Alignment.center,
                  decoration: BoxDecoration(
                    color: system.accent,
                    borderRadius: AppRadius.smAll,
                  ),
                  child: ExcludeSemantics(
                    child: Text(
                      initial,
                      style: theme.textTheme.labelMedium?.copyWith(
                        color: AppPalette.light.onAccent,
                      ),
                    ),
                  ),
                ),
              ),
              const Gap.h(AppSpacing.sm),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(system.name, style: theme.textTheme.titleSmall),
                    Text(
                      '/${system.id}',
                      style: theme.textTheme.bodySmall?.copyWith(
                        fontFamily: AppTypography.monoFontFamily,
                        fontFamilyFallback: AppTypography.monoFontFallback,
                        color: palette.textFaint,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
          const Gap(AppSpacing.sm),
          Text(
            system.description,
            style: theme.textTheme.bodyMedium?.copyWith(
              color: palette.textMuted,
            ),
          ),
          const Gap(AppSpacing.sm),
          AppCodeBlock(
            label: l10n.sistemasCommandLabel,
            code: system.command,
            compact: true,
          ),
        ],
      ),
    );
  }
}
