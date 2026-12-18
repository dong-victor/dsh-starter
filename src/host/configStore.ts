/**
 * Config store: CRUD for run configurations, persisted as JSON in the
 * session's working directory (`<cwd>/.dsh/run-configs.json`). All paths
 * are canonical (already passed through the session gate) — this service
 * trusts its caller for path safety.
 * @module dsh-better-sidebar-starter/host/configStore
 */

import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join, dirname, isAbsolute, resolve } from 'node:path'
import { homedir } from 'node:os'
import { randomUUID } from 'node:crypto'

/** Supported configuration types. */
export type RunConfigType = 'npm' | 'springboot' | 'python' | 'custom'

/** Per-config runtime overrides: optional tool paths that override the global
 *  settings for this specific run config. Empty string means "use global". */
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
  /** Relative to session cwd; defaults to '.'. */
  cwd: string
  env: Record<string, string>
  /** JVM arguments (springboot only, e.g. "-Xmx512m -Dspring.profiles.active=dev"). */
  jvmArgs?: string
  /** Program arguments (appended after command, e.g. "--server.port=8080"). */
  args?: string
  /** Per-config runtime tool overrides (Java/Node/Python/Maven). */
  runtime?: RunRuntime
  /** User-level config: stored outside any workspace, visible from every one.
   *  Its cwd is kept absolute (fixed at save time) so it means the same thing
   *  in every workspace. */
  global?: boolean
  createdAt: number
  updatedAt: number
  lastRunAt: number | null
}

/** The on-disk file shape. */
interface ConfigFile {
  configs: RunConfig[]
  version: number
}

const FILE_VERSION = 1
const CONFIG_DIR = '.dsh'
const CONFIG_FILE = 'run-configs.json'
const GLOBAL_DIR = 'starter'

/** Resolve the config file path inside a canonical session cwd. */
function configFilePath(cwd: string): string {
  return join(cwd, CONFIG_DIR, CONFIG_FILE)
}

/** User-level store, shared by every workspace on this machine. */
function globalConfigFilePath(): string {
  return join(homedir(), CONFIG_DIR, GLOBAL_DIR, CONFIG_FILE)
}

/** Read one store file; any unreadable/invalid file reads as empty. */
async function readStore(filePath: string): Promise<RunConfig[]> {
  let raw: string
  try {
    raw = await readFile(filePath, 'utf8')
  } catch {
    return []
  }
  try {
    const parsed = JSON.parse(raw) as ConfigFile
    if (!Array.isArray(parsed.configs)) return []
    return parsed.configs.filter((c): c is RunConfig =>
      typeof c === 'object' && c !== null
      && typeof c.id === 'string'
      && typeof c.name === 'string'
      && typeof c.type === 'string'
      && typeof c.command === 'string'
      && typeof c.cwd === 'string'
      && typeof c.env === 'object' && c.env !== null
      && (typeof c.jvmArgs === 'string' || c.jvmArgs === undefined)
      && (typeof c.args === 'string' || c.args === undefined)
      && (typeof c.runtime === 'object' || c.runtime === undefined)
      && (typeof c.global === 'boolean' || c.global === undefined)
      && typeof c.createdAt === 'number'
      && typeof c.updatedAt === 'number'
      && (c.lastRunAt === null || typeof c.lastRunAt === 'number'),
    )
  } catch {
    return []
  }
}

/** Write one store file (mkdir then write). */
async function writeStore(filePath: string, configs: RunConfig[]): Promise<void> {
  await mkdir(dirname(filePath), { recursive: true })
  const payload: ConfigFile = { configs, version: FILE_VERSION }
  await writeFile(filePath, JSON.stringify(payload, null, 2), 'utf8')
}

/** Configs stored in the session workspace (`<cwd>/.dsh/run-configs.json`). */
export async function readWorkspaceConfigs(cwd: string): Promise<RunConfig[]> {
  return readStore(configFilePath(cwd))
}

/** Configs stored at user level (`<home>/.dsh/starter/run-configs.json`). */
export async function readGlobalConfigs(): Promise<RunConfig[]> {
  return readStore(globalConfigFilePath())
}

/**
 * Every config visible from a workspace: global ones first, then the
 * workspace's own. Duplicate ids (possible only after a hand-edited file)
 * resolve in favour of the global copy.
 */
export async function readConfigs(cwd: string): Promise<RunConfig[]> {
  const [globalConfigs, workspaceConfigs] = await Promise.all([
    readGlobalConfigs(),
    readWorkspaceConfigs(cwd),
  ])
  const seen = new Set<string>()
  const merged: RunConfig[] = []
  for (const config of [...globalConfigs, ...workspaceConfigs]) {
    if (seen.has(config.id)) continue
    seen.add(config.id)
    merged.push(config)
  }
  return merged
}

/**
 * Create a new config or update an existing one (matched by id).
 *
 * `input.global` picks the store: true = user level (visible from every
 * workspace), false = this workspace. Omitting it preserves the config's
 * current scope, so partial updates never move a config by accident.
 */
export async function upsertConfig(cwd: string, input: Partial<RunConfig> & { name?: string }): Promise<RunConfig> {
  const now = Date.now()
  const globalPath = globalConfigFilePath()
  const workspacePath = configFilePath(cwd)
  const [globalConfigs, workspaceConfigs] = await Promise.all([
    readStore(globalPath),
    readStore(workspacePath),
  ])

  // Locate the config being edited in either store (an id lives in exactly
  // one of them, except after a hand-edited file).
  let existing: RunConfig | undefined
  let sourcePath: string | undefined
  let sourceList: RunConfig[] | undefined
  if (input.id !== undefined) {
    const gi = globalConfigs.findIndex((c) => c.id === input.id)
    const wi = workspaceConfigs.findIndex((c) => c.id === input.id)
    if (gi >= 0) {
      existing = globalConfigs[gi]
      sourcePath = globalPath
      sourceList = globalConfigs
    } else if (wi >= 0) {
      existing = workspaceConfigs[wi]
      sourcePath = workspacePath
      sourceList = workspaceConfigs
    }
  }

  const isGlobal = input.global !== undefined ? input.global : existing?.global === true

  const base: RunConfig = existing ?? {
    id: input.id ?? randomUUID(),
    name: '',
    type: 'custom',
    command: '',
    cwd: '.',
    env: {},
    jvmArgs: '',
    args: '',
    createdAt: now,
    updatedAt: now,
    lastRunAt: null,
  }
  const config: RunConfig = {
    ...base,
    name: input.name ?? base.name,
    type: input.type ?? base.type,
    command: input.command ?? base.command,
    cwd: input.cwd ?? base.cwd,
    env: input.env ?? base.env,
    jvmArgs: input.jvmArgs ?? base.jvmArgs,
    args: input.args ?? base.args,
    runtime: input.runtime ?? base.runtime,
    updatedAt: now,
  }

  if (isGlobal) {
    // A global config outlives the workspace that created it, so a relative
    // cwd would silently retarget after a workspace switch. Pin it to the
    // absolute directory it means right now.
    config.cwd = config.cwd === '' ? cwd : isAbsolute(config.cwd) ? config.cwd : resolve(cwd, config.cwd)
    config.global = true
  } else {
    delete config.global
  }

  const targetPath = isGlobal ? globalPath : workspacePath
  const targetList = isGlobal ? globalConfigs : workspaceConfigs

  // Scope changed → remove the copy left behind in the other store.
  if (sourceList !== undefined && sourcePath !== undefined && sourcePath !== targetPath) {
    const idx = sourceList.findIndex((c) => c.id === config.id)
    if (idx >= 0) sourceList.splice(idx, 1)
    await writeStore(sourcePath, sourceList)
  }

  const targetIndex = targetList.findIndex((c) => c.id === config.id)
  if (targetIndex >= 0) targetList[targetIndex] = config
  else targetList.push(config)
  await writeStore(targetPath, targetList)
  return config
}

/** Load both stores as [path, configs] pairs. */
async function readBothStores(cwd: string): Promise<Array<[string, RunConfig[]]>> {
  const globalPath = globalConfigFilePath()
  const workspacePath = configFilePath(cwd)
  const [globalConfigs, workspaceConfigs] = await Promise.all([
    readStore(globalPath),
    readStore(workspacePath),
  ])
  return [[globalPath, globalConfigs], [workspacePath, workspaceConfigs]]
}

/** Delete a config by id, wherever it lives. Returns true if it was removed. */
export async function deleteConfig(cwd: string, id: string): Promise<boolean> {
  let removed = false
  for (const [filePath, configs] of await readBothStores(cwd)) {
    const idx = configs.findIndex((c) => c.id === id)
    if (idx < 0) continue
    configs.splice(idx, 1)
    await writeStore(filePath, configs)
    removed = true
  }
  return removed
}

/** Stamp a config's lastRunAt (called when an instance starts). */
export async function stampLastRun(cwd: string, id: string): Promise<void> {
  for (const [filePath, configs] of await readBothStores(cwd)) {
    const idx = configs.findIndex((c) => c.id === id)
    if (idx < 0) continue
    configs[idx].lastRunAt = Date.now()
    await writeStore(filePath, configs)
    return
  }
}
