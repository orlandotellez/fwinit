import type {
  CommandExample,
  FwinitFact,
  Highlight,
  InstallCommand,
} from '../types';

export const fwinitInfo = {
  name: 'fwinit',
  tagline: 'Scaffolding full stack que ya viene con criterio.',
  description:
    'CLI open source para crear proyectos full stack desde plantillas reales: backend, frontend, base de datos y skills de agentes incluidos.',
  repoUrl: 'https://github.com/orlandotellez/fwinit',
  npmUrl: 'https://www.npmjs.com/package/fwinit',
  installCommands: [
    { pm: 'pnpm', command: 'pnpm add -g fwinit' },
    { pm: 'npm', command: 'npm install -g fwinit' },
    { pm: 'bun', command: 'bun add -g fwinit' },
  ] satisfies InstallCommand[],
  facts: [
    { value: '5', label: 'backends' },
    { value: '4', label: 'frontends' },
    { value: '8', label: 'sistemas de diseño' },
    { value: '3', label: 'carpetas de skills' },
  ] satisfies FwinitFact[],
  highlights: [
    {
      title: 'Un CLI, tres alcances',
      text: 'Creá un full stack (backend + frontend), solo una API o solo una app móvil o web, sin configurar nada a mano.',
    },
    {
      title: 'Skills para tu agente',
      text: 'El bundle de skills viaja a .opencode/, .pi/ y .agents/ para que tu agente arranque con contexto y specs.',
    },
    {
      title: 'Sistemas de diseño',
      text: 'Ocho sistemas con ocho apps de gestión cada uno: elegís uno y se copia completo con su galería y template.json.',
    },
  ] satisfies Highlight[],
  commands: [
    { label: 'Crear un proyecto', command: 'fwinit fullstack mi-proyecto' },
    { label: 'Un solo template', command: 'fwinit fastify mi-api' },
    { label: 'Un sistema de diseño', command: 'fwinit design md3 mi-panel' },
    { label: 'Ver templates', command: 'fwinit list' },
    { label: 'Actualizar fwinit', command: 'fwinit update' },
  ] satisfies CommandExample[],
};
