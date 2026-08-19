CREATE TABLE IF NOT EXISTS mentions (
    id BIGSERIAL PRIMARY KEY,
    external_id VARCHAR(100) UNIQUE NOT NULL,
    source VARCHAR(100) NOT NULL,
    title TEXT,
    content TEXT NOT NULL,
    raw_content TEXT,
    url TEXT,
    author VARCHAR(150),
    published_at TIMESTAMPTZ,
    engagement INT DEFAULT 0,
    content_hash VARCHAR(64),
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_mentions_published_at ON mentions (published_at DESC NULLS LAST);

CREATE INDEX IF NOT EXISTS idx_mentions_source ON mentions (LOWER(source));

CREATE INDEX IF NOT EXISTS idx_mentions_fts ON mentions USING gin (
    to_tsvector (
        'english',
        coalesce(title, '') || ' ' || content
    )
);