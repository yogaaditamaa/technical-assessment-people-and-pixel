import { query } from '../db';
import { normalizeMention, RawMention } from '../utils/normalizer';

export async function processBulkIngest(records: RawMention[]) {
  let insertedCount = 0;
  let duplicateCount = 0;

  const seenExternalIds = new Set<string>();

  for (let i = 0; i < records.length; i++) {
    const record = records[i];
    const clean = normalizeMention(record);
    const externalId = clean.external_id || `ext-${clean.content_hash.slice(0, 16)}`;

    if (seenExternalIds.has(externalId)) {
      console.log(`[Batch Skip] Duplicate external_id: ${externalId}`);
      duplicateCount++;
      continue;
    }
    seenExternalIds.add(externalId);

    const insertSql = `
      INSERT INTO mentions 
        (external_id, source, title, content, raw_content, url, author, published_at, engagement, content_hash)
      VALUES 
        ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      ON CONFLICT (external_id) DO NOTHING
      RETURNING id;
    `;

    const params = [
      externalId,
      clean.source,
      clean.title,
      clean.cleaned_content,
      clean.content,
      clean.url,
      clean.author,
      clean.published_at,
      clean.engagement,
      clean.content_hash,
    ];

    const result = await query(insertSql, params);

    if (result.rowCount && result.rowCount > 0) {
      console.log(`[DB Insert] ID: ${result.rows[0].id} | external_id: ${externalId}`);
      insertedCount++;
    } else {
      console.log(`[DB Skip] Duplicate external_id: ${externalId}`);
      duplicateCount++;
    }
  }

  console.log(`Ingest Summary: Total=${records.length}, Inserted=${insertedCount}, Duplicates=${duplicateCount}`);

  return {
    totalReceived: records.length,
    inserted: insertedCount,
    duplicatesSkipped: duplicateCount,
    total_received: records.length,
    duplicates_skipped: duplicateCount,
  };
}
