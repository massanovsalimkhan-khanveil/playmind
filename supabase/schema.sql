create table if not exists public.daily_scores (
  challenge_date date not null,
  player_hash text not null check (player_hash ~ '^[a-f0-9]{64}$'),
  nickname varchar(18) not null check (char_length(nickname) between 2 and 18),
  score smallint not null check (score between 0 and 10),
  submitted_at timestamptz not null default now(),
  primary key (challenge_date, player_hash)
);

alter table public.daily_scores enable row level security;
revoke all on table public.daily_scores from anon, authenticated;
grant select, insert on table public.daily_scores to service_role;

create index if not exists daily_scores_by_day_and_score
  on public.daily_scores (challenge_date, score desc, submitted_at asc);
