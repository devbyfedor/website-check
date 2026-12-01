'use client';

import line from '../blueprint/drawing.module.css';
import { SketchFrame, type SketchMotion } from '../blueprint/sketch-frame';
import { useLayer, type Layer } from './layers';
import s from './home-drawing.module.css';

// When the parts of the example page are drawn on the home page (start.html): the delays of the reference, as classes of
// home-drawing.module.css (session C5; before, inline animation-delay as in the reference, each of which cost the CSP of
// the page a hash); the durations are the page's own (1.2 s for a line, 0.45 s for a dot).
const FRAME_MOTION: SketchMotion = {
  draw: s.draw!,
  pop: s.pop!,
  timing: {
    frame: { className: s.atFrame! },
    bar: { className: s.atBar! },
    dot1: { className: s.atDot1! },
    dot2: { className: s.atDot2! },
    dot3: { className: s.atDot3! },
    address: { className: s.atAddress! },
    lock: { className: s.atLock! },
    hero: { className: s.atHero! },
    cross: { className: s.atCross! },
    heading: { className: s.atHeading! },
    text: { className: s.atText! },
    card1: { className: s.atCard1! },
    card2: { className: s.atCard2! },
    card3: { className: s.atCard3! },
    footer: { className: s.atFooter! },
  },
};

// The technical drawing of the home page (design/reference/start.html): the dimension line, the
// example page (SketchFrame), the footer links, then the four callouts and their notes. Lines are drawn
// (`draw`), labels, callouts and the notes appear (`pop`) in the order and with the delays of the
// reference; with reduced motion the final state shows at once. The active layer (layers.tsx) fills
// its callout and shows its note.
export function HomeDrawing() {
  const layer = useLayer();
  const callout = (n: Layer) => (n === layer ? s.on : undefined);
  const note = (n: Layer) => (n === layer ? `${s.nt} ${s.show}` : s.nt);
  return (
    <svg
      viewBox="0 0 600 450"
      role="img"
      aria-label="Technische Zeichnung einer Beispiel-Website mit vier markierten Prüfstellen: Schrift, Impressum, Bild und Verschlüsselung."
      className="block h-auto w-full overflow-visible"
    >
      <path className={`${line.dim} ${s.draw} ${s.atDimension}`} pathLength={1} d="M40 26H560" />
      <path className={`${line.dim} ${s.draw} ${s.atDimension}`} pathLength={1} d="M40 19V33M560 19V33" />
      <text className={`${s.dimt} ${s.pop} ${s.atWidth}`} x="300" y="15">
        1440 px
      </text>
      <SketchFrame motion={FRAME_MOTION} />
      <text className={`${line.svt} ${s.pop} ${s.atImpressum}`} x="64" y="395">
        Impressum
      </text>
      <text className={`${line.svt} ${s.pop} ${s.atDatenschutz}`} x="124" y="395">
        Datenschutz
      </text>
      <g className={`${s.pop} ${s.atCallout1}`}>
        <g className={callout(1)}>
          <path className={s.lead} d="M372 246H450" />
          <circle className={s.callc} cx="466" cy="246" r="15" />
          <text className={s.callt} x="466" y="246">
            1
          </text>
        </g>
      </g>
      <g className={`${s.pop} ${s.atCallout2}`}>
        <g className={callout(2)}>
          <path className={s.lead} d="M92 401L124 424" />
          <circle className={s.callc} cx="136" cy="432" r="15" />
          <text className={s.callt} x="136" y="432">
            2
          </text>
        </g>
      </g>
      <g className={`${s.pop} ${s.atCallout3}`}>
        <g className={callout(3)}>
          <circle className={s.callc} cx="300" cy="159" r="15" />
          <text className={s.callt} x="300" y="159">
            3
          </text>
        </g>
      </g>
      <g className={`${s.pop} ${s.atCallout4}`}>
        <g className={callout(4)}>
          <path className={s.lead} d="M441 67H480" />
          <circle className={s.callc} cx="496" cy="67" r="15" />
          <text className={s.callt} x="496" y="67">
            4
          </text>
        </g>
      </g>
      <g className={`${s.pop} ${s.atNotes}`}>
        <g className={note(1)}>
          <rect className={s.ntb} x="372" y="264" width="214" height="38" rx="3" />
          <text className={s.ntt} x="384" y="280">
            Google Fonts
          </text>
          <text className={s.ntd} x="384" y="295">
            lädt vor der Einwilligung
          </text>
        </g>
        <g className={note(2)}>
          <rect className={s.ntb} x="160" y="412" width="214" height="37" rx="3" />
          <text className={s.ntt} x="172" y="428">
            Impressum gefunden
          </text>
          <text className={s.ntd} x="172" y="442">
            Anschrift, E-Mail, Register
          </text>
        </g>
        <g className={note(3)}>
          <rect className={s.ntb} x="322" y="141" width="200" height="37" rx="3" />
          <text className={s.ntt} x="334" y="157">
            Bild ohne Beschreibung
          </text>
          <text className={s.ntd} x="334" y="171">
            Alternativtext fehlt
          </text>
        </g>
        <g className={note(4)}>
          <rect className={s.ntb} x="330" y="90" width="214" height="37" rx="3" />
          <text className={s.ntt} x="342" y="106">
            Verschlüsselung aktiv
          </text>
          <text className={s.ntd} x="342" y="120">
            3 von 5 Sicherheits-Headern fehlen
          </text>
        </g>
      </g>
    </svg>
  );
}
