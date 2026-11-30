import type { Metadata } from 'next';
import { CheckBox } from '../../components/legal/check-box';
import { LegalScreen } from '../../components/legal/legal-screen';
import { METHODE } from '../../lib/info-texts';
import { OWNER } from '../../lib/owner';

export const metadata: Metadata = {
  title: METHODE.title,
  description: METHODE.description,
};

// Session C6: "So prüfen wir", the page of the first link of the header (the reference links to #methode). Not designed;
// built from the components of the reference, as the legal pages. A draft.
export default function Page() {
  return (
    <LegalScreen page={METHODE} owner={OWNER} nav="methode">
      <CheckBox texts={METHODE.check} />
    </LegalScreen>
  );
}
