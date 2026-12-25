// Compact three-way theme selector and its narrow-screen app bar wrapper.
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:fwiflu/core/theme/app_colors.dart';
import 'package:fwiflu/core/theme/app_spacing.dart';
import 'package:fwiflu/core/theme/theme_controller.dart';
import 'package:fwiflu/l10n/l10n.dart';

class AppThemeToggle extends ConsumerWidget {
  const AppThemeToggle({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = context.l10n;
    final themeMode = ref.watch(themeModeProvider);
    final controller = ref.read(themeModeProvider.notifier);

    return _ThemeSegmentedControl(
      options: [
        _ThemeOption(
          mode: ThemeMode.system,
          icon: Icons.brightness_auto,
          label: l10n.themeTooltipSystem,
        ),
        _ThemeOption(
          mode: ThemeMode.light,
          icon: Icons.light_mode,
          label: l10n.themeTooltipLight,
        ),
        _ThemeOption(
          mode: ThemeMode.dark,
          icon: Icons.dark_mode,
          label: l10n.themeTooltipDark,
        ),
      ],
      selected: themeMode,
      onSelected: controller.set,
    );
  }
}

class AppThemeAction extends StatelessWidget {
  const AppThemeAction({super.key});

  static const double wideBreakpoint = 900;

  @override
  Widget build(BuildContext context) {
    final isNarrow =
        MediaQuery.sizeOf(context).width < AppThemeAction.wideBreakpoint;
    if (!isNarrow) return const SizedBox.shrink();
    return const Padding(
      padding: EdgeInsetsDirectional.only(end: AppSpacing.sm),
      child: Center(child: AppThemeToggle()),
    );
  }
}

class _ThemeOption {
  const _ThemeOption({
    required this.mode,
    required this.icon,
    required this.label,
  });

  final ThemeMode mode;
  final IconData icon;
  final String label;
}

class _ThemeSegmentedControl extends StatelessWidget {
  const _ThemeSegmentedControl({
    required this.options,
    required this.selected,
    required this.onSelected,
  });

  final List<_ThemeOption> options;
  final ThemeMode selected;
  final ValueChanged<ThemeMode> onSelected;

  @override
  Widget build(BuildContext context) {
    final palette = context.palette;

    return Container(
      decoration: BoxDecoration(
        color: palette.bgInset,
        borderRadius: AppRadius.mdAll,
        border: Border.all(color: palette.borderStrong),
      ),
      clipBehavior: Clip.antiAlias,
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          for (final option in options)
            _ThemeSegment(
              option: option,
              selected: option.mode == selected,
              onTap: () => onSelected(option.mode),
            ),
        ],
      ),
    );
  }
}

class _ThemeSegment extends StatelessWidget {
  const _ThemeSegment({
    required this.option,
    required this.selected,
    required this.onTap,
  });

  final _ThemeOption option;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final palette = context.palette;
    final tint = selected ? palette.accent : palette.textMuted;

    return Tooltip(
      message: option.label,
      child: Semantics(
        button: true,
        selected: selected,
        label: option.label,
        child: Material(
          color: selected ? palette.accentSoft : Colors.transparent,
          child: InkWell(
            onTap: onTap,
            overlayColor: WidgetStatePropertyAll<Color?>(palette.accentSoft),
            child: SizedBox(
              width: 44,
              height: 40,
              child: Icon(option.icon, size: 18, color: tint),
            ),
          ),
        ),
      ),
    );
  }
}
