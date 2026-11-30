import type { SheetWidth } from './site-header';

const MAX_WIDTH: Record<SheetWidth, string> = {
  page: 'max-w-page',
  report: 'max-w-report',
};

// The three legal pages of the footer (session C4; the reference links to #impressum, #datenschutz and #barrierefreiheit).
export const FOOTER_LINKS = [
  { href: '/impressum', text: 'Impressum' },
  { href: '/datenschutz', text: 'Datenschutz' },
  { href: '/barrierefreiheit', text: 'Erklärung zur Barrierefreiheit' },
] as const;

export type FooterPath = (typeof FOOTER_LINKS)[number]['href'];

// Footer of every page. `current`: the legal page the visitor is on, marked with aria-current="page" (the look stays).
export function SiteFooter({ width = 'page', current }: { width?: SheetWidth; current?: FooterPath }) {
  return (
    <footer className="border-t border-[rgba(242,246,255,0.25)]">
      <div
        className={`mx-auto box-border flex ${MAX_WIDTH[width]} flex-wrap justify-between gap-6 px-8 py-[22px] text-[14px] text-chalk-muted`}
      >
        <span>Website-Check DE</span>
        <div className="flex flex-wrap gap-[22px]">
          {FOOTER_LINKS.map((l) => (
            <a key={l.href} href={l.href} {...(l.href === current ? { 'aria-current': 'page' as const } : {})}>
              {l.text}
            </a>
          ))}
        </div>
      </div>
    </footer>
  );
}
