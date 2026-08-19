import { Request, Response } from 'express';
import { searchMentions } from '../services/mentionsService';

export async function handleSearchMentions(req: Request, res: Response) {
  try {
    const { q, source, from, to, page, limit } = req.query;

    const result = await searchMentions({
      q: q as string,
      source: source as string,
      from: from as string,
      to: to as string,
      page: page ? parseInt(page as string, 10) : 1,
      limit: limit ? parseInt(limit as string, 10) : 10,
    });

    return res.status(200).json(result);
  } catch (error) {
    console.error('Search mentions error:', error);
    return res.status(500).json({ error: 'Failed to search mentions' });
  }
}
