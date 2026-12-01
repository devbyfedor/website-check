import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { LEAD_EXAMPLES } from '../../../../components/lead/example-states';
import { LeadForm } from '../../../../components/lead/lead-form';
import { LegalScreen } from '../../../../components/legal/legal-screen';
import { EXAMPLE_TIME_ZONE } from '../../../../components/scan/example-states';
import { LEAD_PAGE } from '../../../../lib/lead-texts';
import { OWNER } from '../../../../lib/owner';

// Session C5: the lead form in each of its states (example-states.ts), one example page per state, for looking at them at
// both widths (npm run preview:examples, /beispiel/anfrage/<state>). Built only with WC_EXAMPLES=1 (web/next.config.ts),
// never in production.
export const dynamicParams = false;

export function generateStaticParams() {
  return LEAD_EXAMPLES.map((e) => ({ zustand: e.slug }));
}

export const metadata: Metadata = {
  title: LEAD_PAGE.title,
  robots: { index: false, follow: false },
};

export default async function LeadStatePage({ params }: { params: Promise<{ zustand: string }> }) {
  const { zustand } = await params;
  const example = LEAD_EXAMPLES.find((e) => e.slug === zustand);
  if (example === undefined) notFound();
  return (
    <LegalScreen page={LEAD_PAGE} owner={OWNER}>
      <LeadForm
        initialValues={example.values}
        timeZone={EXAMPLE_TIME_ZONE}
        {...(example.shown !== undefined ? { initialShown: example.shown } : {})}
        {...(example.pending ? { initialPending: true } : {})}
        {...(example.done ? { initialDone: true } : {})}
      />
    </LegalScreen>
  );
}
