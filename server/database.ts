import { createHash } from 'node:crypto';
import pg from 'pg';
import { cleanProgress, mergeProgress, type Progress } from '../src/progress.ts';
import { score, type Place } from '../src/score.ts';

// Codes work like passwords, so only a fingerprint of each one is stored.
const fingerprint = (code: string) => createHash('sha256').update(code).digest('hex');

export type Database = ReturnType<typeof openDatabase>;
/** Progress and the daily request count, in Postgres. Works with Neon's free plan. */
export function openDatabase(url: string) {
  const pool = new pg.Pool({ connectionString: url, max: 3, connectionTimeoutMillis: 8000, idleTimeoutMillis: 5000, query_timeout: 10_000 });
  // An idle connection may be closed by the database. The next request opens a new one.
  pool.on('error', error => console.warn('Database connection closed:', error.message));
  let ready: Promise<unknown> | undefined;
  /** Makes the tables the first time. The lock stops two servers doing it together. */
  function tables() {
    return ready ??= pool.query(`SELECT pg_advisory_xact_lock(5195);
      CREATE TABLE IF NOT EXISTS learners (
        id text PRIMARY KEY,
        progress jsonb NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now()
      );
      ALTER TABLE learners ADD COLUMN IF NOT EXISTS name text;
      ALTER TABLE learners ADD COLUMN IF NOT EXISTS score integer NOT NULL DEFAULT 0;
      CREATE INDEX IF NOT EXISTS learners_board ON learners (score DESC, updated_at) WHERE name IS NOT NULL;
      CREATE TABLE IF NOT EXISTS sarvam_requests (day date PRIMARY KEY, requests integer NOT NULL);`).catch(error => { ready = undefined; throw error; });
  }
  return {
    /** Adds this progress to what is saved and returns both together. Undefined when joining an unknown code. */
    async sync(code: string, latest: Progress, join: boolean): Promise<Progress | undefined> {
      await tables();
      const id = fingerprint(code), client = await pool.connect();
      try {
        await client.query('BEGIN');
        if (!join) await client.query('INSERT INTO learners (id, progress) VALUES ($1, $2) ON CONFLICT DO NOTHING', [id, JSON.stringify(latest)]);
        const { rows } = await client.query('SELECT progress FROM learners WHERE id = $1 FOR UPDATE', [id]);
        const all = rows[0] && mergeProgress(cleanProgress(rows[0].progress), latest);
        if (all) await client.query('UPDATE learners SET progress = $2, score = $3, updated_at = now() WHERE id = $1', [id, JSON.stringify(all), score(all).total]);
        await client.query('COMMIT');
        return all;
      } catch (error) {
        await client.query('ROLLBACK').catch(() => {});
        throw error;
      } finally { client.release(); }
    },
    /** Joins the leaderboard, changes the name, or leaves when there is no name. False for an unknown code. */
    async rename(code: string, name: string | null) {
      await tables();
      return (await pool.query('UPDATE learners SET name = $2 WHERE id = $1', [fingerprint(code), name])).rowCount === 1;
    },
    /** The best twenty, and this learner's own place even when it is lower. */
    async board(code?: string): Promise<Place[]> {
      await tables();
      const { rows } = await pool.query(`WITH places AS (
          SELECT id, name, score, rank() OVER (ORDER BY score DESC)::int AS rank, row_number() OVER (ORDER BY score DESC, updated_at) AS at
          FROM learners WHERE name IS NOT NULL AND score > 0)
        SELECT name, score, rank, id = $1 AS me FROM places WHERE at <= 20 OR id = $1 ORDER BY at`, [code ? fingerprint(code) : '']);
      return rows;
    },
    /** Counts one Sarvam request for every server together. False when the day's limit is used up. */
    async reserve(limit: number) {
      await tables();
      const { rowCount } = await pool.query(`INSERT INTO sarvam_requests (day, requests) VALUES ((now() AT TIME ZONE 'UTC')::date, 1)
        ON CONFLICT (day) DO UPDATE SET requests = sarvam_requests.requests + 1 WHERE sarvam_requests.requests < $1`, [limit]);
      return rowCount === 1;
    },
    close: () => pool.end(),
  };
}
