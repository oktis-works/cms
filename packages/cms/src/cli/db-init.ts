// @oktis-works/cms - Shared DB bootstrap for commands

export async function initDb(): Promise<void> {
  const { loadConfig } = await import('../server/config/index.js');
  const { createConnection } = await import('../server/db/index.js');
  const config = loadConfig();
  createConnection(config.database);
}
