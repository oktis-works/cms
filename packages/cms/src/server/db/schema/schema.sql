-- OkCMS v2 - Database Schema
-- Generated from SDD specification

-- ============================================================
-- Tenants
-- ============================================================
CREATE TABLE IF NOT EXISTS tenants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  slug VARCHAR(255) NOT NULL UNIQUE,
  domain VARCHAR(255),
  subdomain VARCHAR(255),
  status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'SUSPENDED', 'DELETED')),
  settings JSONB,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_tenants_slug ON tenants(slug);
CREATE INDEX IF NOT EXISTS idx_tenants_domain ON tenants(domain) WHERE domain IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_tenants_subdomain ON tenants(subdomain) WHERE subdomain IS NOT NULL;

-- ============================================================
-- Users
-- ============================================================
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) NOT NULL UNIQUE,
  name VARCHAR(255) NOT NULL,
  password_hash VARCHAR(511) NOT NULL,
  avatar VARCHAR(511),
  status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'INACTIVE', 'LOCKED')),
  locale VARCHAR(10),
  tenant_id UUID REFERENCES tenants(id),
  last_login_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Idempotente para bancos criados antes do i18n do admin (V005).
ALTER TABLE users ADD COLUMN IF NOT EXISTS locale VARCHAR(10);

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_status ON users(status);

-- ============================================================
-- Roles
-- ============================================================
CREATE TABLE IF NOT EXISTS roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  slug VARCHAR(255) NOT NULL,
  is_system BOOLEAN NOT NULL DEFAULT false,
  permissions JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_roles_tenant ON roles(tenant_id) WHERE tenant_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_roles_slug ON roles(slug);

-- ============================================================
-- Tenant Users (many-to-many with role)
-- ============================================================
CREATE TABLE IF NOT EXISTS tenant_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role_id UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'INACTIVE')),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  UNIQUE(tenant_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_tenant_users_tenant ON tenant_users(tenant_id);
CREATE INDEX IF NOT EXISTS idx_tenant_users_user ON tenant_users(user_id);

-- ============================================================
-- Permissions
-- ============================================================
CREATE TABLE IF NOT EXISTS permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  slug VARCHAR(255) NOT NULL UNIQUE,
  description TEXT,
  scope VARCHAR(255) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_permissions_slug ON permissions(slug);

-- ============================================================
-- Content
-- ============================================================
CREATE TABLE IF NOT EXISTS content (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  type VARCHAR(100) NOT NULL,
  title VARCHAR(500) NOT NULL,
  slug VARCHAR(500) NOT NULL,
  body JSONB,
  excerpt TEXT,
  status VARCHAR(20) NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'PUBLISHED', 'ARCHIVED', 'TRASHED')),
  author_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  featured_image_id UUID,
  seo_title VARCHAR(500),
  seo_description TEXT,
  metadata JSONB,
  published_at TIMESTAMP WITH TIME ZONE,
  version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_content_tenant ON content(tenant_id);
CREATE INDEX IF NOT EXISTS idx_content_type ON content(type);
CREATE INDEX IF NOT EXISTS idx_content_status ON content(status);
CREATE INDEX IF NOT EXISTS idx_content_slug ON content(tenant_id, type, slug);
CREATE INDEX IF NOT EXISTS idx_content_author ON content(author_id);
CREATE INDEX IF NOT EXISTS idx_content_published ON content(published_at) WHERE published_at IS NOT NULL;
ALTER TABLE content ADD COLUMN IF NOT EXISTS published_at_gmt TIMESTAMP WITH TIME ZONE;
CREATE INDEX IF NOT EXISTS idx_content_published_gmt ON content(published_at_gmt) WHERE published_at_gmt IS NOT NULL;
ALTER TABLE content ADD COLUMN IF NOT EXISTS data JSONB NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE content ADD COLUMN IF NOT EXISTS layout VARCHAR(255);
ALTER TABLE content ADD COLUMN IF NOT EXISTS parent_id UUID REFERENCES content(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_content_parent ON content(parent_id);
CREATE INDEX IF NOT EXISTS idx_content_tenant_type_parent ON content(tenant_id, type, parent_id);

-- ============================================================
-- URL Redirects
-- ============================================================
CREATE TABLE IF NOT EXISTS url_redirects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  source_path VARCHAR(2048) NOT NULL,
  target_path VARCHAR(2048) NOT NULL,
  redirect_type SMALLINT NOT NULL DEFAULT 301,
  is_prefix BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by UUID REFERENCES users(id) ON DELETE SET NULL,
  reason TEXT
);

CREATE INDEX IF NOT EXISTS idx_url_redirects_tenant_source ON url_redirects(tenant_id, source_path);
CREATE INDEX IF NOT EXISTS idx_url_redirects_tenant_prefix ON url_redirects(tenant_id) WHERE is_prefix = true;

-- ============================================================
-- Content Versions
-- ============================================================
CREATE TABLE IF NOT EXISTS content_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  content_id UUID NOT NULL REFERENCES content(id) ON DELETE CASCADE,
  version INTEGER NOT NULL,
  title VARCHAR(500) NOT NULL,
  body JSONB,
  excerpt TEXT,
  featured_image_id UUID,
  seo_title VARCHAR(500),
  seo_description TEXT,
  metadata JSONB,
  author_id UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

ALTER TABLE content_versions ADD COLUMN IF NOT EXISTS slug VARCHAR(500);
ALTER TABLE content_versions ADD COLUMN IF NOT EXISTS excerpt TEXT;
ALTER TABLE content_versions ADD COLUMN IF NOT EXISTS featured_image_id UUID;
ALTER TABLE content_versions ADD COLUMN IF NOT EXISTS seo_title VARCHAR(500);
ALTER TABLE content_versions ADD COLUMN IF NOT EXISTS seo_description TEXT;

CREATE INDEX IF NOT EXISTS idx_content_versions_content ON content_versions(content_id);
CREATE INDEX IF NOT EXISTS idx_content_versions_version ON content_versions(content_id, version DESC);

-- ============================================================
-- Media
-- ============================================================
CREATE TABLE IF NOT EXISTS media (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  filename VARCHAR(500) NOT NULL,
  title VARCHAR(500),
  mime_type VARCHAR(255) NOT NULL,
  size INTEGER NOT NULL,
  path VARCHAR(1000) NOT NULL,
  url VARCHAR(1000) NOT NULL,
  alt VARCHAR(500),
  caption TEXT,
  description TEXT,
  metadata JSONB,
  uploaded_by UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Idempotent upgrade path for databases created before attachment titles and
-- descriptions were added (CREATE TABLE IF NOT EXISTS does not alter them).
ALTER TABLE media ADD COLUMN IF NOT EXISTS title VARCHAR(500);
ALTER TABLE media ADD COLUMN IF NOT EXISTS description TEXT;
UPDATE media SET title = filename WHERE title IS NULL;

CREATE INDEX IF NOT EXISTS idx_media_tenant ON media(tenant_id);
CREATE INDEX IF NOT EXISTS idx_media_mime ON media(mime_type);
CREATE INDEX IF NOT EXISTS idx_media_uploaded_by ON media(uploaded_by);

-- ============================================================
-- Categories
-- ============================================================
CREATE TABLE IF NOT EXISTS categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  slug VARCHAR(255) NOT NULL,
  description TEXT,
  parent_id UUID REFERENCES categories(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_categories_tenant ON categories(tenant_id);
CREATE INDEX IF NOT EXISTS idx_categories_parent ON categories(parent_id) WHERE parent_id IS NOT NULL;

-- ============================================================
-- Tags
-- ============================================================
CREATE TABLE IF NOT EXISTS tags (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  slug VARCHAR(255) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_tags_tenant ON tags(tenant_id);

-- ============================================================
-- Content Tags (many-to-many)
-- ============================================================
CREATE TABLE IF NOT EXISTS content_tags (
  content_id UUID NOT NULL REFERENCES content(id) ON DELETE CASCADE,
  tag_id UUID NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
  PRIMARY KEY (content_id, tag_id)
);

CREATE INDEX IF NOT EXISTS idx_content_tags_content ON content_tags(content_id);
CREATE INDEX IF NOT EXISTS idx_content_tags_tag ON content_tags(tag_id);

-- ============================================================
-- Content Categories (many-to-many)
-- ============================================================
CREATE TABLE IF NOT EXISTS content_categories (
  content_id UUID NOT NULL REFERENCES content(id) ON DELETE CASCADE,
  category_id UUID NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  PRIMARY KEY (content_id, category_id)
);

CREATE INDEX IF NOT EXISTS idx_content_categories_content ON content_categories(content_id);
CREATE INDEX IF NOT EXISTS idx_content_categories_category ON content_categories(category_id);

-- ============================================================
-- Menus
-- ============================================================
CREATE TABLE IF NOT EXISTS menus (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  slug VARCHAR(255) NOT NULL,
  items JSONB NOT NULL DEFAULT '[]'::jsonb,
  settings JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_menus_tenant ON menus(tenant_id);

-- ============================================================
-- Settings
-- ============================================================
CREATE TABLE IF NOT EXISTS settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
  "key" VARCHAR(255) NOT NULL,
  value JSONB NOT NULL,
  "group" VARCHAR(255) NOT NULL,
  type VARCHAR(100) NOT NULL,
  visibility VARCHAR(20) NOT NULL DEFAULT 'internal',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  UNIQUE("key", tenant_id)
);

CREATE INDEX IF NOT EXISTS idx_settings_tenant ON settings(tenant_id) WHERE tenant_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_settings_group ON settings("group");

-- ============================================================
-- Plugins
-- ============================================================
CREATE TABLE IF NOT EXISTS plugins (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  version VARCHAR(50) NOT NULL,
  status VARCHAR(50) NOT NULL DEFAULT 'DISCOVERED' CHECK (status IN (
    'DISCOVERED', 'VALIDATED', 'INSTALLED', 'MIGRATED', 'ACTIVATED', 'RUNNING',
    'DEACTIVATED', 'UNINSTALLED', 'INSTALL_FAILED', 'MIGRATION_FAILED',
    'ACTIVATION_FAILED', 'INCOMPATIBLE', 'QUARANTINED',
    'MISSING', 'LOAD_FAILED'
  )),
  manifest JSONB NOT NULL,
  permissions JSONB NOT NULL DEFAULT '[]'::jsonb,
  config JSONB,
  installed_at TIMESTAMP WITH TIME ZONE,
  activated_at TIMESTAMP WITH TIME ZONE,
  error TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_plugins_tenant ON plugins(tenant_id) WHERE tenant_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_plugins_name ON plugins(name);
CREATE INDEX IF NOT EXISTS idx_plugins_status ON plugins(status);

-- ============================================================
-- Plugin <-> Tenant (ativação por tenant)
-- ============================================================
CREATE TABLE IF NOT EXISTS plugin_tenants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plugin_id UUID NOT NULL REFERENCES plugins(id) ON DELETE CASCADE,
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  status VARCHAR(20) NOT NULL DEFAULT 'ENABLED' CHECK (status IN ('ENABLED', 'DISABLED')),
  error TEXT,
  enabled_at TIMESTAMP WITH TIME ZONE,
  disabled_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  UNIQUE (plugin_id, tenant_id)
);

CREATE INDEX IF NOT EXISTS idx_plugin_tenants_tenant ON plugin_tenants(tenant_id, status);
CREATE INDEX IF NOT EXISTS idx_plugin_tenants_plugin ON plugin_tenants(plugin_id);

-- ============================================================
-- Plugin Dependencies
-- ============================================================
CREATE TABLE IF NOT EXISTS plugin_dependencies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plugin_id UUID NOT NULL REFERENCES plugins(id) ON DELETE CASCADE,
  dependency_id UUID NOT NULL REFERENCES plugins(id) ON DELETE CASCADE,
  version_range VARCHAR(100) NOT NULL,
  optional BOOLEAN NOT NULL DEFAULT false
);

CREATE INDEX IF NOT EXISTS idx_plugin_dependencies_plugin ON plugin_dependencies(plugin_id);

-- ============================================================
-- Themes
-- ============================================================
-- Themes are tenant-owned. There are no global theme rows.
CREATE TABLE IF NOT EXISTS themes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  version VARCHAR(50) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'INSTALLED' CHECK (status IN ('ACTIVE', 'INACTIVE', 'INSTALLED')),
  manifest JSONB NOT NULL,
  config JSONB,
  installed_at TIMESTAMP WITH TIME ZONE,
  activated_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_themes_tenant ON themes(tenant_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_themes_name_unique ON themes(tenant_id, name);
CREATE INDEX IF NOT EXISTS idx_themes_status ON themes(status);
CREATE UNIQUE INDEX IF NOT EXISTS idx_themes_single_active ON themes(tenant_id) WHERE status = 'ACTIVE';

CREATE TABLE IF NOT EXISTS theme_config_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  theme_id UUID NOT NULL REFERENCES themes(id) ON DELETE CASCADE,
  config JSONB NOT NULL,
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  change_summary TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_theme_config_versions_theme ON theme_config_versions(theme_id);
CREATE INDEX IF NOT EXISTS idx_theme_config_versions_created ON theme_config_versions(created_at DESC);

-- ============================================================
-- Builds
-- ============================================================
CREATE TABLE IF NOT EXISTS builds (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  status VARCHAR(20) NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'RUNNING', 'COMPLETED', 'FAILED')),
  core_version VARCHAR(50) NOT NULL,
  plugins JSONB NOT NULL DEFAULT '{}'::jsonb,
  theme JSONB NOT NULL DEFAULT '{}'::jsonb,
  docker_image VARCHAR(500),
  checksum VARCHAR(255),
  build_log TEXT,
  started_at TIMESTAMP WITH TIME ZONE,
  completed_at TIMESTAMP WITH TIME ZONE,
  error TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_builds_tenant ON builds(tenant_id);
CREATE INDEX IF NOT EXISTS idx_builds_status ON builds(status);

-- ============================================================
-- Deployments
-- ============================================================
CREATE TABLE IF NOT EXISTS deployments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  build_id UUID NOT NULL REFERENCES builds(id) ON DELETE CASCADE,
  status VARCHAR(30) NOT NULL DEFAULT 'PENDING' CHECK (status IN (
    'PENDING', 'QUEUED', 'BUILDING', 'TESTING', 'PACKAGING', 'PUSHING',
    'DEPLOYING', 'HEALTH_CHECK', 'ACTIVE', 'FAILED', 'CANCELLED', 'ROLLED_BACK'
  )),
  core_version VARCHAR(50) NOT NULL,
  theme_version VARCHAR(50),
  plugin_versions JSONB NOT NULL DEFAULT '{}'::jsonb,
  docker_image VARCHAR(500),
  checksum VARCHAR(255) NOT NULL,
  rollback_to_id UUID REFERENCES deployments(id) ON DELETE SET NULL,
  health_check_status VARCHAR(20) CHECK (health_check_status IN ('PASSING', 'FAILING', 'PENDING')),
  started_at TIMESTAMP WITH TIME ZONE,
  completed_at TIMESTAMP WITH TIME ZONE,
  error TEXT,
  created_by UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_deployments_tenant ON deployments(tenant_id);
CREATE INDEX IF NOT EXISTS idx_deployments_status ON deployments(status);
CREATE INDEX IF NOT EXISTS idx_deployments_build ON deployments(build_id);

-- ============================================================
-- Events
-- ============================================================
CREATE TABLE IF NOT EXISTS events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  type VARCHAR(255) NOT NULL,
  aggregate_type VARCHAR(255) NOT NULL,
  aggregate_id UUID NOT NULL,
  payload JSONB NOT NULL,
  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
  processed BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- RULE-event-idempotency: eventos que esgotam retries vão para DLQ durável
CREATE TABLE IF NOT EXISTS dead_letter_events (
  id UUID PRIMARY KEY,
  type VARCHAR(255) NOT NULL,
  aggregate_type VARCHAR(255) NOT NULL,
  aggregate_id UUID NOT NULL,
  payload JSONB NOT NULL,
  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
  error TEXT,
  attempts INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_dle_type ON dead_letter_events(type);
CREATE INDEX IF NOT EXISTS idx_dle_created ON dead_letter_events(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_events_type ON events(type);
CREATE INDEX IF NOT EXISTS idx_events_tenant ON events(tenant_id) WHERE tenant_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_events_aggregate ON events(aggregate_type, aggregate_id);
CREATE INDEX IF NOT EXISTS idx_events_processed ON events(processed);
CREATE INDEX IF NOT EXISTS idx_events_created ON events(created_at DESC);

-- ============================================================
-- Audit Logs
-- ============================================================
CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  action VARCHAR(255) NOT NULL,
  resource_type VARCHAR(255) NOT NULL,
  resource_id UUID,
  changes JSONB,
  ip_address VARCHAR(45),
  user_agent TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_tenant ON audit_logs(tenant_id) WHERE tenant_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_audit_logs_user ON audit_logs(user_id) WHERE user_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_audit_logs_resource ON audit_logs(resource_type, resource_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON audit_logs(created_at DESC);

-- ============================================================
-- Migrations
-- ============================================================
CREATE TABLE IF NOT EXISTS migrations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  owner VARCHAR(255) NOT NULL,
  owner_type VARCHAR(20) NOT NULL CHECK (owner_type IN ('CORE', 'PLUGIN')),
  version VARCHAR(50) NOT NULL,
  name VARCHAR(255) NOT NULL,
  applied_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  checksum VARCHAR(255) NOT NULL,
  UNIQUE(tenant_id, owner, version)
);

-- Migration metadata is additive so old installations can adopt the current
-- ledger without losing their applied history.
ALTER TABLE migrations ADD COLUMN IF NOT EXISTS domain VARCHAR(30) NOT NULL DEFAULT 'tenant_data';
ALTER TABLE migrations ADD COLUMN IF NOT EXISTS provider VARCHAR(20) NOT NULL DEFAULT 'postgres';
ALTER TABLE migrations ADD COLUMN IF NOT EXISTS reversible BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE migrations ADD COLUMN IF NOT EXISTS forward_only BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE migrations ADD COLUMN IF NOT EXISTS destructive BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE migrations ADD COLUMN IF NOT EXISTS requires_backup BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE migrations ADD COLUMN IF NOT EXISTS dependencies JSONB NOT NULL DEFAULT '[]'::jsonb;

CREATE INDEX IF NOT EXISTS idx_migrations_tenant ON migrations(tenant_id);

-- Domain ledgers. The legacy `migrations` table remains readable during the
-- one-time adoption window; new executions are recorded in exactly one domain
-- ledger according to migration metadata.
CREATE TABLE IF NOT EXISTS core_schema_migrations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner VARCHAR(255) NOT NULL,
  owner_type VARCHAR(20) NOT NULL CHECK (owner_type IN ('CORE', 'PLUGIN')),
  version VARCHAR(50) NOT NULL,
  name VARCHAR(255) NOT NULL,
  applied_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  checksum VARCHAR(255) NOT NULL,
  domain VARCHAR(30) NOT NULL DEFAULT 'core_schema',
  provider VARCHAR(20) NOT NULL DEFAULT 'postgres',
  reversible BOOLEAN NOT NULL DEFAULT FALSE,
  forward_only BOOLEAN NOT NULL DEFAULT TRUE,
  destructive BOOLEAN NOT NULL DEFAULT FALSE,
  requires_backup BOOLEAN NOT NULL DEFAULT FALSE,
  dependencies JSONB NOT NULL DEFAULT '[]'::jsonb,
  UNIQUE(owner, version)
);

CREATE TABLE IF NOT EXISTS tenant_data_migrations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  owner VARCHAR(255) NOT NULL,
  owner_type VARCHAR(20) NOT NULL CHECK (owner_type IN ('CORE', 'PLUGIN')),
  version VARCHAR(50) NOT NULL,
  name VARCHAR(255) NOT NULL,
  applied_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  checksum VARCHAR(255) NOT NULL,
  domain VARCHAR(30) NOT NULL DEFAULT 'tenant_data',
  provider VARCHAR(20) NOT NULL DEFAULT 'postgres',
  reversible BOOLEAN NOT NULL DEFAULT FALSE,
  forward_only BOOLEAN NOT NULL DEFAULT TRUE,
  destructive BOOLEAN NOT NULL DEFAULT FALSE,
  requires_backup BOOLEAN NOT NULL DEFAULT FALSE,
  dependencies JSONB NOT NULL DEFAULT '[]'::jsonb,
  UNIQUE(tenant_id, owner, version)
);

CREATE TABLE IF NOT EXISTS plugin_schema_migrations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  owner VARCHAR(255) NOT NULL,
  owner_type VARCHAR(20) NOT NULL CHECK (owner_type IN ('CORE', 'PLUGIN')),
  version VARCHAR(50) NOT NULL,
  name VARCHAR(255) NOT NULL,
  applied_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  checksum VARCHAR(255) NOT NULL,
  domain VARCHAR(30) NOT NULL DEFAULT 'plugin_schema',
  provider VARCHAR(20) NOT NULL DEFAULT 'postgres',
  reversible BOOLEAN NOT NULL DEFAULT FALSE,
  forward_only BOOLEAN NOT NULL DEFAULT TRUE,
  destructive BOOLEAN NOT NULL DEFAULT FALSE,
  requires_backup BOOLEAN NOT NULL DEFAULT FALSE,
  dependencies JSONB NOT NULL DEFAULT '[]'::jsonb,
  UNIQUE(tenant_id, owner, version)
);

-- Records which schema snapshot has bootstrapped this database. This is an
-- audit anchor for fresh installs and one-time adoption of legacy databases.
CREATE TABLE IF NOT EXISTS schema_bootstrap (
  id SMALLINT PRIMARY KEY CHECK (id = 1),
  schema_version VARCHAR(50) NOT NULL,
  schema_checksum VARCHAR(64) NOT NULL,
  applied_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- ============================================================
-- Components
-- ============================================================
CREATE TABLE IF NOT EXISTS components (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  source VARCHAR(20) NOT NULL CHECK (source IN ('CORE', 'THEME', 'PLUGIN')),
  source_id UUID,
  version VARCHAR(50) NOT NULL,
  schema JSONB NOT NULL,
  priority INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_components_name ON components(name);
CREATE INDEX IF NOT EXISTS idx_components_source ON components(source);

-- ============================================================
-- Content Types
-- ============================================================
CREATE TABLE IF NOT EXISTS content_types (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  slug VARCHAR(255) NOT NULL UNIQUE,
  source VARCHAR(20) NOT NULL CHECK (source IN ('CORE', 'PLUGIN', 'ADMIN')),
  source_id UUID,
  schema JSONB NOT NULL,
  plural_label VARCHAR(255) NOT NULL,
  singular_label VARCHAR(255) NOT NULL,
  default_fields JSONB NOT NULL DEFAULT '["title","slug","content","excerpt","featured_image","seo_title","seo_description","status","author"]'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_content_types_slug ON content_types(slug);

-- Add new columns to existing content_types table (idempotent)
ALTER TABLE content_types ADD COLUMN IF NOT EXISTS default_fields JSONB NOT NULL DEFAULT '["title","slug","content","excerpt","featured_image","seo_title","seo_description","status","author"]'::jsonb;
ALTER TABLE content_types ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

-- ============================================================
-- Webhooks
-- ============================================================
CREATE TABLE IF NOT EXISTS webhooks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  url VARCHAR(1000) NOT NULL,
  events JSONB NOT NULL DEFAULT '[]'::jsonb,
  secret VARCHAR(255) NOT NULL,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Autenticação configurável para webhooks. Os campos antigos continuam sendo
-- mantidos para que instalações existentes migrem sem perder seus segredos.
ALTER TABLE webhooks ADD COLUMN IF NOT EXISTS auth_type VARCHAR(30) NOT NULL DEFAULT 'hmac_sha256';
ALTER TABLE webhooks ADD COLUMN IF NOT EXISTS auth_config JSONB NOT NULL DEFAULT '{}'::jsonb;

-- ============================================================
-- Webhook hardening (Item 19 — rotação de segredos + dead-letter)
-- ============================================================
CREATE TABLE IF NOT EXISTS webhook_secrets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  webhook_id UUID NOT NULL REFERENCES webhooks(id) ON DELETE CASCADE,
  secret VARCHAR(255) NOT NULL,
  version INT NOT NULL DEFAULT 1,
  is_active BOOLEAN NOT NULL DEFAULT true,
  rotated_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(webhook_id, version)
);

CREATE INDEX IF NOT EXISTS idx_webhook_secrets_webhook ON webhook_secrets(webhook_id, is_active);

CREATE TABLE IF NOT EXISTS webhook_dead_letters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  webhook_id UUID NOT NULL REFERENCES webhooks(id) ON DELETE CASCADE,
  event VARCHAR(191) NOT NULL,
  payload JSONB NOT NULL,
  error TEXT,
  attempts INT NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_webhook_dead_letters_webhook ON webhook_dead_letters(webhook_id, created_at);
UPDATE webhooks
SET auth_config = jsonb_build_object('secret', secret)
WHERE auth_type = 'hmac_sha256' AND auth_config = '{}'::jsonb AND secret <> '';

CREATE INDEX IF NOT EXISTS idx_webhooks_tenant ON webhooks(tenant_id);

-- ============================================================
-- Sessions
-- ============================================================
CREATE TABLE IF NOT EXISTS sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  token VARCHAR(255) NOT NULL,
  ip_address VARCHAR(45),
  user_agent TEXT,
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

ALTER TABLE sessions ADD COLUMN IF NOT EXISTS refresh_token_hash VARCHAR(128);
ALTER TABLE sessions ADD COLUMN IF NOT EXISTS refresh_family_id UUID;
ALTER TABLE sessions ADD COLUMN IF NOT EXISTS revoked_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE sessions ADD COLUMN IF NOT EXISTS replaced_by_session_id UUID;

CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_tenant ON sessions(tenant_id);
CREATE INDEX IF NOT EXISTS idx_sessions_token ON sessions(token);
CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions(expires_at);
CREATE INDEX IF NOT EXISTS idx_sessions_refresh_hash ON sessions(refresh_token_hash);
CREATE INDEX IF NOT EXISTS idx_sessions_refresh_family ON sessions(refresh_family_id);

-- ============================================================
-- API Keys (login via API para clientes API-first)
-- A key NUNCA autoriza requests: troca por access JWT + refresh token em
-- POST /api/v1/auth/api-key-login. Guardamos só o hash sha256.
-- ============================================================
CREATE TABLE IF NOT EXISTS api_keys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  key_prefix VARCHAR(32) NOT NULL,
  key_hash VARCHAR(128) NOT NULL,
  one_time BOOLEAN NOT NULL DEFAULT false,
  expires_at TIMESTAMP WITH TIME ZONE,
  last_used_at TIMESTAMP WITH TIME ZONE,
  use_count INTEGER NOT NULL DEFAULT 0,
  revoked_at TIMESTAMP WITH TIME ZONE,
  created_by UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_api_keys_prefix ON api_keys(tenant_id, key_prefix);
CREATE INDEX IF NOT EXISTS idx_api_keys_tenant ON api_keys(tenant_id);
CREATE INDEX IF NOT EXISTS idx_api_keys_user ON api_keys(user_id);

-- ============================================================
-- Custom Taxonomies (SDD ENTI-025)
-- ============================================================
CREATE TABLE IF NOT EXISTS taxonomies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  slug VARCHAR(255) NOT NULL,
  hierarchical BOOLEAN NOT NULL DEFAULT false,
  attach_to JSONB NOT NULL DEFAULT '[]'::jsonb,
  labels JSONB NOT NULL DEFAULT '{}'::jsonb,
  meta JSONB NOT NULL DEFAULT '{}'::jsonb,
  source VARCHAR(20) NOT NULL DEFAULT 'ADMIN' CHECK (source IN ('CORE', 'PLUGIN', 'ADMIN')),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  UNIQUE(tenant_id, slug)
);

CREATE INDEX IF NOT EXISTS idx_taxonomies_tenant ON taxonomies(tenant_id);
CREATE INDEX IF NOT EXISTS idx_taxonomies_slug ON taxonomies(slug);
ALTER TABLE taxonomies ENABLE ROW LEVEL SECURITY;
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE policyname = 'tenant_isolation_taxonomies' AND tablename = 'taxonomies'
  ) THEN
    CREATE POLICY tenant_isolation_taxonomies ON taxonomies USING (tenant_id = current_setting('app.current_tenant_id', true)::uuid OR tenant_id IS NULL);
  END IF;
END $$;

-- ============================================================
-- Field Groups (SDD ENTI-026)
-- ============================================================
CREATE TABLE IF NOT EXISTS field_groups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
  title VARCHAR(255) NOT NULL,
  key VARCHAR(255) NOT NULL,
  location_rules JSONB NOT NULL DEFAULT '[]'::jsonb,
  position VARCHAR(20) NOT NULL DEFAULT 'normal' CHECK (position IN ('normal', 'side', 'after_title')),
  display_style VARCHAR(20) NOT NULL DEFAULT 'standard' CHECK (display_style IN ('standard', 'seamless', 'grouped')),
  active BOOLEAN NOT NULL DEFAULT true,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_field_groups_tenant ON field_groups(tenant_id);
CREATE INDEX IF NOT EXISTS idx_field_groups_active ON field_groups(active);
CREATE UNIQUE INDEX IF NOT EXISTS field_groups_global_key_unique
  ON field_groups (key) WHERE tenant_id IS NULL;
CREATE UNIQUE INDEX IF NOT EXISTS field_groups_tenant_key_unique
  ON field_groups (tenant_id, key) WHERE tenant_id IS NOT NULL;
ALTER TABLE field_groups ENABLE ROW LEVEL SECURITY;
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE policyname = 'tenant_isolation_field_groups' AND tablename = 'field_groups'
  ) THEN
    CREATE POLICY tenant_isolation_field_groups ON field_groups USING (tenant_id = current_setting('app.current_tenant_id', true)::uuid OR tenant_id IS NULL);
  END IF;
END $$;

-- ============================================================
-- Field Definitions (SDD ENTI-027)
-- ============================================================
CREATE TABLE IF NOT EXISTS field_definitions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id UUID NOT NULL REFERENCES field_groups(id) ON DELETE CASCADE,
  parent_field_id UUID REFERENCES field_definitions(id) ON DELETE CASCADE,
  layout_id UUID,
  type VARCHAR(100) NOT NULL,
  name VARCHAR(255) NOT NULL,
  key VARCHAR(255) NOT NULL UNIQUE,
  label VARCHAR(500) NOT NULL,
  instructions TEXT,
  required BOOLEAN NOT NULL DEFAULT false,
  config JSONB NOT NULL DEFAULT '{}'::jsonb,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_core_field BOOLEAN NOT NULL DEFAULT false,
  is_locked BOOLEAN NOT NULL DEFAULT false,
  core_field_key VARCHAR(100),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Add new columns to existing field_definitions table (idempotent)
ALTER TABLE field_definitions ADD COLUMN IF NOT EXISTS is_core_field BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE field_definitions ADD COLUMN IF NOT EXISTS is_locked BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE field_definitions ADD COLUMN IF NOT EXISTS core_field_key VARCHAR(100);

CREATE INDEX IF NOT EXISTS idx_field_definitions_group ON field_definitions(group_id);
CREATE INDEX IF NOT EXISTS idx_field_definitions_parent ON field_definitions(parent_field_id) WHERE parent_field_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_field_definitions_core ON field_definitions(is_core_field) WHERE is_core_field = true;
CREATE INDEX IF NOT EXISTS idx_field_definitions_locked ON field_definitions(is_locked) WHERE is_locked = true;
CREATE INDEX IF NOT EXISTS idx_field_definitions_core_key ON field_definitions(core_field_key) WHERE core_field_key IS NOT NULL;
ALTER TABLE field_definitions ENABLE ROW LEVEL SECURITY;
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE policyname = 'tenant_isolation_field_definitions' AND tablename = 'field_definitions'
  ) THEN
    CREATE POLICY tenant_isolation_field_definitions ON field_definitions USING (EXISTS (
    SELECT 1 FROM field_groups fg
    WHERE fg.id = field_definitions.group_id
      AND (fg.tenant_id = current_setting('app.current_tenant_id', true)::uuid OR fg.tenant_id IS NULL)
  ));
  END IF;
END $$;

-- ============================================================
-- Field Values (valores isolados por entidade)
-- ============================================================
CREATE TABLE IF NOT EXISTS field_values (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  field_definition_id UUID NOT NULL REFERENCES field_definitions(id) ON DELETE CASCADE,
  entity_type VARCHAR(50) NOT NULL CHECK (entity_type IN ('content', 'taxonomy_term')),
  entity_id UUID NOT NULL,
  value JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(field_definition_id, entity_type, entity_id)
);

CREATE INDEX IF NOT EXISTS idx_field_values_entity ON field_values(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_field_values_field ON field_values(field_definition_id);
CREATE INDEX IF NOT EXISTS idx_field_values_updated ON field_values(updated_at DESC);

-- Custom field types registered by plugins (migrations V013 + V017).
-- The canonical snapshot must carry it: core migrations at or below the
-- baseline version are skipped, so a table missing here never gets created.
CREATE TABLE IF NOT EXISTS field_type_extensions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plugin_name VARCHAR(255) NOT NULL,
  type VARCHAR(100) NOT NULL UNIQUE,
  label VARCHAR(255) NOT NULL,
  category VARCHAR(50) NOT NULL,
  icon VARCHAR(100) NOT NULL,
  supports_conditions BOOLEAN DEFAULT true,
  is_layout BOOLEAN DEFAULT false,
  admin_component_path VARCHAR(500),
  admin_renderer_path VARCHAR(500),
  config_schema JSONB,
  lazy BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT field_type_extensions_category_check
    CHECK (category IN ('basico', 'conteudo', 'escolha', 'relacional', 'estrutura'))
);

CREATE INDEX IF NOT EXISTS idx_field_type_extensions_plugin ON field_type_extensions(plugin_name);

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

DROP TRIGGER IF EXISTS update_field_type_extensions_updated_at ON field_type_extensions;
CREATE TRIGGER update_field_type_extensions_updated_at
  BEFORE UPDATE ON field_type_extensions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TABLE IF NOT EXISTS content_value_migration_conflicts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  content_id UUID NOT NULL REFERENCES content(id) ON DELETE CASCADE,
  field_name VARCHAR(255) NOT NULL,
  sources JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(content_id, field_name)
);

CREATE INDEX IF NOT EXISTS idx_content_value_migration_conflicts_content
  ON content_value_migration_conflicts(content_id);

CREATE OR REPLACE FUNCTION update_field_values_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_field_values_updated ON field_values;
CREATE TRIGGER trg_field_values_updated
  BEFORE UPDATE ON field_values
  FOR EACH ROW EXECUTE FUNCTION update_field_values_timestamp();

-- ============================================================
-- Flexible Layouts (SDD ENTI-028)
-- ============================================================
CREATE TABLE IF NOT EXISTS flexible_layouts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  field_id UUID NOT NULL REFERENCES field_definitions(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  label VARCHAR(500) NOT NULL,
  display VARCHAR(20) NOT NULL DEFAULT 'block' CHECK (display IN ('block', 'table', 'row')),
  min INTEGER,
  max INTEGER,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  UNIQUE(field_id, name)
);

CREATE INDEX IF NOT EXISTS idx_flexible_layouts_field ON flexible_layouts(field_id);

-- ============================================================
-- Taxonomy Terms & Content Terms (DECI-022 binding por referência)
-- ============================================================
CREATE TABLE IF NOT EXISTS taxonomy_terms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  taxonomy_id UUID NOT NULL REFERENCES taxonomies(id) ON DELETE CASCADE,
  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  slug VARCHAR(255) NOT NULL,
  description TEXT,
  parent_id UUID REFERENCES taxonomy_terms(id) ON DELETE SET NULL,
  meta JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  UNIQUE(taxonomy_id, slug)
);

CREATE INDEX IF NOT EXISTS idx_taxonomy_terms_taxonomy ON taxonomy_terms(taxonomy_id);
CREATE INDEX IF NOT EXISTS idx_taxonomy_terms_parent ON taxonomy_terms(parent_id) WHERE parent_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS content_taxonomy_terms (
  content_id UUID NOT NULL REFERENCES content(id) ON DELETE CASCADE,
  term_id UUID NOT NULL REFERENCES taxonomy_terms(id) ON DELETE CASCADE,
  PRIMARY KEY (content_id, term_id)
);

CREATE INDEX IF NOT EXISTS idx_content_terms_content ON content_taxonomy_terms(content_id);
CREATE INDEX IF NOT EXISTS idx_content_terms_term ON content_taxonomy_terms(term_id);

-- ============================================================
-- Comments (Item 11 — paridade WordPress: comentários moderados, thread)
-- ============================================================
CREATE TABLE IF NOT EXISTS comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
  content_id UUID NOT NULL REFERENCES content(id) ON DELETE CASCADE,
  parent_id UUID REFERENCES comments(id) ON DELETE CASCADE,
  author_name VARCHAR(255) NOT NULL,
  author_email VARCHAR(255),
  author_url VARCHAR(500),
  author_id UUID REFERENCES users(id) ON DELETE SET NULL,
  body TEXT NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
  ip_address VARCHAR(64),
  user_agent VARCHAR(500),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_comments_content_status ON comments(content_id, status);
CREATE INDEX IF NOT EXISTS idx_comments_tenant_status ON comments(tenant_id, status);
CREATE INDEX IF NOT EXISTS idx_comments_parent ON comments(parent_id);

CREATE TABLE IF NOT EXISTS comment_meta (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  comment_id UUID NOT NULL REFERENCES comments(id) ON DELETE CASCADE,
  key VARCHAR(191) NOT NULL,
  value JSONB,
  UNIQUE(comment_id, key)
);

ALTER TABLE comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE comments FORCE ROW LEVEL SECURITY;
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE policyname = 'tenant_isolation_comments' AND tablename = 'comments'
  ) THEN
    CREATE POLICY tenant_isolation_comments ON comments
      USING (tenant_id = current_setting('app.current_tenant_id', true)::uuid OR tenant_id IS NULL);
  END IF;
END $$;

ALTER TABLE comment_meta ENABLE ROW LEVEL SECURITY;
ALTER TABLE comment_meta FORCE ROW LEVEL SECURITY;
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE policyname = 'tenant_isolation_comment_meta' AND tablename = 'comment_meta'
  ) THEN
    CREATE POLICY tenant_isolation_comment_meta ON comment_meta
      USING (EXISTS (
        SELECT 1 FROM comments c
        WHERE c.id = comment_meta.comment_id
          AND (c.tenant_id = current_setting('app.current_tenant_id', true)::uuid OR c.tenant_id IS NULL)
      ));
  END IF;
END $$;

-- ============================================================
-- Mails (Item 12 — paridade WordPress: outbox durável para api.mail.send)
-- ============================================================
CREATE TABLE IF NOT EXISTS mails (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
  plugin_name VARCHAR(255) NOT NULL,
  to_email VARCHAR(320) NOT NULL,
  subject VARCHAR(998) NOT NULL,
  html TEXT,
  text TEXT,
  template VARCHAR(191),
  params JSONB,
  status VARCHAR(20) NOT NULL DEFAULT 'QUEUED',
  attempts INT NOT NULL DEFAULT 0,
  error TEXT,
  sent_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_mails_tenant_status ON mails(tenant_id, status);

ALTER TABLE mails ENABLE ROW LEVEL SECURITY;
ALTER TABLE mails FORCE ROW LEVEL SECURITY;
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE policyname = 'tenant_isolation_mails' AND tablename = 'mails'
  ) THEN
    CREATE POLICY tenant_isolation_mails ON mails
      USING (tenant_id = current_setting('app.current_tenant_id', true)::uuid OR tenant_id IS NULL);
  END IF;
END $$;

ALTER TABLE taxonomy_terms ENABLE ROW LEVEL SECURITY;
ALTER TABLE taxonomy_terms FORCE ROW LEVEL SECURITY;
ALTER TABLE content_taxonomy_terms ENABLE ROW LEVEL SECURITY;
ALTER TABLE content_taxonomy_terms FORCE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE policyname = 'tenant_isolation_taxonomy_terms' AND tablename = 'taxonomy_terms'
  ) THEN
    CREATE POLICY tenant_isolation_taxonomy_terms ON taxonomy_terms
      USING (tenant_id = current_setting('app.current_tenant_id', true)::uuid OR tenant_id IS NULL);
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE policyname = 'tenant_isolation_content_taxonomy_terms' AND tablename = 'content_taxonomy_terms'
  ) THEN
    CREATE POLICY tenant_isolation_content_taxonomy_terms ON content_taxonomy_terms
      USING (EXISTS (
        SELECT 1 FROM content c
        WHERE c.id = content_taxonomy_terms.content_id
          AND c.tenant_id = current_setting('app.current_tenant_id', true)::uuid
      ));
  END IF;
END $$;

-- ============================================================
-- Row Level Security Policies
-- ============================================================

-- Enable RLS on all tenant-scoped tables
ALTER TABLE content ENABLE ROW LEVEL SECURITY;
ALTER TABLE content FORCE ROW LEVEL SECURITY;
ALTER TABLE media ENABLE ROW LEVEL SECURITY;
ALTER TABLE media FORCE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE menus ENABLE ROW LEVEL SECURITY;
ALTER TABLE menus FORCE ROW LEVEL SECURITY;
ALTER TABLE settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE settings FORCE ROW LEVEL SECURITY;
ALTER TABLE plugins ENABLE ROW LEVEL SECURITY;
ALTER TABLE plugins FORCE ROW LEVEL SECURITY;
ALTER TABLE themes ENABLE ROW LEVEL SECURITY;
ALTER TABLE themes FORCE ROW LEVEL SECURITY;
ALTER TABLE plugin_tenants ENABLE ROW LEVEL SECURITY;
ALTER TABLE plugin_tenants FORCE ROW LEVEL SECURITY;
ALTER TABLE builds ENABLE ROW LEVEL SECURITY;
ALTER TABLE deployments ENABLE ROW LEVEL SECURITY;
ALTER TABLE events ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE webhooks ENABLE ROW LEVEL SECURITY;

-- RLS Policies using app.current_tenant_id session variable
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE policyname = 'tenant_isolation_content' AND tablename = 'content'
  ) THEN
    CREATE POLICY tenant_isolation_content ON content USING (tenant_id = current_setting('app.current_tenant_id', true)::uuid);
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE policyname = 'tenant_isolation_media' AND tablename = 'media'
  ) THEN
    CREATE POLICY tenant_isolation_media ON media USING (tenant_id = current_setting('app.current_tenant_id', true)::uuid);
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE policyname = 'tenant_isolation_categories' AND tablename = 'categories'
  ) THEN
    CREATE POLICY tenant_isolation_categories ON categories USING (tenant_id = current_setting('app.current_tenant_id', true)::uuid);
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE policyname = 'tenant_isolation_tags' AND tablename = 'tags'
  ) THEN
    CREATE POLICY tenant_isolation_tags ON tags USING (tenant_id = current_setting('app.current_tenant_id', true)::uuid);
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE policyname = 'tenant_isolation_menus' AND tablename = 'menus'
  ) THEN
    CREATE POLICY tenant_isolation_menus ON menus USING (tenant_id = current_setting('app.current_tenant_id', true)::uuid);
  END IF;
END $$;

DROP POLICY IF EXISTS tenant_isolation_settings ON settings;
CREATE POLICY tenant_isolation_settings ON settings
  USING (tenant_id = current_setting('app.current_tenant_id', true)::uuid OR tenant_id IS NULL)
  WITH CHECK (tenant_id = current_setting('app.current_tenant_id', true)::uuid OR tenant_id IS NULL);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE policyname = 'tenant_isolation_plugins' AND tablename = 'plugins'
  ) THEN
    CREATE POLICY tenant_isolation_plugins ON plugins USING (tenant_id = current_setting('app.current_tenant_id', true)::uuid OR tenant_id IS NULL);
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE policyname = 'tenant_isolation_plugin_tenants' AND tablename = 'plugin_tenants'
  ) THEN
    CREATE POLICY tenant_isolation_plugin_tenants ON plugin_tenants
      USING (tenant_id = current_setting('app.current_tenant_id', true)::uuid);
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE policyname = 'tenant_isolation_themes' AND tablename = 'themes'
  ) THEN
    CREATE POLICY tenant_isolation_themes ON themes
      USING (tenant_id = current_setting('app.current_tenant_id', true)::uuid)
      WITH CHECK (tenant_id = current_setting('app.current_tenant_id', true)::uuid);
  END IF;
END $$;

ALTER TABLE theme_config_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE theme_config_versions FORCE ROW LEVEL SECURITY;
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE policyname = 'tenant_isolation_theme_config_versions' AND tablename = 'theme_config_versions'
  ) THEN
    CREATE POLICY tenant_isolation_theme_config_versions ON theme_config_versions
      USING (
        theme_id IN (
          SELECT id FROM themes
          WHERE tenant_id = current_setting('app.current_tenant_id', true)::uuid
        )
      )
      WITH CHECK (
        theme_id IN (
          SELECT id FROM themes
          WHERE tenant_id = current_setting('app.current_tenant_id', true)::uuid
        )
      );
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE policyname = 'tenant_isolation_builds' AND tablename = 'builds'
  ) THEN
    CREATE POLICY tenant_isolation_builds ON builds USING (tenant_id = current_setting('app.current_tenant_id', true)::uuid);
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE policyname = 'tenant_isolation_deployments' AND tablename = 'deployments'
  ) THEN
    CREATE POLICY tenant_isolation_deployments ON deployments USING (tenant_id = current_setting('app.current_tenant_id', true)::uuid);
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE policyname = 'tenant_isolation_events' AND tablename = 'events'
  ) THEN
    CREATE POLICY tenant_isolation_events ON events USING (tenant_id = current_setting('app.current_tenant_id', true)::uuid);
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE policyname = 'tenant_isolation_audit_logs' AND tablename = 'audit_logs'
  ) THEN
    CREATE POLICY tenant_isolation_audit_logs ON audit_logs USING (tenant_id = current_setting('app.current_tenant_id', true)::uuid);
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE policyname = 'tenant_isolation_sessions' AND tablename = 'sessions'
  ) THEN
    CREATE POLICY tenant_isolation_sessions ON sessions USING (tenant_id = current_setting('app.current_tenant_id', true)::uuid);
  END IF;
END $$;

-- Refresh token lookup happens before the access-token tenant context exists.
-- The application sets this transaction-local hash only during auth operations,
-- so RLS still permits exactly one opaque token lookup without exposing the
-- sessions table to requests from another tenant.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE policyname = 'session_refresh_token_access' AND tablename = 'sessions'
  ) THEN
    CREATE POLICY session_refresh_token_access ON sessions
      USING (
        refresh_token_hash = NULLIF(current_setting('app.current_refresh_token_hash', true), '')
      )
      WITH CHECK (
        tenant_id = current_setting('app.current_tenant_id', true)::uuid
      );
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE policyname = 'tenant_isolation_webhooks' AND tablename = 'webhooks'
  ) THEN
    CREATE POLICY tenant_isolation_webhooks ON webhooks USING (tenant_id = current_setting('app.current_tenant_id', true)::uuid);
  END IF;
END $$;

-- Lookup da API key acontece ANTES do contexto de tenant do access token
-- existir (é o próprio login). O app seta este hash transacional somente na
-- operação de auth, então o RLS ainda permite exatamente UM lookup por
-- prefixo sem expor a tabela a requisições de outro tenant.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE policyname = 'api_key_prefix_lookup' AND tablename = 'api_keys'
  ) THEN
    CREATE POLICY api_key_prefix_lookup ON api_keys
      USING (
        key_prefix = NULLIF(current_setting('app.current_api_key_prefix', true), '')
      )
      WITH CHECK (
        tenant_id = current_setting('app.current_tenant_id', true)::uuid
      );
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE policyname = 'tenant_isolation_api_keys' AND tablename = 'api_keys'
  ) THEN
    CREATE POLICY tenant_isolation_api_keys ON api_keys USING (tenant_id = current_setting('app.current_tenant_id', true)::uuid);
  END IF;
END $$;

-- ============================================================
-- Delta de dados (idempotente, best-effort): valor neutro para a
-- posição do field group em bancos já existentes. Falhas viram
-- WARNING e nunca bloqueiam o bootstrap.
-- ============================================================
DO $$
BEGIN
  ALTER TABLE field_groups DROP CONSTRAINT IF EXISTS field_groups_position_check;
  UPDATE field_groups
     SET position = 'after_title'
   WHERE position NOT IN ('normal', 'side', 'after_title');
  ALTER TABLE field_groups
    ADD CONSTRAINT field_groups_position_check
    CHECK (position IN ('normal', 'side', 'after_title'));
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'okcms: delta de position do field_groups nao aplicado: %', SQLERRM;
END $$;

-- ============================================================
-- Delta de dados (idempotente, best-effort): normaliza a chave de
-- layout dos registros existentes para `fc_layout` (chaves legadas
-- terminadas em `_fc_layout`), em content.body, content.data,
-- content_versions.body e field_values.value. Varre tenant a
-- tenant porque content tem FORCE ROW LEVEL SECURITY.
-- ============================================================
DO $$
DECLARE
  cur_tenant record;
BEGIN
  CREATE OR REPLACE FUNCTION okcms_normalize_layout_key(p jsonb) RETURNS jsonb
  LANGUAGE plpgsql IMMUTABLE AS $fn$
  BEGIN
    IF p IS NULL THEN
      RETURN NULL;
    ELSIF jsonb_typeof(p) = 'object' THEN
      RETURN (
        SELECT COALESCE(jsonb_object_agg(
          CASE WHEN key ~ '_fc_layout$' THEN 'fc_layout' ELSE key END,
          okcms_normalize_layout_key(value)
        ), '{}'::jsonb)
        FROM jsonb_each(p)
      );
    ELSIF jsonb_typeof(p) = 'array' THEN
      RETURN (
        SELECT COALESCE(jsonb_agg(okcms_normalize_layout_key(value)), '[]'::jsonb)
        FROM jsonb_array_elements(p)
      );
    END IF;
    RETURN p;
  END;
  $fn$;

  UPDATE field_values
     SET value = okcms_normalize_layout_key(value)
   WHERE strpos(value::text, '_fc_layout') > 0;

  UPDATE content_versions
     SET body = okcms_normalize_layout_key(body)
   WHERE strpos(body::text, '_fc_layout') > 0;

  FOR cur_tenant IN SELECT id FROM tenants LOOP
    PERFORM set_config('app.current_tenant_id', cur_tenant.id::text, true);
    UPDATE content
       SET body = okcms_normalize_layout_key(body),
           data = okcms_normalize_layout_key(data)
     WHERE tenant_id = cur_tenant.id
       AND (strpos(body::text, '_fc_layout') > 0
            OR strpos(data::text, '_fc_layout') > 0);
  END LOOP;

  DROP FUNCTION okcms_normalize_layout_key(jsonb);
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'okcms: normalizacao da chave de layout nao aplicada: %', SQLERRM;
END $$;

-- ============================================================
-- Delta de dados (idempotente, best-effort): field_values não pode
-- ficar órfã. 1) remove values cujo campo definição não existe mais;
-- 2) remove values de termos apagados (taxonomy_terms é delete duro e
--    entity_id é polimórfico, sem FK); 3) garante a FK ON DELETE CASCADE
--    do campo (tabelas criadas por versões antigas do schema podem não
--    tê-la — sem ela, apagar grupos/campos deixa values para trás).
-- content é soft-delete (TRASHED), então nunca há órfãs do lado de
-- content. Falhas viram WARNING e não bloqueiam o bootstrap.
-- ============================================================
DO $$
BEGIN
  DELETE FROM field_values fv
   WHERE NOT EXISTS (SELECT 1 FROM field_definitions fd WHERE fd.id = fv.field_definition_id);

  DELETE FROM field_values fv
   WHERE fv.entity_type = 'taxonomy_term'
     AND NOT EXISTS (SELECT 1 FROM taxonomy_terms t WHERE t.id = fv.entity_id);
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'okcms: limpeza de field_values orfaos nao aplicada: %', SQLERRM;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
     WHERE conrelid = 'field_values'::regclass
       AND contype = 'f'
       AND conkey = ARRAY[(
         SELECT attnum FROM pg_attribute
          WHERE attrelid = 'field_values'::regclass AND attname = 'field_definition_id'
       )]::smallint[]
  ) THEN
    ALTER TABLE field_values
      ADD CONSTRAINT field_values_field_definition_id_fkey
      FOREIGN KEY (field_definition_id) REFERENCES field_definitions(id) ON DELETE CASCADE;
  END IF;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'okcms: FK de cascade de field_values nao aplicada: %', SQLERRM;
END $$;
