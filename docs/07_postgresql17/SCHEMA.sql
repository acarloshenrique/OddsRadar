CREATE SCHEMA IF NOT EXISTS txline;

CREATE TABLE IF NOT EXISTS txline.api_capture (
    id              bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    environment     text NOT NULL CHECK (environment IN ('mainnet','devnet')),
    method          text NOT NULL,
    endpoint        text NOT NULL,
    request_params  jsonb NOT NULL DEFAULT '{}'::jsonb,
    status_code     integer NOT NULL,
    response_headers jsonb NOT NULL DEFAULT '{}'::jsonb,
    payload         jsonb,
    payload_hash    text,
    captured_at     timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS ix_api_capture_endpoint_time
    ON txline.api_capture (endpoint, captured_at DESC);

CREATE INDEX IF NOT EXISTS ix_api_capture_payload_gin
    ON txline.api_capture USING gin (payload);

CREATE TABLE IF NOT EXISTS txline.stream_event (
    id              bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    environment     text NOT NULL CHECK (environment IN ('mainnet','devnet')),
    stream_name     text NOT NULL CHECK (stream_name IN ('odds','scores')),
    event_id        text,
    event_type      text,
    payload         jsonb NOT NULL,
    fixture_id      bigint,
    sequence_no     bigint,
    received_at     timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS ix_stream_event_fixture_time
    ON txline.stream_event (fixture_id, received_at);

CREATE INDEX IF NOT EXISTS ix_stream_event_payload_gin
    ON txline.stream_event USING gin (payload);

CREATE TABLE IF NOT EXISTS txline.fixture (
    fixture_id      bigint PRIMARY KEY,
    competition_id bigint,
    start_time      timestamptz,
    status          text,
    raw_payload     jsonb NOT NULL,
    first_seen_at   timestamptz NOT NULL DEFAULT now(),
    last_seen_at    timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS txline.odds_observation (
    id              bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    fixture_id      bigint NOT NULL,
    message_id      text,
    observed_at     timestamptz,
    market_type     text,
    raw_payload     jsonb NOT NULL,
    captured_at     timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS ix_odds_fixture_observed
    ON txline.odds_observation (fixture_id, observed_at DESC);

CREATE TABLE IF NOT EXISTS txline.score_observation (
    id              bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    fixture_id      bigint NOT NULL,
    sequence_no     bigint,
    observed_at     timestamptz,
    status_id       text,
    raw_payload     jsonb NOT NULL,
    captured_at     timestamptz NOT NULL DEFAULT now(),
    UNIQUE (fixture_id, sequence_no)
);
