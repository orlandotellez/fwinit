export interface InstallCommand {
  pm: 'pnpm' | 'npm' | 'bun';
  command: string;
}

export interface FwinitFact {
  value: string;
  label: string;
}

export interface Highlight {
  title: string;
  text: string;
}

export interface CommandExample {
  label: string;
  command: string;
}

export interface DesignSystemInfo {
  id: string;
  name: string;
  tagline: string;
  accent: string;
  command: string;
}
