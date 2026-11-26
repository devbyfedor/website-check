import ownerFile from '../content/owner.json';
import { isOwner, type Owner } from './owner-check';

// Session C4: the owner's values for the legal pages, from the file Fedor fills in himself (`web/content/owner.json`).
// A file of the wrong shape fails the build here; a placeholder left fails the production build after it
// (`web/scripts/placeholder-gate.ts`), and the pages show it as it is until then.
if (!isOwner(ownerFile)) throw new Error('web/content/owner.json is not of the expected shape (web/lib/owner-check.ts)');

export const OWNER: Owner = ownerFile;
