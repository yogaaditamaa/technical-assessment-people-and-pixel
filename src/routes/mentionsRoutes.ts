import { Router } from 'express';
import { handleSearchMentions } from '../controllers/mentionsController';
import { handleGetStats } from '../controllers/statsController';

const router = Router();

// GET /mentions/stats
router.get('/stats', handleGetStats);

// GET /mentions
router.get('/', handleSearchMentions);

export default router;
