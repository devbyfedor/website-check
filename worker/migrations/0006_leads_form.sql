-- Session C5: the table of the lead form ("Hilfe bei der Umsetzung anfragen"). Until now `leads` was a table only
-- (0001, columns provisional) and never held a row: no database outside the tests exists before the first deploy, so
-- the table is made again. The number of a lead counts up and is never given twice, even after the daily purge
-- (AUTOINCREMENT): Fedor's notification says only "Neue Anfrage #<number>" and the time, and `npm run leads` prints the
-- lead under that number. Kept 30 days (`purgeExpired`, the daily cron). Nothing of it is ever shown as HTML.
DROP TABLE leads;

CREATE TABLE leads (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at INTEGER NOT NULL,
  -- The report the visitor came from; null when none, or when that report was deleted first.
  scan_id TEXT REFERENCES scans (id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  -- '' when the visitor left the field empty.
  website TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'answered', 'closed')),
  -- Null when the notification went out; else why it did not (a fixed code of worker/src/api/telegram.ts), so that
  -- `npm run leads` shows it: Workers Logs are off, and the log line alone would be seen nowhere (review of C5).
  notice_error TEXT CHECK (notice_error IS NULL OR notice_error IN ('not-configured', 'network', 'timeout', 'refused'))
);

-- The purge and the day's count of leads read by the time.
CREATE INDEX leads_created_at ON leads (created_at);
