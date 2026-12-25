// Bundled design systems catalog with accent, description and CLI command.
import 'package:flutter/widgets.dart';
import 'package:fwiflu/l10n/l10n.dart';

class DesignSystemInfo {
  const DesignSystemInfo({
    required this.id,
    required this.name,
    required this.description,
    required this.accent,
    required this.command,
  });

  final String id;
  final String name;
  final String description;
  final Color accent;
  final String command;
}

List<DesignSystemInfo> buildDesignSystems(AppLocalizations l10n) => [
  DesignSystemInfo(
    id: 'md3',
    name: 'Material Design 3',
    description: l10n.sistemaMd3Description,
    accent: const Color(0xFF6750A4),
    command: 'fwinit design md3 mi-proyecto',
  ),
  DesignSystemInfo(
    id: 'hig',
    name: 'Apple · Human Interface Guidelines',
    description: l10n.sistemaHigDescription,
    accent: const Color(0xFF007AFF),
    command: 'fwinit design hig mi-proyecto',
  ),
  DesignSystemInfo(
    id: 'skillset',
    name: 'Skillset · neutro',
    description: l10n.sistemaSkillsetDescription,
    accent: const Color(0xFF17171A),
    command: 'fwinit design skillset mi-proyecto',
  ),
  DesignSystemInfo(
    id: 'skeleton',
    name: 'Skeleton · wireframe',
    description: l10n.sistemaSkeletonDescription,
    accent: const Color(0xFF101012),
    command: 'fwinit design skeleton mi-proyecto',
  ),
  DesignSystemInfo(
    id: 'pastel',
    name: 'Pastel · tarjetas suaves',
    description: l10n.sistemaPastelDescription,
    accent: const Color(0xFF98316A),
    command: 'fwinit design pastel mi-proyecto',
  ),
  DesignSystemInfo(
    id: 'console',
    name: 'Console · estilo opencode',
    description: l10n.sistemaConsoleDescription,
    accent: const Color(0xFF4C8DFF),
    command: 'fwinit design console mi-proyecto',
  ),
  DesignSystemInfo(
    id: 'fluent',
    name: 'Fluent 2 · Microsoft',
    description: l10n.sistemaFluentDescription,
    accent: const Color(0xFF0F6CBD),
    command: 'fwinit design fluent mi-proyecto',
  ),
  DesignSystemInfo(
    id: 'cajora',
    name: 'Cajora · consola comercial',
    description: l10n.sistemaCajoraDescription,
    accent: const Color(0xFF2F9E63),
    command: 'fwinit design cajora mi-proyecto',
  ),
];
