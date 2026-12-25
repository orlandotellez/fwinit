// Left sidebar navigation for the wide-screen app shell.
import 'package:flutter/material.dart';
import 'package:fwiflu/core/theme/app_colors.dart';
import 'package:fwiflu/core/theme/app_spacing.dart';
import 'package:fwiflu/core/widgets/app_theme_toggle.dart';
import 'package:fwiflu/core/widgets/fwinit_logo.dart';
import 'package:fwiflu/core/widgets/gap.dart';
import 'package:fwiflu/core/widgets/hairline.dart';
import 'package:fwiflu/l10n/l10n.dart';

class AppSidebar extends StatelessWidget {
  const AppSidebar({
    required this.selectedIndex,
    required this.onDestinationSelected,
    super.key,
  });

  static const double width = 248;
  static const double itemHeight = 48;
  static const double iconSize = 24;

  final int selectedIndex;
  final ValueChanged<int> onDestinationSelected;

  @override
  Widget build(BuildContext context) {
    final palette = context.palette;
    final l10n = context.l10n;
    final destinations = [
      _SidebarDestination(
        label: l10n.tabHome,
        icon: Icons.home_outlined,
        selectedIcon: Icons.home,
      ),
      _SidebarDestination(
        label: l10n.tabPosts,
        icon: Icons.article_outlined,
        selectedIcon: Icons.article,
      ),
      _SidebarDestination(
        label: l10n.tabProyecto,
        icon: Icons.folder_outlined,
        selectedIcon: Icons.folder,
      ),
      _SidebarDestination(
        label: l10n.tabSistemas,
        icon: Icons.grid_view_outlined,
        selectedIcon: Icons.grid_view,
      ),
      _SidebarDestination(
        label: l10n.tabProfile,
        icon: Icons.person_outline,
        selectedIcon: Icons.person,
      ),
    ];

    return Container(
      width: width,
      decoration: BoxDecoration(
        color: palette.bgElevated,
        border: BorderDirectional(end: BorderSide(color: palette.border)),
      ),
      child: SafeArea(
        child: Column(
          children: [
            Expanded(
              child: SingleChildScrollView(
                padding: const EdgeInsets.fromLTRB(
                  AppSpacing.md,
                  AppSpacing.lg,
                  AppSpacing.md,
                  AppSpacing.md,
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    const FwinitLogo(fontSize: 8),
                    const Gap(AppSpacing.xl),
                    for (
                      var index = 0;
                      index < destinations.length;
                      index++
                    ) ...[
                      if (index > 0) const Gap(AppSpacing.xs),
                      _SidebarItem(
                        destination: destinations[index],
                        selected: index == selectedIndex,
                        onTap: () => onDestinationSelected(index),
                      ),
                    ],
                  ],
                ),
              ),
            ),
            const Hairline(),
            const Padding(
              padding: EdgeInsets.all(AppSpacing.md),
              child: Align(
                alignment: AlignmentDirectional.centerStart,
                child: AppThemeToggle(),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _SidebarDestination {
  const _SidebarDestination({
    required this.label,
    required this.icon,
    required this.selectedIcon,
  });

  final String label;
  final IconData icon;
  final IconData selectedIcon;
}

class _SidebarItem extends StatelessWidget {
  const _SidebarItem({
    required this.destination,
    required this.selected,
    required this.onTap,
  });

  final _SidebarDestination destination;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final palette = context.palette;
    final tint = selected ? palette.accent : palette.textMuted;

    return Semantics(
      selected: selected,
      child: Material(
        color: selected ? palette.accentSoft : palette.bgElevated,
        borderRadius: AppRadius.mdAll,
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: onTap,
          borderRadius: AppRadius.mdAll,
          child: SizedBox(
            height: AppSidebar.itemHeight,
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: AppSpacing.md),
              child: Row(
                children: [
                  Icon(
                    selected ? destination.selectedIcon : destination.icon,
                    size: AppSidebar.iconSize,
                    color: tint,
                  ),
                  const Gap.h(AppSpacing.sm),
                  Expanded(
                    child: Text(
                      destination.label,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: Theme.of(
                        context,
                      ).textTheme.labelLarge?.copyWith(color: tint),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}
