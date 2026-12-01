import type { Metadata } from 'next';
import { CheckBox } from '../components/legal/check-box';
import { LegalScreen } from '../components/legal/legal-screen';
import { NOT_FOUND } from '../lib/info-texts';
import { OWNER } from '../lib/owner';

export const metadata: Metadata = {
  title: NOT_FOUND.title,
};

// Session C6: the German 404 page (before: the English default page of Next.js). The static export writes it to
// web/out/404.html; Workers Static Assets answer an unknown path with it and status 404 (`not_found_handling`,
// worker/wrangler.jsonc), with the headers of the rule /* of `_headers` (web/scripts/security-headers.ts). Not designed;
// built from the components of the reference, as the legal pages. A draft.
export default function NotFound() {
  return (
    <LegalScreen page={NOT_FOUND} owner={OWNER}>
      <CheckBox texts={NOT_FOUND.check} />
    </LegalScreen>
  );
}
