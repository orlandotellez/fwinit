export const reactNativeProjectTree = `mobile-app/
├── app/
│   ├── _layout.tsx
│   ├── +html.tsx
│   ├── +not-found.tsx
│   └── (tabs)/
│       ├── _layout.tsx
│       ├── index.tsx
│       ├── project.tsx
│       └── systems.tsx
├── assets/
│   └── images/
├── scripts/
│   └── reset-project.js
├── src/
│   └── shared/
│       ├── components/
│       │   ├── layout/
│       │   │   └── ScreenWrapper.tsx
│       │   └── ui/
│       │       ├── CodeBlock.tsx
│       │       ├── FwinitLogo.tsx
│       │       └── ThemeToggle.tsx
│       ├── data/
│       │   ├── design-systems.ts
│       │   ├── fwinit.ts
│       │   └── project-tree.ts
│       ├── lib/
│       │   ├── colors.ts
│       │   ├── index.ts
│       │   ├── layout.ts
│       │   ├── radius.ts
│       │   ├── spacing.ts
│       │   ├── theme.tsx
│       │   └── typography.ts
│       └── types/
│           └── index.ts
├── app.json
├── eslint.config.js
├── package.json
├── tsconfig.json
└── README.md`;

export const projectStartSteps = [
  {
    title: 'Instalar dependencias',
    command: 'npm install',
  },
  {
    title: 'Levantar Expo',
    command: 'npm start',
  },
  {
    title: 'Abrir en tu dispositivo',
    command: 'npm run android  ·  npm run ios  ·  npm run web',
  },
];
