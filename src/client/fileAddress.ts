/**
 * Minimal DSH `dsh-resource://file/...` address builder (mirrors
 * `@deepseek-ai/dsh-util-workspace-path/file-address`). Kept inline so the
 * browser bundle carries zero runtime dependency on host utility modules.
 * @module dsh-starter/client/fileAddress
 */

const FILE_ADDRESS_PREFIX = 'dsh-resource://file/'

function encodeSegment(segment: string): string {
  return encodeURIComponent(segment).replace(/%3A/gi, ':')
}

function encodePath(path: string): string {
  return path.split('/').map(encodeSegment).join('/')
}

/**
 * Build a session-scoped `dsh-resource://file/session/<sessionId>/<path>` URI
 * suitable for `tab.actions.openResource(...)`.
 */
export function sessionFileAddress(sessionId: string, path: string): string {
  const normalized = path.replace(/\\/g, '/').replace(/^(?:\.\/)+/, '')
  return `${FILE_ADDRESS_PREFIX}session/${encodeSegment(sessionId)}/${encodePath(normalized)}`
}
