// Session C4: the owner file (`web/content/owner.json`) and the placeholders of the legal pages. The owner file holds
// the values of the Impressum, the Datenschutzerklärung and the Erklärung zur Barrierefreiheit that are Fedor's personal
// data (brief of stage C: they never appear in session messages; Fedor fills the file in and commits it himself). Until
// then it holds placeholders, and so do the legal texts where a decision is still open (the channel of the lead
// notifications, session C5). The production build fails while one is left (`web/scripts/placeholder-gate.ts`).
//
// Plain functions without imports: `web/scripts/next.ts` runs them in Node after the build, the pages and the tests
// import them too.

/**
 * A placeholder: an opening square bracket, the word PLATZHALTER and a colon, what to put there, a closing bracket.
 * Upper case, so that it never matches the German word in a text (the report's fix texts use "Platzhalter").
 */
export const PLACEHOLDER = /\[PLATZHALTER:[^\]]*\]/g;

/** Every placeholder in a text, in its order. */
export function findPlaceholders(text: string): string[] {
  return [...text.matchAll(PLACEHOLDER)].map((m) => m[0]);
}

export interface Owner {
  name: string;
  street: string;
  postalCode: string;
  city: string;
  email: string;
  /** May be empty: then the Impressum has no line for it. */
  phone: string;
  /** May be empty: then the Impressum has no section for it. */
  vatId: string;
  /** The provider of the mailbox of `email`, with its seat, in one line (the Datenschutzerklärung names it as a recipient). */
  emailProvider: string;
  supervisoryAuthority: { name: string; address: string; website: string };
}

/** The fields of the owner file, flat, as the legal texts name them. */
export type OwnerField = 'name' | 'street' | 'postalCode' | 'city' | 'email' | 'phone' | 'vatId' | 'emailProvider' | 'authorityName' | 'authorityAddress' | 'authorityWebsite';

export const OPTIONAL_FIELDS: readonly OwnerField[] = ['phone', 'vatId'];

export function ownerValue(owner: Owner, field: OwnerField): string {
  switch (field) {
    case 'authorityName':
      return owner.supervisoryAuthority.name;
    case 'authorityAddress':
      return owner.supervisoryAuthority.address;
    case 'authorityWebsite':
      return owner.supervisoryAuthority.website;
    default:
      return owner[field];
  }
}

const FIELDS: readonly { field: OwnerField; path: string }[] = [
  { field: 'name', path: 'name' },
  { field: 'street', path: 'street' },
  { field: 'postalCode', path: 'postalCode' },
  { field: 'city', path: 'city' },
  { field: 'email', path: 'email' },
  { field: 'phone', path: 'phone' },
  { field: 'vatId', path: 'vatId' },
  { field: 'emailProvider', path: 'emailProvider' },
  { field: 'authorityName', path: 'supervisoryAuthority.name' },
  { field: 'authorityAddress', path: 'supervisoryAuthority.address' },
  { field: 'authorityWebsite', path: 'supervisoryAuthority.website' },
];

/** Is the parsed owner file of the right shape (every field a string)? Then it can be read as an `Owner`. */
export function isOwner(value: unknown): value is Owner {
  if (typeof value !== 'object' || value === null) return false;
  const o = value as Record<string, unknown>;
  const a = o['supervisoryAuthority'] as Record<string, unknown> | undefined;
  return (
    ['name', 'street', 'postalCode', 'city', 'email', 'phone', 'vatId', 'emailProvider'].every((k) => typeof o[k] === 'string') &&
    typeof a === 'object' &&
    a !== null &&
    ['name', 'address', 'website'].every((k) => typeof a[k] === 'string')
  );
}

/** Words of example data ("Max Mustermann", "info@example.com", "TODO"): a value with one is probably not filled in. */
const EXAMPLE_WORDS = /(muster|beispiel|example|lorem|todo|xxx|platzhalter|\.test$|\.invalid$|\.localhost$)/i;

/**
 * Values of the owner file that look like example data, one line each. Not a failure (a real name or place may hold
 * such a word): the production build prints them, so that a value copied from an example is not deployed unseen.
 */
export function ownerWarnings(value: unknown): string[] {
  if (!isOwner(value)) return [];
  return FIELDS.flatMap(({ field, path }) => {
    const v = ownerValue(value, field);
    return findPlaceholders(v).length === 0 && EXAMPLE_WORDS.test(v) ? [`${path}: "${v}" looks like an example value`] : [];
  });
}

/**
 * What keeps the owner file from a deploy, one line each: a placeholder left, a required field empty, or a value of
 * a shape the pages cannot use (an e-mail address without "@", a postcode that is not five digits, a USt-IdNr that is
 * not DE and nine digits, an address of the authority that is not https). Empty when the file is ready.
 */
export function ownerProblems(value: unknown): string[] {
  if (!isOwner(value)) return ['the owner file is not of the expected shape (every field a string, see web/lib/owner-check.ts)'];
  const problems: string[] = [];
  for (const { field, path } of FIELDS) {
    const v = ownerValue(value, field);
    for (const p of findPlaceholders(v)) problems.push(`${path}: placeholder ${p}`);
    if (findPlaceholders(v).length > 0) continue;
    if (v.trim() === '' && !OPTIONAL_FIELDS.includes(field)) problems.push(`${path}: empty`);
    if (v !== v.trim()) problems.push(`${path}: white space at the start or the end`);
  }
  const ready = (field: OwnerField): string | null => {
    const v = ownerValue(value, field);
    return v.trim() === '' || findPlaceholders(v).length > 0 ? null : v;
  };
  const email = ready('email');
  if (email !== null && !/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(email)) problems.push('email: not an e-mail address');
  const postalCode = ready('postalCode');
  if (postalCode !== null && !/^\d{5}$/.test(postalCode)) problems.push('postalCode: not five digits');
  const vatId = ready('vatId');
  if (vatId !== null && !/^DE\d{9}$/.test(vatId)) problems.push('vatId: not DE and nine digits (or leave it empty)');
  const website = ready('authorityWebsite');
  if (website !== null) {
    let ok = false;
    try {
      ok = new URL(website).protocol === 'https:';
    } catch {
      ok = false;
    }
    if (!ok) problems.push('supervisoryAuthority.website: not an https:// address');
  }
  return problems;
}
