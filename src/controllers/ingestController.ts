import { Request, Response } from 'express';
import { processBulkIngest } from '../services/ingestService';

export async function handleBulkIngest(req: Request, res: Response) {
  try {
    const payload = req.body;

    if (!Array.isArray(payload)) {
      return res.status(400).json({ error: 'Payload must be an array of mention objects' });
    }

    const result = await processBulkIngest(payload);
    return res.status(200).json({
      message: 'Ingestion process completed',
      data: result,
    });
  } catch (error) {
    console.error('Ingest error:', error);
    return res.status(500).json({ error: 'Internal server error during bulk ingest' });
  }
}
