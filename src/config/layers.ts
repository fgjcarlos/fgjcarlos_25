/**
 * The five layers of an industrial installation, from the field to the
 * screen. Projects declare the layers they cover in their frontmatter
 * (`layers`), so the capability map on the home page is built from content.
 */
export const LAYER_IDS = [
  "campo",
  "edge",
  "mensajeria",
  "servicios",
  "interfaz",
] as const;

export type LayerId = (typeof LAYER_IDS)[number];

export interface Capability {
  title: string;
  detail: string;
}

export interface Layer {
  id: LayerId;
  name: string;
  summary: string;
  description: string;
  capabilities: Capability[];
  tech: string[];
}

export const LAYERS: Layer[] = [
  {
    id: "campo",
    name: "Campo",
    summary: "PLCs, sensores, robótica",
    description:
      "Donde empieza todo. Vengo de la automatización industrial y la robótica: sé leer un proceso, no solo un JSON.",
    capabilities: [
      {
        title: "PLCs Rockwell",
        detail: "ControlLogix y CompactLogix por CIP / EtherNet/IP",
      },
      {
        title: "Tags y señales",
        detail: "Qué se lee, qué se escribe y quién lo autoriza",
      },
      {
        title: "Robótica y control",
        detail: "Base profesional en células y automatización",
      },
      {
        title: "Escrituras con permiso",
        detail: "ACLs por tag y registro de cada escritura",
      },
    ],
    tech: ["EtherNet/IP", "CIP", "Logix tags"],
  },
  {
    id: "edge",
    name: "Edge",
    summary: "Gateways, Node-RED, contenedores",
    description:
      "Lo que se ejecuta junto a la máquina, en hardware modesto y a veces sin red: gateways, Node-RED y servicios en Docker.",
    capabilities: [
      {
        title: "Node-RED en producción",
        detail: "Supervisión, backups, paquetes y logs",
      },
      {
        title: "Nodos para Node-RED",
        detail: "Paquetes npm publicados y probados",
      },
      {
        title: "Despliegue en campo",
        detail: "Binarios únicos, Docker multi-arch, systemd, ARM",
      },
      {
        title: "Offline-first",
        detail: "Funciona sin nube, sincroniza después",
      },
    ],
    tech: ["Node-RED", "Docker", "systemd", "ARM"],
  },
  {
    id: "mensajeria",
    name: "Mensajería",
    summary: "MQTT, Sparkplug B, OPC UA",
    description:
      "La columna vertebral: brokers, topics y payloads validados, con protocolos abiertos a los que cualquier sistema puede suscribirse.",
    capabilities: [
      { title: "Brokers MQTT", detail: "Mosquitto con usuarios, roles y ACLs" },
      {
        title: "Sparkplug B",
        detail: "Métricas con estado, nacimiento y muerte",
      },
      { title: "OPC UA", detail: "Servidor de variables bidireccional" },
      { title: "Contratos por topic", detail: "JSON Schema y validación" },
    ],
    tech: ["MQTT", "Sparkplug B", "OPC UA"],
  },
  {
    id: "servicios",
    name: "Servicios y APIs",
    summary: "Backends, control planes",
    description:
      "Backends que se despliegan en planta: APIs documentadas, permisos, audit trail y métricas. Envuelven lo que ya funciona en vez de reemplazarlo.",
    capabilities: [
      {
        title: "Control planes",
        detail: "Gobernar software existente sin tocar su core",
      },
      {
        title: "APIs REST + OpenAPI",
        detail: "Contratos claros para integrar",
      },
      { title: "Seguridad", detail: "JWT, RBAC, mTLS, rate limiting, audit" },
      {
        title: "Observabilidad",
        detail: "Prometheus, logs estructurados, Grafana",
      },
    ],
    tech: ["Go", "OpenAPI", "SQLite", "Prometheus"],
  },
  {
    id: "interfaz",
    name: "Interfaz",
    summary: "HMI, dashboards, UIs de operación",
    description:
      "Las pantallas que usa quien opera: sinópticos, faceplates, alarmas, tendencias y configuración sin terminal.",
    capabilities: [
      { title: "HMI y sinópticos", detail: "Procesos en vivo ligados por tag" },
      { title: "Dashboards en tiempo real", detail: "WebSocket y SSE" },
      { title: "UIs de operación", detail: "Roles, backups, mapeo de tags" },
      {
        title: "Constructores visuales",
        detail: "Drag and drop para quien no programa",
      },
    ],
    tech: ["Svelte", "React", "SVG", "Tailwind"],
  },
];
