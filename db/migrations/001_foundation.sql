BEGIN;

CREATE TABLE guests (
    id text PRIMARY KEY,
    secret_hash text NOT NULL UNIQUE,
    expires_at timestamptz NOT NULL
);

CREATE TABLE rooms (
    id text PRIMARY KEY,
    host_id text NOT NULL,
    invite_hash text UNIQUE,
    status text NOT NULL DEFAULT 'lobby',
    last_activity timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX rooms_inactivity ON rooms (last_activity);

CREATE TABLE members (
    room_id text REFERENCES rooms ON DELETE CASCADE,
    guest_id text REFERENCES guests,
    seat smallint NOT NULL CHECK (seat BETWEEN 1 AND 8),
    nickname text NOT NULL,
    ready boolean NOT NULL DEFAULT false,
    joined_at timestamptz NOT NULL DEFAULT clock_timestamp(),
    PRIMARY KEY (room_id, guest_id),
    UNIQUE (room_id, seat)
);

-- Create a room and its first member in one transaction.
ALTER TABLE rooms ADD CONSTRAINT host_is_member
    FOREIGN KEY (id, host_id) REFERENCES members (room_id, guest_id)
    DEFERRABLE INITIALLY DEFERRED;

CREATE TABLE matches (
    id text PRIMARY KEY,
    room_id text NOT NULL REFERENCES rooms ON DELETE CASCADE,
    rules_version text NOT NULL,
    revision bigint NOT NULL DEFAULT 0 CHECK (revision >= 0),
    status text NOT NULL CHECK (status IN ('lobby', 'active', 'paused', 'finished', 'abandoned')),
    private_state jsonb NOT NULL,
    UNIQUE (room_id, id)
);

CREATE UNIQUE INDEX one_unfinished_match ON matches (room_id)
    WHERE status NOT IN ('finished', 'abandoned');

CREATE TABLE receipts (
    room_id text NOT NULL,
    match_id text NOT NULL,
    guest_id text NOT NULL,
    command_id text NOT NULL,
    request_digest text NOT NULL,
    accepted_revision bigint NOT NULL CHECK (accepted_revision >= 0),
    PRIMARY KEY (match_id, guest_id, command_id),
    FOREIGN KEY (room_id, match_id) REFERENCES matches (room_id, id) ON DELETE CASCADE,
    FOREIGN KEY (room_id, guest_id) REFERENCES members ON DELETE CASCADE
);

CREATE TABLE events (
    match_id text REFERENCES matches ON DELETE CASCADE,
    revision bigint CHECK (revision >= 0),
    ordinal integer CHECK (ordinal >= 0),
    audience text NOT NULL,
    kind text NOT NULL,
    params jsonb NOT NULL,
    PRIMARY KEY (match_id, revision, ordinal)
);

CREATE TABLE messages (
    room_id text NOT NULL,
    sequence bigint NOT NULL CHECK (sequence >= 0),
    guest_id text NOT NULL,
    client_message_id text NOT NULL,
    body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 500),
    created_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (room_id, sequence),
    UNIQUE (room_id, guest_id, client_message_id),
    FOREIGN KEY (room_id, guest_id) REFERENCES members ON DELETE CASCADE
);

COMMIT;
