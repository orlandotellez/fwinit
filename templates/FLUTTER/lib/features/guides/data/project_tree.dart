// Real Flutter template tree data and ASCII connector renderer.
import 'package:fwiflu/l10n/l10n.dart';

class ProjectNode {
  const ProjectNode({
    required this.name,
    required this.description,
    this.children = const [],
  });

  final String name;
  final String description;
  final List<ProjectNode> children;
}

const String _branchGlyph = '├── ';
const String _lastGlyph = '└── ';
const String _verticalGlyph = '│   ';
const String _emptyGlyph = '    ';

void _appendNodeLines(
  ProjectNode node,
  String prefix,
  bool isLast,
  bool isRoot,
  List<String> lines,
) {
  if (isRoot) {
    lines.add(node.name);
  } else {
    lines.add('$prefix${isLast ? _lastGlyph : _branchGlyph}${node.name}');
  }
  if (node.children.isEmpty) return;
  final childPrefix = isRoot
      ? ''
      : prefix + (isLast ? _emptyGlyph : _verticalGlyph);
  for (var index = 0; index < node.children.length; index++) {
    _appendNodeLines(
      node.children[index],
      childPrefix,
      index == node.children.length - 1,
      false,
      lines,
    );
  }
}

String renderProjectTree(ProjectNode root) {
  final lines = <String>[];
  _appendNodeLines(root, '', true, true, lines);
  return lines.join('\n');
}

ProjectNode buildFlutterProjectTree(AppLocalizations l10n) => ProjectNode(
  name: 'fwiflu/',
  description: l10n.proyectoTreeRoot,
  children: [
    ProjectNode(
      name: 'lib/',
      description: l10n.proyectoTreeLib,
      children: [
        ProjectNode(name: 'main.dart', description: l10n.proyectoTreeMain),
        ProjectNode(
          name: 'bootstrap.dart',
          description: l10n.proyectoTreeBootstrap,
        ),
        ProjectNode(
          name: 'app/',
          description: l10n.proyectoTreeApp,
          children: [
            ProjectNode(
              name: 'app.dart',
              description: l10n.proyectoTreeAppFile,
            ),
            ProjectNode(
              name: 'router/',
              description: l10n.proyectoTreeRouter,
              children: [
                ProjectNode(
                  name: 'app_routes.dart',
                  description: l10n.proyectoTreeAppRoutes,
                ),
                ProjectNode(
                  name: 'app_router.dart',
                  description: l10n.proyectoTreeAppRouter,
                ),
              ],
            ),
          ],
        ),
        ProjectNode(
          name: 'core/',
          description: l10n.proyectoTreeCore,
          children: [
            ProjectNode(name: 'config/', description: l10n.proyectoTreeConfig),
            ProjectNode(name: 'error/', description: l10n.proyectoTreeError),
            ProjectNode(
              name: 'network/',
              description: l10n.proyectoTreeNetwork,
            ),
            ProjectNode(
              name: 'providers/',
              description: l10n.proyectoTreeProviders,
            ),
            ProjectNode(
              name: 'storage/',
              description: l10n.proyectoTreeStorage,
            ),
            ProjectNode(name: 'theme/', description: l10n.proyectoTreeTheme),
            ProjectNode(name: 'utils/', description: l10n.proyectoTreeUtils),
            ProjectNode(
              name: 'widgets/',
              description: l10n.proyectoTreeWidgets,
            ),
          ],
        ),
        ProjectNode(
          name: 'features/',
          description: l10n.proyectoTreeFeatures,
          children: [
            ProjectNode(name: 'auth/', description: l10n.proyectoTreeAuth),
            ProjectNode(
              name: 'counter/',
              description: l10n.proyectoTreeCounter,
            ),
            ProjectNode(name: 'home/', description: l10n.proyectoTreeHome),
            ProjectNode(
              name: 'profile/',
              description: l10n.proyectoTreeProfile,
            ),
            ProjectNode(name: 'posts/', description: l10n.proyectoTreePosts),
            ProjectNode(name: 'shell/', description: l10n.proyectoTreeShell),
            ProjectNode(
              name: 'showcase/',
              description: l10n.proyectoTreeShowcase,
            ),
            ProjectNode(name: 'guides/', description: l10n.proyectoTreeGuides),
          ],
        ),
        ProjectNode(
          name: 'l10n/',
          description: l10n.proyectoTreeL10n,
          children: [
            ProjectNode(name: 'arb/', description: l10n.proyectoTreeArb),
            ProjectNode(name: 'gen/', description: l10n.proyectoTreeGen),
            ProjectNode(
              name: 'l10n.dart',
              description: l10n.proyectoTreeL10nFile,
            ),
          ],
        ),
      ],
    ),
    ProjectNode(
      name: 'config/',
      description: l10n.proyectoTreeConfigDir,
      children: [
        ProjectNode(
          name: 'dev.example.json',
          description: l10n.proyectoTreeConfigDev,
        ),
        ProjectNode(
          name: 'staging.example.json',
          description: l10n.proyectoTreeConfigStaging,
        ),
        ProjectNode(
          name: 'prod.example.json',
          description: l10n.proyectoTreeConfigProd,
        ),
      ],
    ),
    ProjectNode(
      name: 'test/',
      description: l10n.proyectoTreeTest,
      children: [
        ProjectNode(
          name: 'support/',
          description: l10n.proyectoTreeTestSupport,
        ),
        ProjectNode(name: 'core/', description: l10n.proyectoTreeTestCore),
        ProjectNode(
          name: 'features/',
          description: l10n.proyectoTreeTestFeatures,
        ),
      ],
    ),
    ProjectNode(name: 'android/', description: l10n.proyectoTreeAndroid),
    ProjectNode(name: 'ios/', description: l10n.proyectoTreeIos),
    ProjectNode(name: 'web/', description: l10n.proyectoTreeWeb),
    ProjectNode(name: 'linux/', description: l10n.proyectoTreeLinux),
    ProjectNode(name: 'macos/', description: l10n.proyectoTreeMacos),
    ProjectNode(name: 'windows/', description: l10n.proyectoTreeWindows),
    ProjectNode(name: 'Makefile', description: l10n.proyectoTreeMakefile),
    ProjectNode(name: 'pubspec.yaml', description: l10n.proyectoTreePubspec),
    ProjectNode(
      name: 'analysis_options.yaml',
      description: l10n.proyectoTreeAnalysisOptions,
    ),
    ProjectNode(name: 'l10n.yaml', description: l10n.proyectoTreeL10nYaml),
    ProjectNode(name: 'README.md', description: l10n.proyectoTreeReadme),
    ProjectNode(name: 'AGENTS.md', description: l10n.proyectoTreeAgents),
    ProjectNode(name: 'CLAUDE.md', description: l10n.proyectoTreeClaude),
    ProjectNode(
      name: 'CONTRIBUTING.md',
      description: l10n.proyectoTreeContributing,
    ),
    ProjectNode(
      name: 'template.json',
      description: l10n.proyectoTreeTemplateJson,
    ),
  ],
);
