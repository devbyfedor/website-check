import type { Metadata } from 'next';
import { LegalScreen } from '../../components/legal/legal-screen';
import { DATENSCHUTZ } from '../../lib/legal-texts';
import { OWNER } from '../../lib/owner';

export const metadata: Metadata = {
  title: DATENSCHUTZ.title,
};

// Session C4: a legal page of our own site (not designed; built from the components of the reference). A draft.
export default function Page() {
  return <LegalScreen page={DATENSCHUTZ} owner={OWNER} />;
}
