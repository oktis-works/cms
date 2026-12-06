// @oktis-works/api - Catálogo de hooks (REQU-035-002)

import { Hono, type Context } from 'hono';
import { getHookCatalog } from '../../../modules/index.js';
import { authMiddleware, requirePermission } from '../../middleware/auth.js';

const router = new Hono();

router.use('*', authMiddleware);

const catalog = async (c: Context) => c.json(getHookCatalog());

// `/hooks` is the discovery alias kept for the docs site; `/api/v1/hooks/catalog`
// is the contract documented by the plugin guide and by the scaffold comment.
router.get('/', requirePermission('read', 'system'), catalog);
router.get('/catalog', requirePermission('read', 'system'), catalog);

export default router;
