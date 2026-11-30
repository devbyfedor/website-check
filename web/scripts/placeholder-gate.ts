// Session C4: the placeholders of the owner file and of the legal pages. The production build (`npm run build:web`)
// fails while one is left (web/scripts/next.ts): the owner file (`web/content/owner.json`, Fedor fills it in and
// commits it himself), the sources of the three legal pages (an open text, such as the channel of the lead
// notifications of session C5), and every page that reached web/out. The draft build (`npm run build:web:draft`) is the
// same production build that only lists them: the checks run on it until the file is filled in; it is never deployed.
import { readdir, readFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { findPlaceholders, ownerProblems, ownerWarnings } from '../lib/owner-check.ts';

export const OWNER_FILE = 'web/content/owner.json';

/**
 * The sources of the legal pages (relative to the repository), searched as text; the owner file is read as data. Since
 * session C6 also those of "So prüfen wir", "Für Agenturen" (which shows the e-mail address of the owner file) and the
 * 404 page.
 */
export const LEGAL_SOURCES = [
  'web/content',
  'web/lib/legal-texts.ts',
  'web/lib/info-texts.ts',
  'web/components/legal',
  'web/app/impressum',
  'web/app/datenschutz',
  'web/app/barrierefreiheit',
  'web/app/methode',
  'web/app/agenturen',
  'web/app/not-found.tsx',
] as const;

/** The files of a folder (recursively), the path itself when it is a file, none when it does not exist. */
async function filesOf(path: string): Promise<string[]> {
  try {
    const entries = await readdir(path, { withFileTypes: true, recursive: true });
    return entries.filter((e) => e.isFile()).map((e) => join(e.parentPath, e.name));
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code === 'ENOTDIR') return [path];
    if (code === 'ENOENT') return [];
    throw error;
  }
}

export interface PlaceholderReport {
  /** One line each: where and what. Empty when nothing is open. */
  problems: string[];
  /** Values of the owner file that look like example data (printed, not a failure). */
  warnings: string[];
  /** The files of web/out that show a placeholder (relative to web/out). */
  outFiles: string[];
}

/** What keeps a build from a deploy: the problems of the owner file, the placeholders of the sources and of web/out. */
export async function placeholderReport(root: string, outDir: string): Promise<PlaceholderReport> {
  const problems: string[] = [];
  const warnings: string[] = [];
  const owner = join(root, OWNER_FILE);
  try {
    const data: unknown = JSON.parse(await readFile(owner, 'utf8'));
    for (const p of ownerProblems(data)) problems.push(`${OWNER_FILE}: ${p}`);
    for (const w of ownerWarnings(data)) warnings.push(`${OWNER_FILE}: ${w}`);
  } catch (error) {
    problems.push(`${OWNER_FILE}: ${(error as Error).message}`);
  }
  for (const source of LEGAL_SOURCES) {
    for (const file of await filesOf(join(root, source))) {
      if (file === owner) continue;
      for (const p of findPlaceholders(await readFile(file, 'utf8'))) problems.push(`${relative(root, file).replaceAll('\\', '/')}: ${p}`);
    }
  }
  const outFiles: string[] = [];
  for (const file of await filesOf(outDir)) {
    if (!/\.(html|txt|js|json|css)$/.test(file)) continue;
    const found = findPlaceholders(await readFile(file, 'utf8'));
    if (found.length > 0) outFiles.push(`${relative(outDir, file).replaceAll('\\', '/')} (${found.length})`);
  }
  if (outFiles.length > 0) problems.push(`web/out: placeholders in ${outFiles.length} files: ${outFiles.join(', ')}`);
  return { problems, warnings, outFiles };
}

/** The exit code of a build after the placeholders: only the production build fails on them. */
export function placeholderExit(report: PlaceholderReport, mode: 'production' | 'draft' | 'examples'): 0 | 1 {
  return mode === 'production' && report.problems.length > 0 ? 1 : 0;
}
