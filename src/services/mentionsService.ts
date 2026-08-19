import { query } from '../db';

export interface SearchQueryParams {
  q?: string;
  source?: string;
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
}

export async function searchMentions(params: SearchQueryParams) {
  const page = Math.max(1, params.page || 1);
  const limit = Math.min(500, Math.max(1, params.limit || 50));
  const offset = (page - 1) * limit;

  const conditions: string[] = [];
  const sqlParams: any[] = [];
  let paramIdx = 1;

  if (params.q) {
    conditions.push(`(title ILIKE $${paramIdx} OR content ILIKE $${paramIdx})`);
    sqlParams.push(`%${params.q}%`);
    paramIdx++;
  }

  if (params.source) {
    conditions.push(`LOWER(source) = LOWER($${paramIdx})`);
    sqlParams.push(params.source.trim());
    paramIdx++;
  }

  if (params.from) {
    conditions.push(`published_at >= $${paramIdx}`);
    sqlParams.push(params.from);
    paramIdx++;
  }

  if (params.to) {
    conditions.push(`published_at <= $${paramIdx}`);
    sqlParams.push(params.to);
    paramIdx++;
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  // Get total count
  const countSql = `SELECT COUNT(*)::int AS total FROM mentions ${whereClause};`;
  const countResult = await query(countSql, sqlParams);
  const totalItems = countResult.rows[0]?.total || 0;

  // Fetch paginated data
  const dataSql = `
    SELECT id, external_id, title, content, source, url, author, published_at, engagement, created_at
    FROM mentions
    ${whereClause}
    ORDER BY published_at DESC NULLS LAST, id DESC
    LIMIT $${paramIdx} OFFSET $${paramIdx + 1};
  `;
  sqlParams.push(limit, offset);

  const dataResult = await query(dataSql, sqlParams);

  return {
    data: dataResult.rows,
    pagination: {
      total: totalItems,
      page: page,
      limit: limit,
      totalPages: Math.ceil(totalItems / limit) || 1,
    },
  };
}
