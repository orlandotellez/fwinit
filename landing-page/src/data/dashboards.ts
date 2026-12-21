// Catálogo de dashboards por sistema de diseño y app para la página de plantillas.

export const designSystemIds = [
  'md3',
  'hig',
  'skillset',
  'skeleton',
  'pastel',
  'console',
  'fluent',
  'cajora',
] as const;

export type DesignSystemId = (typeof designSystemIds)[number];

export const appIds = [
  'barberia',
  'inventario',
  'pos',
  'agenda',
  'restaurante',
  'finanzas',
  'rrhh',
  'crm',
] as const;

export type AppId = (typeof appIds)[number];

export interface DesignSystem {
  id: DesignSystemId;
  name: string;
  tagline: string;
}

export interface AppCategory {
  id: AppId;
  label: string;
}

export interface Dashboard {
  id: string;
  system: DesignSystemId;
  systemName: string;
  app: AppId;
  appLabel: string;
  description: string;
  image: string;
  command: string;
  demoUrl: string;
}

export const designSystems: readonly DesignSystem[] = [
  {
    id: 'md3',
    name: 'Material Design 3',
    tagline: 'El sistema base: tokens, siete temas de color, claro y oscuro.',
  },
  {
    id: 'hig',
    name: 'Apple · Human Interface Guidelines',
    tagline: 'Listas agrupadas, sidebar translúcida y acento del sistema.',
  },
  {
    id: 'skillset',
    name: 'Skillset · neutro',
    tagline: 'Sistema neutro con siete acentos y tarjetas hairline, se eligen en Ajustes.',
  },
  {
    id: 'skeleton',
    name: 'Skeleton · wireframe',
    tagline:
      'Monocromo oscuro con píldoras y esqueletos de carga, marco claro y barra de iconos.',
  },
  {
    id: 'pastel',
    name: 'Pastel · tarjetas suaves',
    tagline:
      'Barra lateral de color sólido, panel blanco y tarjetas grandes en tonos suaves.',
  },
  {
    id: 'console',
    name: 'Console · estilo opencode',
    tagline:
      'Consola oscura y densa: barra lateral con árbol, tablas, gráfico de línea y tarjetas de estado.',
  },
  {
    id: 'fluent',
    name: 'Fluent 2 · Microsoft',
    tagline:
      'Tokens alias de Fluent 2, Segoe UI Variable, tarjetas con sombra en capas y rampas de marca.',
  },
  {
    id: 'cajora',
    name: 'Cajora · consola comercial',
    tagline:
      'Consola comercial oscura con siete temas de acento que cambian el tinte de superficie y el acento, no la estructura.',
  },
];

export const apps: readonly AppCategory[] = [
  { id: 'barberia', label: 'Barbería' },
  { id: 'inventario', label: 'Inventario' },
  { id: 'pos', label: 'Punto de venta' },
  { id: 'agenda', label: 'Agenda' },
  { id: 'restaurante', label: 'Restaurante + KDS' },
  { id: 'finanzas', label: 'Finanzas' },
  { id: 'rrhh', label: 'RRHH' },
  { id: 'crm', label: 'CRM' },
];

const descriptions: Record<DesignSystemId, Record<AppId, string>> = {
  md3: {
    barberia: 'Panel del día, turnos, clientes, equipo, servicios, caja y ajustes.',
    inventario: 'Stock, productos, movimientos, proveedores y órdenes de compra.',
    pos: 'Catálogo, ticket, cobro con bottom sheet, ventas y caja del turno.',
    agenda: 'Grilla semanal días × horas con carriles y reserva rápida.',
    restaurante: 'Mapa de mesas, comandas y pantalla de cocina con timers en vivo.',
    finanzas: 'Resumen consolidado, flujo de caja y cuentas a cobrar y pagar.',
    rrhh: 'Equipo, fichaje con reloj en vivo, comisiones y sueldos.',
    crm: 'Clientes unificados, puntos, recompensas y campañas de WhatsApp.',
  },
  hig: {
    barberia: 'Listas agrupadas, switches iOS, sidebar translúcida y acento del sistema.',
    inventario:
      'Alertas de stock, productos, movimientos, proveedores y órdenes en listas agrupadas.',
    pos: 'Catálogo en grilla, ticket con steppers, cobro, ventas y caja del turno.',
    agenda: 'Grilla tipo Calendario con carriles, turnos, barberos y ajustes.',
    restaurante: 'Mapa de mesas, cocina KDS en columnas con timers y menú.',
    finanzas: 'Resumen consolidado, flujo de caja y cuentas a cobrar y pagar.',
    rrhh: 'Equipo, fichaje con reloj grande, comisiones y sueldos.',
    crm: 'Clientes, puntos y canjes, campañas de WhatsApp y ajustes.',
  },
  skillset: {
    barberia:
      'Tipografía Plus Jakarta, tarjetas hairline, barras rayadas, segmented en píldora y modo oscuro.',
    inventario:
      'Stock valorizado, productos, movimientos, proveedores y órdenes en tarjetas hairline.',
    pos: 'Catálogo en cuadrícula, ticket con steppers, ventas del día y caja del turno.',
    agenda: 'Calendario semanal de turnos por barbero, lista de turnos, equipo y horarios.',
    restaurante:
      'Mapa de mesas, comandas, pantalla KDS por estados y menú del mediodía.',
    finanzas: 'Ingresos por mes, margen neto, flujo de caja y cuentas a cobrar y pagar.',
    rrhh: 'Presentismo, fichaje con reloj, equipo, comisiones y liquidación.',
    crm: 'Embudo de captación, campañas, puntos por nivel y origen de leads.',
  },
  skeleton: {
    barberia:
      'Hoy, clientes, equipo, servicios, caja y ajustes con tres tonos monocromáticos.',
    inventario:
      'Stock, productos, movimientos, proveedores y órdenes en tarjetas monocromas.',
    pos: 'Catálogo en cuadrícula, ticket con totales, ventas del día y caja del turno.',
    agenda: 'Calendario semanal en esqueleto, turnos, barberos y horarios.',
    restaurante: 'Mapa de mesas, cocina en tres columnas y menú del mediodía.',
    finanzas: 'Ingresos por mes, margen con anillo, flujo de caja y cuentas.',
    rrhh: 'Presentismo, fichaje con reloj, equipo y comisiones.',
    crm: 'Embudo de captación, clientes, campañas y puntos.',
  },
  pastel: {
    barberia:
      'Panel de hoy con tarjetas de servicios, calendario y equipo, más turnos, clientes, equipo, servicios, caja y ajustes.',
    inventario: 'Stock, productos, movimientos, proveedores y órdenes en tarjetas suaves.',
    pos: 'Vender con catálogo y ticket, ventas del día y caja del turno.',
    agenda: 'Turnos del día, agenda semanal y barberos con su ocupación.',
    restaurante: 'Salón, cocina en curso y menú del mediodía.',
    finanzas: 'Resumen por unidad, flujo de caja y cuentas a cobrar y pagar.',
    rrhh: 'Equipo, fichaje, comisiones y liquidación.',
    crm: 'Pipeline, clientes, campañas y puntos.',
  },
  console: {
    barberia:
      'Home con gráfico de ocupación, tabla de turnos, caja, clientes, equipo, servicios y ajustes con acento de consola.',
    inventario:
      'Resumen con alertas y cobertura, productos, movimientos, proveedores y órdenes.',
    pos: 'Vender con catálogo y ticket, ventas del turno y caja.',
    agenda: 'Home con gráfico de ocupación, turnos y barberos.',
    restaurante: 'Salón con mesas, cocina en curso y menú.',
    finanzas: 'Resumen de ingresos, flujo de caja y cuentas.',
    rrhh: 'Asistencia, fichaje, equipo y comisiones.',
    crm: 'Embudo, clientes, campañas y puntos.',
  },
  fluent: {
    barberia:
      'Panel, turnos, clientes, equipo, servicios, caja y ajustes con tema claro/oscuro/automático y rampas de marca web, Teams, Excel y PowerPoint.',
    inventario:
      'Panel con alertas de stock, productos, movimientos, proveedores y órdenes.',
    pos: 'Vender con catálogo y ticket, ventas del día y caja del turno.',
    agenda: 'Turnos de hoy, agenda semanal y barberos con su ocupación.',
    restaurante: 'Salón con mesas y reservas, cocina en curso y menú.',
    finanzas: 'Resumen por unidad, flujo de caja y cuentas a cobrar y pagar.',
    rrhh: 'Equipo, fichaje, comisiones y liquidación.',
    crm: 'Pipeline de leads, clientes, campañas y puntos.',
  },
  cajora: {
    agenda: 'Home con ocupación semanal, turnos de la semana, barberos y ajustes.',
    barberia:
      'Resumen con ocupación semanal, caja de hoy, turnos, clientes, equipo, servicios y ajustes.',
    crm: 'Pipeline con embudo de captación, clientes, puntos, campañas y ajustes.',
    finanzas:
      'Home de Grupo La Navaja con facturación mensual, margen neto, flujo de caja y cuentas a cobrar y pagar.',
    inventario:
      'Resumen del depósito con cobertura, alertas de stock, productos, movimientos, proveedores y órdenes de compra.',
    pos: 'Vender con catálogo y ticket, ventas del día, caja del turno y ajustes.',
    restaurante: 'Salón con mesas y cobros, cocina KDS, menú y ajustes.',
    rrhh: 'Home de personal con presentismo y equipo de hoy, fichaje con reloj, comisiones y liquidación.',
  },
};

export const dashboards: readonly Dashboard[] = designSystems.flatMap((system) =>
  apps.map((app) => ({
    id: `${system.id}-${app.id}`,
    system: system.id,
    systemName: system.name,
    app: app.id,
    appLabel: app.label,
    description: descriptions[system.id][app.id],
    image:
      system.id === 'cajora'
        ? `/templates/cajora/${app.id}.svg`
        : `/templates/${system.id}/${app.id}.webp`,
    command: `fwinit ${system.id} ${app.id} mi-${app.id}`,
    demoUrl: `/dashboards/${system.id}/${app.id}/`,
  })),
);
