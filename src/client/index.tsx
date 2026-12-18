/**
 * Client half of @dong-victor/dsh-starter (standalone DSH plugin):
 * - Registers the "服务" (Services) right-sidebar tab directly via
 *   `ctx.sidebarRightTabs` + `sidebar.right.pane.tab` (no dsh-better-sidebar).
 * - Registers the settings panel in DSH Plugin Manager's detail page
 *   (`plugins.detail.section`) for `@dong-victor/dsh-starter`.
 * @module dsh-starter/client
 */

import { createElement, type ReactNode } from 'react'
import type { Context } from '@deepseek-ai/cordis'
import { ServicesTab } from './ServicesTab.tsx'
import { SettingsPanel } from './SettingsPanel.tsx'
import { injectStyles } from './injectStyles.ts'
import { sessionFileAddress } from './fileAddress.ts'
import type { PluginDetailSubject, SidebarRightTabInfo, StarterClientContext } from './types.ts'

const PKG_NAME = '@dong-victor/dsh-starter'
const TAB_ID = '@dong-victor/dsh-starter'
const SECTION_ID = 'dsh-starter-settings'

/** Services required before mounting. */
export const inject = ['slots', 'sidebarRightTabs']

function StarterTabBody(props: {
  sessionId: string
  ctx: Context
  useTabInfo?: () => SidebarRightTabInfo
}): ReactNode {
  const tabInfo = props.useTabInfo?.()
  const openFile = (path: string, line?: number): void => {
    const address = sessionFileAddress(props.sessionId, path)
    tabInfo?.tab.actions.openResource(
      address,
      line !== undefined ? { params: { line } } : undefined,
    )
  }
  return createElement(ServicesTab, {
    ctx: props.ctx,
    scope: { sessionId: props.sessionId },
    openFile,
  })
}

function StarterDetailSection(props: { subject?: PluginDetailSubject }): ReactNode {
  const subject = props.subject
  if (subject === undefined || subject === null || subject.kind !== 'bundle') return null
  if (subject.pkg?.name !== PKG_NAME) return null
  return createElement(SettingsPanel, {})
}

/** Plugin body. */
export function apply(ctx: StarterClientContext): void {
  injectStyles()

  // 1. Register standalone "服务" page tab type in DSH native right sidebar.
  ctx.effect(() => ctx.sidebarRightTabs.register({
    id: TAB_ID,
    kind: 'starter',
    multiple: false,
    keepMounted: true,
    priority: 'extension',
    title: () => '服务',
    guide: [{
      id: 'services',
      order: 30,
      title: () => '服务',
      description: () => '管理运行配置与实时日志监控',
    }],
  }), 'dsh-starter: tab type')

  // 2. Register the tab body in `sidebar.right.pane.tab`.
  ctx.effect(() => ctx.slots.inject('sidebar.right.pane.tab', () => ctx.slots.register({
    name: 'sidebar.right.pane.tab',
    key: TAB_ID,
    inject: (sessionId: string) => ({
      sessionId,
      ctx: ctx as unknown as Context,
    }),
  }, StarterTabBody)), 'dsh-starter: services tab')

  // 3. Register the settings panel on this plugin's detail page (`plugins.detail.section`).
  ctx.effect(() => ctx.slots.inject('plugins.detail.section', () => ctx.slots.register({
    name: 'plugins.detail.section',
    id: SECTION_ID,
    order: 10,
  }, StarterDetailSection)), 'dsh-starter: detail section')
}
