import type { Metadata } from 'next';
import { LeadForm } from '../../components/lead/lead-form';
import { LegalScreen } from '../../components/legal/legal-screen';
import { LEAD_PAGE } from '../../lib/lead-texts';
import { OWNER } from '../../lib/owner';

// Session C7 (Fedor's answer 1 of C5): the form is never indexed, as the report it is reached from (`?bericht=<id>`);
// also the header `X-Robots-Tag` of `/anfrage` (web/scripts/security-headers.ts).
export const metadata: Metadata = {
  title: LEAD_PAGE.title,
  description: LEAD_PAGE.description,
  robots: { index: false, follow: false },
};

// Session C5: the lead form "Hilfe bei der Umsetzung anfragen", where the help button of every report leads
// (`/anfrage?bericht=<id>`). Not designed: the screen of the legal pages with the title block of the home page (brief of
// stage C). A draft.
export default function Page() {
  return (
    <LegalScreen page={LEAD_PAGE} owner={OWNER}>
      <LeadForm />
    </LegalScreen>
  );
}
