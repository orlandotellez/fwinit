// Project screen: real Flutter template tree, start steps and config note.
import 'package:flutter/material.dart';
import 'package:fwiflu/core/theme/app_colors.dart';
import 'package:fwiflu/core/theme/app_spacing.dart';
import 'package:fwiflu/core/widgets/widgets.dart';
import 'package:fwiflu/features/guides/data/project_tree.dart';
import 'package:fwiflu/l10n/l10n.dart';

class ProyectoPage extends StatelessWidget {
  const ProyectoPage({super.key});

  static const double _wideLayoutBreakpoint = 760;

  @override
  Widget build(BuildContext context) {
    final l10n = context.l10n;
    final palette = context.palette;
    final theme = Theme.of(context);
    final tree = renderProjectTree(buildFlutterProjectTree(l10n));
    final steps = <(String, String)>[
      (l10n.proyectoStepDepsTitle, 'flutter pub get'),
      (
        l10n.proyectoStepRunTitle,
        'cp config/dev.example.json config/dev.json\nmake run',
      ),
      (l10n.proyectoStepVerifyTitle, 'make verify'),
    ];

    return Scaffold(
      appBar: AppBar(
        title: Text(l10n.proyectoTitle),
        actions: const [AppThemeAction()],
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(AppSpacing.md),
        child: LayoutBuilder(
          builder: (context, constraints) {
            final isWide = constraints.maxWidth >= _wideLayoutBreakpoint;
            final header = Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                SectionHeader(title: l10n.proyectoKicker),
                Text(
                  l10n.proyectoHeadline,
                  style: theme.textTheme.headlineLarge,
                ),
                const Gap(AppSpacing.sm),
                Text(
                  l10n.proyectoIntro,
                  style: theme.textTheme.bodyLarge?.copyWith(
                    color: palette.textMuted,
                  ),
                ),
              ],
            );
            final treeColumn = AppCodeBlock(
              label: l10n.proyectoTreeLabel,
              code: tree,
              compact: true,
            );
            final sideColumn = Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                SectionHeader(title: l10n.proyectoStartSection),
                Text(
                  l10n.proyectoStartHeadline,
                  style: theme.textTheme.headlineSmall,
                ),
                const Gap(AppSpacing.md),
                for (var index = 0; index < steps.length; index++) ...[
                  if (index > 0) ...[
                    const Gap(AppSpacing.md),
                    const Hairline(),
                    const Gap(AppSpacing.md),
                  ],
                  _StepRow(
                    number: index + 1,
                    title: steps[index].$1,
                    command: steps[index].$2,
                  ),
                ],
                const Gap(AppSpacing.lg),
                AppCard(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Semantics(
                        header: true,
                        child: Text(
                          l10n.proyectoNoteTitle,
                          style: theme.textTheme.titleSmall,
                        ),
                      ),
                      const Gap(AppSpacing.xs),
                      Text(
                        l10n.proyectoNoteBody,
                        style: theme.textTheme.bodyMedium?.copyWith(
                          color: palette.textMuted,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            );

            return Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                header,
                const Gap(AppSpacing.lg),
                if (isWide) ...[
                  Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Expanded(flex: 13, child: treeColumn),
                      const Gap.h(AppSpacing.lg),
                      Expanded(flex: 10, child: sideColumn),
                    ],
                  ),
                ] else ...[
                  treeColumn,
                  const Gap(AppSpacing.lg),
                  sideColumn,
                ],
              ],
            );
          },
        ),
      ),
    );
  }
}

class _StepRow extends StatelessWidget {
  const _StepRow({
    required this.number,
    required this.title,
    required this.command,
  });

  final int number;
  final String title;
  final String command;

  @override
  Widget build(BuildContext context) {
    final l10n = context.l10n;
    final palette = context.palette;
    final theme = Theme.of(context);

    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Semantics(
          label: l10n.proyectoStepNumber(number),
          child: Container(
            width: 28,
            height: 28,
            alignment: Alignment.center,
            decoration: BoxDecoration(
              color: palette.accentSoft,
              borderRadius: AppRadius.smAll,
            ),
            child: ExcludeSemantics(
              child: Text(
                '$number',
                style: theme.textTheme.labelMedium?.copyWith(
                  color: palette.accent,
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
              Text(title, style: theme.textTheme.titleSmall),
              const Gap(AppSpacing.xs),
              AppCodeBlock(code: command, compact: true),
            ],
          ),
        ),
      ],
    );
  }
}
