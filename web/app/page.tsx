import type { Metadata } from 'next';
import { HomeScreen } from '../components/home/home-screen';
import { DESCRIPTIONS } from '../lib/info-texts';

// Session C6: the description meta tag (a draft, docs/content-drafts.md); the title is the one of the layout.
export const metadata: Metadata = {
  description: DESCRIPTIONS.home,
};

export default function HomePage() {
  return <HomeScreen />;
}
