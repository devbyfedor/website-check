// Session C7 (brief, C7): "Zu jedem gibt es eine Anleitung für {System}" only when every finding of the report has
// steps for that system. FIX_COVERAGE names the systems each instruction of FIX_TEXTS (report-detail-texts.ts) has steps
// for: a short list of its own, so that the scan screen can tell without loading the texts of the report. A unit test
// derives the same list from FIX_TEXTS (web/test/scan-view.test.tsx), so the two cannot drift apart.

export type CoveredSystem = 'wordpress' | 'shopify' | 'wix' | 'jimdo' | 'shopware';
const COVERED_SYSTEMS: readonly string[] = ['wordpress', 'shopify', 'wix', 'jimdo', 'shopware'] satisfies readonly CoveredSystem[];

/**
 * Session P2: a system with fix steps of its own (the five tabs). The STRATO Homepage-Baukasten is named in the report but
 * has no steps (Fedor's decision of 03.12.2026), so it gets no sentence "Zu jedem gibt es eine Anleitung für …".
 */
export const isCoveredSystem = (system: string): system is CoveredSystem => COVERED_SYSTEMS.includes(system);

export const FIX_COVERAGE: Readonly<Record<string, readonly CoveredSystem[]>> = {
  'fix-google-fonts': ['wordpress', 'shopify', 'wix', 'shopware'],
  'fix-google-analytics': ['wordpress', 'shopify', 'wix'],
  'fix-google-tag-manager': ['wordpress', 'shopify', 'wix'],
  'fix-google-ads': ['shopify', 'wix'],
  'fix-youtube-nocookie': ['wordpress', 'wix'],
};

/**
 * Whether the card of a finding shows steps of its own for the system: its instruction has steps for it. The Shopware
 * steps are for Shopware 6, so a detected Shopware 5 has none (report-detail-view.ts, fixView); every other finding
 * shows general steps.
 */
export function hasSystemSteps(fixTextId: string | null, system: CoveredSystem, shopwareVersion: number | null): boolean {
  if (fixTextId === null || !Object.hasOwn(FIX_COVERAGE, fixTextId)) return false;
  if (system === 'shopware' && shopwareVersion === 5) return false;
  return (FIX_COVERAGE[fixTextId] ?? []).includes(system);
}
