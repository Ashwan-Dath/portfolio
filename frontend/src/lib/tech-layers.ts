/**
 * lib/tech-layers.ts
 * Sorts a project's technology names into the layers of a stack (front end, back end, data, cloud), so the
 * project dialog can draw "how it's built" as a flow from the browser to the cloud, the same way the Lab's
 * architecture board does. Names the table doesn't know go under "Tools", so nothing is dropped.
 * Used by: components/ProjectSearch/ProjectDialog.tsx.
 */

export type Layer = 'Front end' | 'Back end' | 'Data' | 'Cloud' | 'Tools';

/** Display order of the layers, left to right: the direction a request travels. */
export const LAYER_ORDER: readonly Layer[] = ['Front end', 'Back end', 'Data', 'Cloud', 'Tools'];

/** Which layer a technology belongs to, by lower-cased name. Add to this table as your projects grow. */
const LAYER_OF: Record<string, Layer> = {
  html: 'Front end',
  css: 'Front end',
  javascript: 'Front end',
  typescript: 'Front end',
  react: 'Front end',
  'react native': 'Front end',
  'next.js': 'Front end',
  redux: 'Front end',
  vue: 'Front end',
  angular: 'Front end',
  tailwind: 'Front end',
  'node.js': 'Back end',
  express: 'Back end',
  java: 'Back end',
  'spring boot': 'Back end',
  python: 'Back end',
  django: 'Back end',
  graphql: 'Back end',
  rest: 'Back end',
  appsync: 'Back end',
  lambda: 'Back end',
  postgresql: 'Data',
  mysql: 'Data',
  mongodb: 'Data',
  redis: 'Data',
  dynamodb: 'Data',
  s3: 'Data',
  neon: 'Data',
  aws: 'Cloud',
  gcp: 'Cloud',
  'cloud run': 'Cloud',
  ec2: 'Cloud',
  cognito: 'Cloud',
  amplify: 'Cloud',
  vercel: 'Cloud',
  docker: 'Cloud',
  'github actions': 'Cloud',
};

export type LayerGroup = { layer: Layer; items: string[] };

/** The layer a technology name belongs to ("Tools" when unknown). Case does not matter. */
export function layerOf(tech: string): Layer {
  return LAYER_OF[tech.trim().toLowerCase()] ?? 'Tools';
}

/** The project's technologies grouped by layer, in display order, without empty layers. Order within a layer is kept. */
export function groupByLayer(tech: readonly string[]): LayerGroup[] {
  const groups = new Map<Layer, string[]>(LAYER_ORDER.map((layer) => [layer, []]));
  for (const name of tech) groups.get(layerOf(name))?.push(name);
  return LAYER_ORDER.map((layer) => ({ layer, items: groups.get(layer) ?? [] })).filter((group) => group.items.length > 0);
}
