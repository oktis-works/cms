import { Hono } from 'hono'
import { createThemePreviewToken, describeThemeBuild, getCurrentTenantIdSync, themeService } from '../../../modules/index.js'
import { authMiddleware, requirePermission } from '../../middleware/auth.js'

const themes = new Hono()

/** Adds the read-only artifact status consumed by the Admin Themes screen. */
function withBuildStatus<T extends { name: string; manifest?: unknown }>(rows: T[]): Array<T & { build: ReturnType<typeof describeThemeBuild> }> {
  return rows.map((row) => ({ ...row, build: describeThemeBuild(row) }))
}

themes.use('*', authMiddleware)

// Leitura pura: lista o estado do banco SEM escrever. A descoberta de temas
// no disco é explícita em POST /sync — operação de leitura não deve disparar
// side-effect de escrita.
themes.get('/', requirePermission('read', 'theme'), async (c) => {
  try {
    const result = await themeService.list()
    return c.json(withBuildStatus(result))
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to list themes'
    return c.json({ error: message }, 500)
  }
})

// Sincroniza o diretório de temas com o banco (upsert por nome) e retorna o
// estado completo. Usada pela tela Temas do admin ao abrir/atualizar.
themes.post('/sync', requirePermission('create', 'theme'), async (c) => {
  try {
    const result = await themeService.syncFromDirectory();
    return c.json(withBuildStatus(result));
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to sync themes'
    return c.json({ error: message }, 500)
  }
})

themes.get('/health', requirePermission('read', 'theme'), async (c) => {
  try {
    const rows = await themeService.list()
    const themesWithBuild = withBuildStatus(rows)
    const active = themesWithBuild.find((theme) => theme.status === 'ACTIVE')
    const ready = Boolean(active && active.build?.status === 'ok')
    return c.json({
      ready,
      status: ready ? 'healthy' : 'degraded',
      activeTheme: active?.name ?? null,
      themes: themesWithBuild.map((theme) => ({ name: theme.name, status: theme.status, build: theme.build })),
    }, ready ? 200 : 503)
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to inspect theme health'
    return c.json({ ready: false, status: 'unhealthy', error: message }, 503)
  }
})

themes.post('/:id/preview-token', requirePermission('customize', 'theme'), async (c) => {
  try {
    const id = c.req.param('id') as string
    const theme = await themeService.getById(id)
    if (!theme) return c.json({ error: 'Theme not found' }, 404)
    const userId = c.get('userId') as string | undefined
    if (!userId) return c.json({ error: 'Authenticated user is required for theme preview' }, 401)
    const token = createThemePreviewToken({
      tenantId: getCurrentTenantIdSync(),
      themeId: theme.id,
      userId,
    })
    return c.json({ token, expiresIn: 300 })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to create theme preview token'
    return c.json({ error: message }, 400)
  }
})

themes.post('/:id/activate', requirePermission('update', 'theme'), async (c) => {
  try {
    const id = c.req.param('id') as string
    const result = await themeService.activate(id)
    if (!result) return c.json({ error: 'Theme not found' }, 404)
    return c.json({ ...result, build: describeThemeBuild(result) })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to activate theme'
    return c.json({ error: message }, 400)
  }
})

themes.post('/:id/deactivate', requirePermission('update', 'theme'), async (c) => {
  try {
    const id = c.req.param('id') as string
    const result = await themeService.deactivate(id)
    if (!result) return c.json({ error: 'Theme not found' }, 404)
    return c.json({ ...result, build: describeThemeBuild(result) })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to deactivate theme'
    return c.json({ error: message }, 400)
  }
})

themes.patch('/:id/config', requirePermission('customize', 'theme'), async (c) => {
  try {
    const id = c.req.param('id') as string
    const body = await c.req.json()
    const userId = c.get('userId') as string | undefined
    if (!body.config || typeof body.config !== 'object' || Array.isArray(body.config)) {
      return c.json({ error: 'Config must be an object' }, 400)
    }
    const current = await themeService.getById(id)
    if (!current) return c.json({ error: 'Theme not found' }, 404)
    const declared = new Set((current.manifest?.settings ?? []).map((field) => field.name))
    const currentKnownConfig = Object.fromEntries(
      Object.entries(current.config ?? {}).filter(([key]) => declared.has(key))
    )
    const result = await themeService.updateConfig(id, { ...currentKnownConfig, ...body.config }, userId)
    if (!result) return c.json({ error: 'Theme not found' }, 404)
    return c.json(result)
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to update theme config'
    return c.json({ error: message }, 400)
  }
})

themes.delete('/:id', requirePermission('delete', 'theme'), async (c) => {
  try {
    const id = c.req.param('id') as string
    const removed = await themeService.uninstall(id)
    if (!removed) return c.json({ error: 'Theme not found' }, 404)
    return c.json({ success: true })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to uninstall theme'
    return c.json({ error: message }, 400)
  }
})

// Export theme config as JSON
themes.get('/:id/config/export', requirePermission('customize', 'theme'), async (c) => {
  try {
    const id = c.req.param('id') as string
    const result = await themeService.exportConfig(id)
    if (!result) return c.json({ error: 'Theme not found' }, 404)
    c.header('Content-Type', 'application/json')
    c.header('Content-Disposition', `attachment; filename="theme-config-${id}.json"`)
    return c.json(result)
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to export theme config'
    return c.json({ error: message }, 500)
  }
})

// Import theme config from JSON
themes.post('/:id/config/import', requirePermission('customize', 'theme'), async (c) => {
  try {
    const id = c.req.param('id') as string
    const body = await c.req.json()
    const config = body.config
    const mode = body.mode ?? 'merge'
    if (mode !== 'merge' && mode !== 'replace') {
      return c.json({ error: 'Mode must be merge or replace' }, 400)
    }
    if (!config || typeof config !== 'object') {
      return c.json({ error: 'Config is required' }, 400)
    }
    const result = await themeService.importConfig(id, config, { mode })
    if (!result) return c.json({ error: 'Theme not found' }, 404)
    return c.json(result)
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to import theme config'
    return c.json({ error: message }, 400)
  }
})

// Get config version history
themes.get('/:id/config/history', requirePermission('customize', 'theme'), async (c) => {
  try {
    const id = c.req.param('id') as string
    const limit = Math.min(Math.max(Number.parseInt(c.req.query('limit') || '50', 10) || 50, 1), 100)
    const offset = Math.max(Number.parseInt(c.req.query('offset') || '0', 10) || 0, 0)
    const history = await themeService.getConfigHistory(id, limit, offset)
    return c.json(history)
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to get config history'
    return c.json({ error: message }, 500)
  }
})

// Restore a previous config version
themes.post('/:id/config/restore', requirePermission('customize', 'theme'), async (c) => {
  try {
    const id = c.req.param('id') as string
    const body = await c.req.json()
    const versionId = body.versionId
    if (!versionId) return c.json({ error: 'versionId is required' }, 400)
    const userId = c.get('userId') as string | undefined
    const result = await themeService.restoreConfigVersion(id, versionId, userId ?? null)
    if (!result) return c.json({ error: 'Version not found' }, 404)
    return c.json(result)
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to restore config version'
    return c.json({ error: message }, 400)
  }
})

// Restore defaults (reset to manifest defaults)
themes.post('/:id/config/restore-defaults', requirePermission('customize', 'theme'), async (c) => {
  try {
    const id = c.req.param('id') as string
    const theme = await themeService.getById(id)
    if (!theme) return c.json({ error: 'Theme not found' }, 404)

    const manifest = theme.manifest as { settings?: any[] } | null
    const settings = Array.isArray(manifest?.settings) ? manifest.settings : []
    const declaredNames = new Set(settings.map((field) => field?.name).filter((name): name is string => typeof name === 'string'))
    const defaults: Record<string, unknown> = Object.fromEntries(
      Object.entries((theme.config ?? {}) as Record<string, unknown>).filter(([key]) => declaredNames.has(key))
    )
    for (const field of settings) {
      if (field && typeof field === 'object' && field.default !== undefined) {
        defaults[field.name] = field.default
      }
    }

    const result = await themeService.updateConfig(id, defaults, c.get('userId') as string | undefined)
    return c.json(result)
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to restore defaults'
    return c.json({ error: message }, 400)
  }
})

export default themes
