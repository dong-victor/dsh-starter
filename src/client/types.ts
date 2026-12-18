/**
 * Shared client-side types, mirroring the host-side interfaces.
 * @module dsh-better-sidebar-starter/client/types
 */

/** Supported configuration types. */
export type RunConfigType = 'npm' | 'springboot' | 'python' | 'custom'

/** Per-config runtime tool overrides (optional; empty string = use global/system). */
export interface RunRuntime {
  java?: string
  node?: string
  python?: string
  mvn?: string
}

/** One persisted run configuration. */
export interface RunConfig {
  id: string
  name: string
  type: RunConfigType
  command: string
  cwd: string
  env: Record<string, string>
  /** JVM arguments (springboot only, e.g. "-Xmx512m -Dspring.profiles.active=dev"). */
  jvmArgs?: string
  /** Program arguments (appended after command, e.g. "--server.port=8080"). */
  args?: string
  /** Per-config runtime tool overrides. */
  runtime?: RunRuntime
  /** User-level config: visible from every workspace; cwd is absolute. */
  global?: boolean
  createdAt: number
  updatedAt: number
  lastRunAt: number | null
}

/** One running or recently-finished process instance. */
export interface RunInstance {
  id: string
  configId: string
  configName: string
  configType: RunConfigType
  command: string
  cwd: string
  status: 'running' | 'exited' | 'killed' | 'error'
  pid: number
  startedAt: number
  exitedAt: number | null
  exitCode: number | null
}

/** One log entry. `meta` lines are host-authored (start/exit summary) and
 *  are only rendered in persisted history views. */
export interface LogEntry {
  stream: 'stdout' | 'stderr' | 'meta'
  text: string
  ts: number
}

/** Session scope passed to host REST endpoints. */
export interface SessionScope {
  sessionId: string
  cwd?: string
}

/** Open a file in DSH's native right sidebar (optional 1-based line). */
export type OpenFileFn = (path: string, line?: number) => void

/** Minimal structural shape of DSH's right-sidebar tab info hook. */
export interface SidebarRightTabInfo {
  readonly tab: {
    readonly id: string
    readonly actions: {
      openResource(address: string, options?: { readonly params?: Record<string, unknown> }): void
    }
  }
}

/** Minimal structural shape of `plugins.detail.section` owner subject prop. */
export interface PluginDetailSubject {
  readonly kind?: string
  readonly pkg?: { readonly name?: string }
}

/** Structural client context for @dong-victor/dsh-starter. */
export interface StarterClientContext {
  effect(fn: () => void | (() => void), label?: string): void
  get?(name: string): unknown
  slots: {
    inject(slotName: string, factory: () => () => void): () => void
    register(descriptor: Record<string, unknown>, component: unknown): () => void
  }
  sidebarRightTabs: {
    register(definition: {
      readonly id: string
      readonly kind: string
      readonly multiple?: boolean
      readonly keepMounted?: boolean
      readonly priority?: 'extension' | 'builtin' | 'fallback'
      readonly title: (address: string) => string
      readonly guide?: readonly {
        readonly id: string
        readonly order: number
        readonly title: () => string
        readonly description?: () => string
      }[]
    }): () => void
  }
}

/** WebSocket message types from the server. */
export type WsMessage =
  | { type: 'history'; entries: LogEntry[] }
  | { type: 'log'; entry: LogEntry }
  | { type: 'status'; status: string; exitCode: number | null }
  | { type: 'error'; message: string }
