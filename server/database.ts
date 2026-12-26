import { createHash } from 'node:crypto';
import pg from 'pg';
import { cleanProgress, mergeProgress, type Progress } from '../src/progress.ts';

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
        if (all) await client.query('UPDATE learners SET progress = $2, updated_at = now() WHERE id = $1', [id, JSON.stringify(all)]);
        await client.query('COMMIT');
        return all;
      } catch (error) {
        await client.query('ROLLBACK').catch(() => {});
        throw error;
      } finally { client.release(); }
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
