import type { IconName } from '../../shared/components/icon/icon.component';

export const TOOL_IDS = ['json', 'base64', 'uuid', 'hash', 'jwt', 'regex'] as const;
export type ToolId = (typeof TOOL_IDS)[number];

export interface ToolDefinition {
  id: ToolId;
  route: string;
  icon: IconName;
  /** Search keywords (language-independent). */
  keywords: string;
}

export const TOOLS: readonly ToolDefinition[] = [
  {
    id: 'json',
    route: '/json-formatter',
    icon: 'braces',
    keywords: 'json format minify validate pretty',
  },
  { id: 'base64', route: '/base64', icon: 'binary', keywords: 'base64 encode decode unicode' },
  { id: 'uuid', route: '/uuid', icon: 'fingerprint', keywords: 'uuid guid v4 random id' },
  { id: 'hash', route: '/hash', icon: 'hash', keywords: 'hash sha sha256 sha384 sha512 digest' },
  { id: 'jwt', route: '/jwt', icon: 'key', keywords: 'jwt token decode claims bearer' },
  {
    id: 'regex',
    route: '/regex',
    icon: 'regex',
    keywords: 'regex regexp regular expression match',
  },
];

export function findToolByUrl(url: string): ToolDefinition | undefined {
  const path = url.split(/[?#]/)[0];
  return TOOLS.find((t) => t.route === path);
}
