// Session C3: the web worker that solves an ALTCHA challenge (web/lib/altcha.ts starts up to four of them). The solver of
// altcha-lib 2.8.0 with the key derivation of the browser's Web Crypto (PBKDF2/SHA-256); the library's own worker file
// for PBKDF2 uses the one of Node. Built by Next.js into a file of our own host.
import { deriveKey } from 'altcha-lib/algorithms/web/pbkdf2';
import { handler } from 'altcha-lib/workers/shared';

handler({ deriveKey });
