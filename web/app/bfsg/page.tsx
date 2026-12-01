import type { Metadata } from 'next';
import { BfsgScreen } from '../../components/bfsg/bfsg-screen';
import { BFSG_TEXTS } from '../../lib/bfsg-view';
import { DESCRIPTIONS } from '../../lib/info-texts';

export const metadata: Metadata = {
  title: BFSG_TEXTS.title,
  // Session C6: the description meta tag (a draft, docs/content-drafts.md).
  description: DESCRIPTIONS.bfsg,
};

// "Gilt das BFSG für Sie?" (design/reference/bfsg.html), the page of the link "BFSG-Check" in the header.
export default function BfsgPage() {
  return <BfsgScreen />;
}
