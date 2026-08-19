import { Router } from 'express';
import { handleBulkIngest } from '../controllers/ingestController';

const router = Router();

// POST /internal/mentions/bulk
router.post('/bulk', handleBulkIngest);

export default router;
