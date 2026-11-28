CREATE TABLE games (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  white_user_id uuid NOT NULL REFERENCES users(id),
  black_user_id uuid REFERENCES users(id),
  status text NOT NULL CHECK (status IN ('waiting', 'active', 'finished')) DEFAULT 'waiting',
  result text CHECK (result IN ('1-0', '0-1', '1/2-1/2')),
  termination text,
  initial_ms integer NOT NULL CHECK (initial_ms BETWEEN 60000 AND 86400000),
  increment_ms integer NOT NULL CHECK (increment_ms BETWEEN 0 AND 60000),
  white_ms integer NOT NULL,
  black_ms integer NOT NULL,
  running_color text CHECK (running_color IN ('white', 'black')),
  clock_updated_at timestamptz,
  fen text NOT NULL,
  pgn text NOT NULL DEFAULT '',
  last_move jsonb,
  version integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  finished_at timestamptz,
  CHECK ((status = 'active' AND running_color IS NOT NULL AND clock_updated_at IS NOT NULL)
      OR (status <> 'active' AND running_color IS NULL))
);

CREATE INDEX games_white_user_status_idx ON games(white_user_id, status, updated_at DESC);
CREATE INDEX games_black_user_status_idx ON games(black_user_id, status, updated_at DESC);

CREATE TABLE game_moves (
  game_id uuid NOT NULL REFERENCES games(id) ON DELETE CASCADE,
  version integer NOT NULL,
  command_id uuid NOT NULL UNIQUE,
  actor_user_id uuid NOT NULL REFERENCES users(id),
  from_square char(2) NOT NULL,
  to_square char(2) NOT NULL,
  promotion char(1),
  san text NOT NULL,
  fen_after text NOT NULL,
  pgn_after text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (game_id, version)
);
