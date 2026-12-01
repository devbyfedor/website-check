import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import worker, { DAILY_CRON, HOURLY_CRON } from '../src/app.ts';
import { purgeExpired, RETENTION_MS } from '../src/db/store.ts';
import { D1_TEST_TIMEOUT_MS, localD1, type LocalD1 } from './d1.ts';

// Tests against the local D1 measure no time; the timeout only stops one whose local D1 never answers (test/d1.ts).
vi.setConfig({ testTimeout: D1_TEST_TIMEOUT_MS, hookTimeout: D1_TEST_TIMEOUT_MS });

/**
 * Session C4: the retention of the brief of stage C. Reports (scans with their findings and hosts, and the sites without
 * a scan left) and leads are kept for 30 days; the daily cron deletes what is older, newer rows stay.
 */

const DAY = 24 * 60 * 60 * 1000;
const NOW = Date.UTC(2026, 11, 27, 2, 30, 0);

let d1: LocalD1;

beforeAll(async () => {
  d1 = await localD1();
}, 60_000);

afterAll(async () => {
  await d1?.dispose();
});

beforeEach(async () => {
  await d1.clear();
});

async function site(id: number, host: string): Promise<void> {
  await d1.db.prepare('INSERT INTO sites (id, url, host, created_at) VALUES (?1, ?2, ?3, ?4)').bind(id, `https://${host}/`, host, NOW - 40 * DAY).run();
}

/** A finished scan with one finding and one host, created `age` ms before NOW. */
async function scan(id: string, siteId: number, age: number): Promise<void> {
  const at = NOW - age;
  await d1.db
    .prepare("INSERT INTO scans (id, site_id, created_at, status, state, finished_at, mode, report_version, report) VALUES (?1, ?2, ?3, 'done', 'complete', ?3, 'full', 1, '{}')")
    .bind(id, siteId, at)
    .run();
  await d1.db.prepare("INSERT INTO findings (scan_id, position, finding_id, area, kind, risk, text_id) VALUES (?1, 0, 'a11y:label', 'accessibility', 'finding', 'medium', 'a11y-label')").bind(id).run();
  await d1.db.prepare("INSERT INTO network_requests (scan_id, position, host, party, request_count, first_start_ms) VALUES (?1, 0, 'cdn.beispiel.de', 'third', 1, 0)").bind(id).run();
}

/** A lead, created `age` ms before NOW; since C5 its number counts up, so the tests name a lead by its `name`. */
async function lead(name: string, age: number, scanId: string | null): Promise<void> {
  await d1.db.prepare("INSERT INTO leads (created_at, scan_id, name, email, website, message) VALUES (?1, ?2, ?3, 'anfrage@beispiel.example', '', 'Hallo')").bind(NOW - age, scanId, name).run();
}

async function ids(table: string, column = 'id'): Promise<string[]> {
  const result = await d1.db.prepare(`SELECT ${column} AS v FROM ${table} ORDER BY ${column}`).all<{ v: string }>();
  return result.results.map((r) => String(r.v));
}

/** Two sites: one with only an old scan, one with an old and a new scan; leads old and new, one of them of an old scan. */
async function fill(): Promise<void> {
  await site(1, 'alt-beispiel.de');
  await site(2, 'beide-beispiel.de');
  await scan('alt', 1, 31 * DAY);
  await scan('grenze', 2, RETENTION_MS);
  await scan('knapp', 2, RETENTION_MS + 1);
  await scan('neu', 2, 29 * DAY);
  await lead('lead-alt', 31 * DAY, 'alt');
  await lead('lead-neu-zu-alt', 2 * DAY, 'knapp');
  await lead('lead-neu', 1 * DAY, 'neu');
}

describe('reports and leads older than 30 days are deleted, newer ones stay', () => {
  it('purgeExpired: the old scans with their findings and hosts, the site without a scan left, the old lead', async () => {
    await fill();
    expect(RETENTION_MS).toBe(30 * DAY);
    expect(await purgeExpired(d1.db, NOW)).toEqual({ scans: 2, sites: 1, leads: 1 });
    // Exactly 30 days old stays (created_at < now − 30 days is deleted); 30 days and 1 ms is deleted.
    expect(await ids('scans')).toEqual(['grenze', 'neu']);
    expect(await ids('findings', 'scan_id')).toEqual(['grenze', 'neu']);
    expect(await ids('network_requests', 'scan_id')).toEqual(['grenze', 'neu']);
    expect(await ids('sites')).toEqual(['2']);
    expect(await ids('leads', 'name')).toEqual(['lead-neu', 'lead-neu-zu-alt']);
    // A newer lead of a deleted scan stays, without its scan.
    const kept = await d1.db.prepare('SELECT name AS id, scan_id FROM leads ORDER BY name').all<{ id: string; scan_id: string | null }>();
    expect(kept.results).toEqual([
      { id: 'lead-neu', scan_id: 'neu' },
      { id: 'lead-neu-zu-alt', scan_id: null },
    ]);
    // A second run deletes nothing more.
    expect(await purgeExpired(d1.db, NOW)).toEqual({ scans: 0, sites: 0, leads: 0 });
  });

  it('the daily cron deletes them; the hourly cron does not', async () => {
    await fill();
    const env = { DB: d1.db };
    await worker.scheduled({ scheduledTime: NOW, cron: HOURLY_CRON, noRetry() {} } as ScheduledController, env);
    expect(await ids('scans')).toEqual(['alt', 'grenze', 'knapp', 'neu']);
    expect(await ids('leads', 'name')).toEqual(['lead-alt', 'lead-neu', 'lead-neu-zu-alt']);
    await worker.scheduled({ scheduledTime: NOW, cron: DAILY_CRON, noRetry() {} } as ScheduledController, env);
    expect(await ids('scans')).toEqual(['grenze', 'neu']);
    expect(await ids('leads', 'name')).toEqual(['lead-neu', 'lead-neu-zu-alt']);
    expect(await ids('sites')).toEqual(['2']);
  });

  it('a day later the scan of exactly 30 days goes too, and the next ones stay', async () => {
    await fill();
    await worker.scheduled({ scheduledTime: NOW + DAY, cron: DAILY_CRON, noRetry() {} } as ScheduledController, { DB: d1.db });
    expect(await ids('scans')).toEqual(['neu']);
    expect(await ids('leads', 'name')).toEqual(['lead-neu', 'lead-neu-zu-alt']);
  });
});

describe('the tasks of a cron do not cancel each other (review of stage A, finding 41)', () => {
  it('a failing cleanup of the rate limit still lets the stuck scans end, and the run fails with its error', async () => {
    await site(1, 'haengt-beispiel.de');
    await d1.db.prepare("INSERT INTO scans (id, site_id, created_at, status) VALUES ('haengt', 1, ?1, 'queued')").bind(NOW - 31 * 60 * 1000).run();
    // A D1 that refuses every statement on the rate-limit tables.
    const db = new Proxy(d1.db, {
      get(target, key) {
        if (key === 'prepare') {
          return (sql: string) => {
            if (/rate_(salts|state)/.test(sql)) throw new Error('D1 refused the rate-limit tables');
            return target.prepare(sql);
          };
        }
        const value = Reflect.get(target, key, target) as unknown;
        return typeof value === 'function' ? (value as (...a: unknown[]) => unknown).bind(target) : value;
      },
    });
    await expect(worker.scheduled({ scheduledTime: NOW, cron: HOURLY_CRON, noRetry() {} } as ScheduledController, { DB: db })).rejects.toThrow('D1 refused the rate-limit tables');
    const row = await d1.db.prepare("SELECT status, error FROM scans WHERE id = 'haengt'").all<{ status: string; error: string }>();
    expect(row.results).toEqual([{ status: 'error', error: 'stuck' }]);
  });
});
