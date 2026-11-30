import type { ReactNode } from 'react';
import type { Block, Inline, TextPage } from '../../lib/legal-texts';
import { findPlaceholders, OPTIONAL_FIELDS, ownerValue, type Owner } from '../../lib/owner-check';
import { FOOTER_LINKS, SiteFooter, type FooterPath } from '../site-footer';
import { SiteHeader, SiteNav, type NavPage } from '../site-header';

// Session C4: the three legal pages (Impressum, Datenschutzerklärung, Erklärung zur Barrierefreiheit). Not designed:
// built only from the components and styles of the reference (brief of stage C), as the BFSG page uses them: the
// header with the main navigation, the heading and the lead of bfsg.html, the headings and lists of its box "Gut zu
// wissen", and the footer. The texts are drafts (web/lib/legal-texts.ts). Session C6: the same screen shows "So prüfen
// wir", "Für Agenturen" and the 404 page (web/lib/info-texts.ts); `nav` marks the link of the header of the page, and
// `children` follow the text (the box that leads to the check).

/** Is a value of the owner file still open (a placeholder) or left empty? Open values are shown as they are. */
const isOpen = (value: string): boolean => findPlaceholders(value).length > 0;

/** An optional field of the owner file left empty: the line, paragraph or list item that names it is left out. */
function names(parts: Inline[], owner: Owner): boolean {
  return parts.some((p) => typeof p === 'object' && 'owner' in p && OPTIONAL_FIELDS.includes(p.owner) && ownerValue(owner, p.owner).trim() === '');
}

function inline(part: Inline, owner: Owner, key: number): ReactNode {
  if (typeof part === 'string') return part;
  if ('href' in part) {
    return (
      <a key={key} href={part.href}>
        {part.text}
      </a>
    );
  }
  const value = ownerValue(owner, part.owner);
  if (part.as === 'mailto' && !isOpen(value)) {
    return (
      <a key={key} href={`mailto:${value}`}>
        {value}
      </a>
    );
  }
  if (part.as === 'link' && !isOpen(value) && /^https:\/\//.test(value)) {
    return (
      <a key={key} href={value}>
        {value}
      </a>
    );
  }
  return value;
}

const parts = (list: Inline[], owner: Owner): ReactNode[] => list.map((p, i) => inline(p, owner, i));

// The text of the box "Gut zu wissen" of the BFSG page.
const TEXT = 'm-0 max-w-[34em] text-[16px] leading-[1.5] text-chalk-muted';

/** A block, or null when everything in it names an empty optional field. */
function block(b: Block, owner: Owner, key: number): ReactNode {
  if ('p' in b) {
    if (names(b.p, owner)) return null;
    return (
      <p key={key} className={TEXT}>
        {parts(b.p, owner)}
      </p>
    );
  }
  if ('ul' in b) {
    const items = b.ul.filter((item) => !names(item, owner));
    if (items.length === 0) return null;
    return (
      <ul key={key} className="m-0 flex max-w-[34em] flex-col gap-[10px] pl-5 text-[16px] leading-[1.5] text-chalk-muted">
        {items.map((item, i) => (
          <li key={i}>{parts(item, owner)}</li>
        ))}
      </ul>
    );
  }
  const lines = b.lines.filter((line) => !names(line, owner));
  if (lines.length === 0) return null;
  return (
    <p key={key} className={TEXT}>
      {lines.map((line, i) => (
        <span key={i}>
          {i > 0 ? <br /> : null}
          {parts(line, owner)}
        </span>
      ))}
    </p>
  );
}

/** The page's own link of the footer, if it is a legal page. */
const footerPathOf = (path: string): FooterPath | undefined => FOOTER_LINKS.find((l) => l.href === path)?.href;

export function LegalScreen({ page, owner, nav, children }: { page: TextPage; owner: Owner; nav?: NavPage; children?: ReactNode }) {
  const sections = page.sections
    .map((s, i) => ({ heading: s.heading, id: `${page.path}-${i + 1}`, blocks: s.blocks.map((b, j) => block(b, owner, j)).filter((b) => b !== null) }))
    .filter((s) => s.blocks.length > 0);
  const footer = footerPathOf(page.path);
  return (
    <>
      <SiteHeader>
        <SiteNav {...(nav === undefined ? {} : { current: nav })} />
      </SiteHeader>
      <main className="mx-auto box-border flex w-full max-w-page flex-1 flex-col gap-12 px-8 pt-6 pb-18 [overflow-wrap:anywhere]">
        <section className="flex max-w-[900px] flex-col gap-5">
          <h1 className="m-0 font-head text-[length:clamp(48px,6vw,96px)] leading-[0.95] font-semibold">{page.heading}</h1>
          <p className="m-0 max-w-[34em] text-[20px] leading-[1.55] text-chalk-muted">{page.lead}</p>
        </section>
        {sections.length > 0 || page.updated !== undefined ? (
          <div className="flex max-w-[900px] flex-col gap-10">
            {sections.map((s) => (
              <section key={s.id} className="flex flex-col gap-3">
                <h2 className="m-0 font-head text-[24px] font-semibold">{s.heading}</h2>
                {s.blocks}
              </section>
            ))}
            {page.updated === undefined ? null : <p className="m-0 text-[14px] text-chalk-muted">{page.updated}</p>}
          </div>
        ) : null}
        {children}
      </main>
      <SiteFooter {...(footer === undefined ? {} : { current: footer })} />
    </>
  );
}
