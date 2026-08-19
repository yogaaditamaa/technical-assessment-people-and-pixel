import { query } from '../db';

export async function getStats(groupBy: string) {
  if (groupBy === 'source') {
    const sql = `
      SELECT 
        source AS key, 
        source, 
        COUNT(*)::int AS count 
      FROM mentions 
      GROUP BY source 
      ORDER BY count DESC;
    `;
    const result = await query(sql);
    return result.rows;
  }

  if (groupBy === 'day') {
    const sql = `
      SELECT 
        TO_CHAR(published_at, 'YYYY-MM-DD') AS key, 
        TO_CHAR(published_at, 'YYYY-MM-DD') AS date, 
        COUNT(*)::int AS count 
      FROM mentions 
      WHERE published_at IS NOT NULL
      GROUP BY TO_CHAR(published_at, 'YYYY-MM-DD')
      ORDER BY key DESC;
    `;
    const result = await query(sql);
    return result.rows;
  }

  throw new Error("Invalid 'group_by' parameter. Use 'source' or 'day'.");
}
