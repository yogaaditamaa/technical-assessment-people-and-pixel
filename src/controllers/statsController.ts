import { Request, Response } from 'express';
import { getStats } from '../services/statsService';

export async function handleGetStats(req: Request, res: Response) {
  try {
    const groupBy = req.query.group_by as string;

    if (!groupBy || !['source', 'day'].includes(groupBy)) {
      return res.status(400).json({ 
        error: "Query parameter 'group_by' is required and must be either 'source' or 'day'" 
      });
    }

    const stats = await getStats(groupBy);
    return res.status(200).json({ group_by: groupBy, data: stats });
  } catch (error: any) {
    console.error('Stats error:', error);
    return res.status(500).json({ error: error.message || 'Failed to fetch stats' });
  }
}
