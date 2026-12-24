BEGIN;

DO $$
BEGIN
    IF current_database() <> 'cidadezinha_test' THEN
        RAISE EXCEPTION 'Use an isolated cidadezinha_test database';
    END IF;
END $$;

CREATE FUNCTION pg_temp.expect_failure(statement text, expected text) RETURNS void
LANGUAGE plpgsql AS $$
BEGIN
    BEGIN
        EXECUTE statement;
    EXCEPTION WHEN OTHERS THEN
        IF SQLSTATE = expected THEN RETURN; END IF;
        RAISE;
    END;
    RAISE EXCEPTION 'Expected SQLSTATE % for %', expected, statement;
END $$;

INSERT INTO guests VALUES ('a','h1',now()), ('b','h2',now()), ('c','h3',now());
INSERT INTO rooms (id,host_id) VALUES ('r','a'), ('s','c');
INSERT INTO members (room_id,guest_id,seat,nickname)
VALUES ('r','a',1,'Ana'), ('r','b',2,'Ben'), ('s','c',1,'Cam');
SET CONSTRAINTS ALL IMMEDIATE;
SELECT pg_temp.expect_failure($q$UPDATE rooms SET host_id='c' WHERE id='r'$q$, '23503');
SELECT pg_temp.expect_failure($q$INSERT INTO members VALUES ('r','c',1,'Cam')$q$, '23505');
SELECT pg_temp.expect_failure($q$INSERT INTO members VALUES ('r','c',9,'Cam')$q$, '23514');
SELECT pg_temp.expect_failure($q$INSERT INTO members VALUES ('r','missing',3,'X')$q$, '23503');

INSERT INTO matches VALUES ('m','r','v1',1,'active','{}');
SELECT pg_temp.expect_failure($q$INSERT INTO matches VALUES ('n','r','v1',0,'lobby','{}')$q$, '23505');
UPDATE matches SET status='paused';
SELECT pg_temp.expect_failure($q$INSERT INTO matches VALUES ('n','r','v1',0,'active','{}')$q$, '23505');
UPDATE matches SET status='finished';
INSERT INTO matches VALUES ('n','r','v1',0,'abandoned','{}'), ('o','r','v1',0,'lobby','{}');

INSERT INTO receipts VALUES ('r','m','a','cmd','digest',1), ('r','m','b','cmd','other',1);
SELECT pg_temp.expect_failure($q$INSERT INTO receipts VALUES ('r','m','a','cmd','changed',2)$q$, '23505');
SELECT pg_temp.expect_failure($q$INSERT INTO receipts VALUES ('s','m','c','cmd','hash',1)$q$, '23503');
INSERT INTO events VALUES ('m',1,0,'public','test','{}');
SELECT pg_temp.expect_failure($q$INSERT INTO events VALUES ('m',1,0,'public','test','{}')$q$, '23505');

INSERT INTO messages VALUES ('r',1,'a','chat','Olá'), ('r',2,'b','chat','Hi');
SELECT pg_temp.expect_failure($q$INSERT INTO messages VALUES ('r',3,'a','chat','retry')$q$, '23505');
SELECT pg_temp.expect_failure($q$INSERT INTO messages VALUES ('r',3,'c','chat','outsider')$q$, '23503');
SELECT pg_temp.expect_failure($q$INSERT INTO messages VALUES ('r',3,'b','new',repeat('a',501))$q$, '23514');

DELETE FROM rooms WHERE id='r';
DO $$
BEGIN
    IF EXISTS (SELECT FROM members WHERE room_id='r') OR EXISTS (SELECT FROM matches)
        OR EXISTS (SELECT FROM receipts) OR EXISTS (SELECT FROM events)
        OR EXISTS (SELECT FROM messages) OR NOT EXISTS (SELECT FROM members WHERE room_id='s')
    THEN RAISE EXCEPTION 'Room cleanup was incomplete or affected another room';
    END IF;
END $$;

ROLLBACK;
