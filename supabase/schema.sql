CREATE TABLE posts (
  id uuid primary key default gen_random_uuid(),
  topic text not null,
  caption text,
  hashtags text[],
  carousel_slides jsonb default '[]',
  reel_script text,
  post_type text check (post_type in ('carousel','reel','single','text_post','article')),
  platform text default 'instagram' check (platform in ('instagram','linkedin')),
  status text default 'draft' check (status in ('draft','approved','scheduled','posted')),
  scheduled_at timestamptz,
  posted_at timestamptz,
  instagram_post_id text,
  reach int default 0,
  saves int default 0,
  follows_gained int default 0,
  created_at timestamptz default now()
);

CREATE TABLE trends (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  source text,
  url text,
  summary text,
  relevance_score int default 5,
  raw_data jsonb,
  fetched_at timestamptz default now()
);

-- Migration: run this if the tables already exist
-- ALTER TABLE posts ADD COLUMN IF NOT EXISTS platform text default 'instagram' check (platform in ('instagram','linkedin'));
-- ALTER TABLE posts DROP CONSTRAINT IF EXISTS posts_post_type_check;
-- ALTER TABLE posts ADD CONSTRAINT posts_post_type_check CHECK (post_type in ('carousel','reel','single','text_post','article'));
