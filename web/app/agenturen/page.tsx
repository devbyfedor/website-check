import type { Metadata } from 'next';
import { CheckBox } from '../../components/legal/check-box';
import { LegalScreen } from '../../components/legal/legal-screen';
import { AGENTUREN } from '../../lib/info-texts';
import { OWNER } from '../../lib/owner';

export const metadata: Metadata = {
  title: AGENTUREN.title,
  description: AGENTUREN.description,
};

// Session C6: "Für Agenturen", the page of the last link of the header (the reference links to #agenturen). Not
// designed; built from the components of the reference, as the legal pages. A draft.
export default function Page() {
  return (
    <LegalScreen page={AGENTUREN} owner={OWNER} nav="agenturen">
      <CheckBox texts={AGENTUREN.check} />
    </LegalScreen>
  );
}
