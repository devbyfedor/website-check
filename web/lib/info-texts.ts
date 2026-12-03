import type { LegalSection, TextPage } from './legal-texts';

// Session C6: the texts of "So prüfen wir" (/methode), "Für Agenturen" (/agenturen), the German 404 page and the
// description meta tags of the home page and the BFSG page. Every text here is a DRAFT (docs/content-drafts.md,
// "Session C6"); the native speaker and Fedor review it before the launch. Every statement of "So prüfen wir" about the
// check is taken from the code (the source of each is listed in docs/content-drafts.md), and the numbers in it are
// checked against the constants of the scanner and the worker by a unit test (web/test/info-pages.test.tsx).

/** The box that leads to the check, under the text of a page (the box "Wie barrierefrei ist Ihre Seite?" of bfsg.html). */
export interface CheckBoxTexts {
  heading: string;
  text: string;
  /** The button, a link to the home page with the form (the words of the box of bfsg.html). */
  link: string;
}

export type InfoKey = 'methode' | 'agenturen';

export interface InfoPage extends TextPage {
  key: InfoKey;
  path: `/${InfoKey}`;
  /** The description meta tag (a draft). */
  description: string;
  check: CheckBoxTexts;
}

const UPDATED = 'Stand: November 2026';
// Session C11 (Fedor, 03.12.2026): "So prüfen wir" changed on 03.12.2026 (the number of services in C10c, eight wordings
// in C11), so its date is December; "Für Agenturen" keeps November.
const METHOD_UPDATED = 'Stand: Dezember 2026';

/** The box under the text of every page of this session: the button of bfsg.html, the duration of start.html. */
export const CHECK_BOX: CheckBoxTexts = {
  heading: 'Ihre Website prüfen',
  text: 'Startseite und Impressum, etwa 30 Sekunden, kostenlos.',
  link: 'Website prüfen',
};

// The numbers of "So prüfen wir", each checked against its constant (web/test/info-pages.test.tsx).
export const METHOD_FACTS = {
  /** CAPTURE_SETTINGS.minObserveMs, quietWindowMs and maxWaitMs (scanner/src/capture/settings.ts). */
  minObserveSeconds: '3',
  quietSeconds: '1,5',
  maxWaitSeconds: '15',
  /** CAPTURE_SETTINGS.viewport (no line break inside: non-breaking spaces). */
  viewport: '1440 × 900',
  /** The services of scanner/data/third-party-services.json. */
  services: '97',
  /** The pinned axe-core of the scanner (scanner/package.json) and the number of its rules we run (AXE_RULES). */
  axeVersion: '4.14.1',
  axeRules: 'sieben',
  /** The cache of a full check (CACHE_MS, worker/src/db/store.ts) and the retention of a report (RETENTION_MS there). */
  cacheHours: '24',
  keptDays: '30',
  /** The scans a visitor may start (RATE_LIMIT and RATE_LIMIT_DAY, worker/src/api/rate-limit.ts). */
  scansPerHour: '5',
  scansPerDay: '15',
} as const;
const F = METHOD_FACTS;

const METHOD_SECTIONS: LegalSection[] = [
  {
    heading: 'Was wir besuchen',
    blocks: [
      {
        p: [
          'Wir prüfen zwei Seiten: Ihre Startseite und Ihr Impressum. Das Impressum öffnen wir nur, wenn Ihre Startseite darauf verlinkt. Andere Seiten Ihrer Website, etwa Unterseiten, Ihren Shop oder Ihre Datenschutzerklärung, öffnen wir nicht.',
        ],
      },
      {
        p: [
          `Unser Browser ist ein Chromium und läuft in einem Rechenzentrum von Cloudflare. Er ist eingestellt wie bei einem Besucher aus Deutschland: deutsche Sprache, Zeitzone Berlin, ein Fenster von ${F.viewport} Pixeln. Ihrer Seite gegenüber tritt er als Chrome unter Windows auf. Cookies von früheren Besuchen bringt er nicht mit.`,
        ],
      },
    ],
  },
  {
    heading: 'Ohne Klick und ohne Einwilligung',
    blocks: [
      {
        p: [
          'Unser Browser klickt nichts an, auch nicht im Einwilligungsbanner. Er scrollt nicht, öffnet keine Menüs und füllt keine Formulare aus. Jede Anfrage an einen fremden Server, die wir sehen, hat Ihre Seite also gesendet, bevor jemand zugestimmt hat.',
        ],
      },
      {
        p: [
          'Wann das Einwilligungsbanner erscheint, erkennen wir bei bekannten Einwilligungstools. Der Bericht zeigt diese Zeit im Zeitschnitt A–A. Einen Fund stützen wir nie allein auf sie.',
        ],
      },
    ],
  },
  {
    heading: 'Wie lange wir hinsehen',
    blocks: [
      // The sentence of session C2 (docs/content-drafts.md, "Session C2"), word for word.
      {
        p: [
          `Wir beobachten Ihre Startseite mindestens ${F.minObserveSeconds} Sekunden lang und danach so lange, bis ${F.quietSeconds} Sekunden lang keine Anfrage mehr läuft, höchstens ${F.maxWaitSeconds} Sekunden. Dienste, die Ihre Seite erst später lädt, sieht unsere Prüfung nicht. Ein Bericht ohne fremde Dienste heißt deshalb nicht, dass Ihre Seite nie welche lädt.`,
        ],
      },
      { p: ['Im Impressum lesen wir nur Text und Links. Fremde Dienste und Barrierefreiheit prüfen wir dort nicht.'] },
    ],
  },
  {
    heading: 'Was wir messen',
    blocks: [
      {
        ul: [
          [
            `Fremde Dienste: Jede Anfrage Ihrer Startseite an einen Server, der nicht zur Domain Ihrer Website gehört, ordnen wir einem Dienst zu. Unsere Liste kennt derzeit ${F.services} Dienste.`,
          ],
          [
            'Pflichtangaben: ob Ihre Startseite auf Impressum und Datenschutzerklärung verlinkt; im Impressum Anschrift, E-Mail-Adresse und, wenn es sie für Ihr Unternehmen gibt, Handelsregister und USt-IdNr.; ob Ihre Startseite oder Ihr Impressum auf eine Erklärung zur Barrierefreiheit verlinkt.',
          ],
          [
            `Barrierefreiheit: die sechs häufigsten Fehler auf Ihrer Startseite, also zu geringer Textkontrast, Bilder ohne Beschreibung, Formularfelder ohne Beschriftung, Links und Schaltflächen ohne Namen und eine fehlende oder ungültige Angabe der Sprache. Dafür nutzen wir ${F.axeRules} Regeln von axe-core ${F.axeVersion}.`,
          ],
          [
            'Sicherheit: ob Ihre Startseite verschlüsselt ausgeliefert wird (https://), ob http:// auf https:// weiterleitet und ob die Startseite fünf Sicherheits-Header sendet: Strict-Transport-Security, Content-Security-Policy, X-Content-Type-Options, Referrer-Policy und Permissions-Policy.',
          ],
          [
            'System: ob Ihre Website mit WordPress (auch mit WooCommerce), Shopify, Shopware, Wix oder Jimdo gebaut ist. Das erkennen wir an Merkmalen im Quelltext, in den HTTP-Headern und in den Anfragen. Bei den Anleitungen im Bericht ist dann dieses System ausgewählt.',
          ],
        ],
      },
    ],
  },
  {
    heading: 'Wie wir fremde Dienste einstufen',
    blocks: [
      {
        p: [
          'Jeder Dienst unserer Liste ist eingestuft, und jede Einstufung hat eine Quelle: ein Gerichtsurteil, eine Orientierungshilfe der Datenschutzbehörden, den Gesetzestext oder die Dokumentation des Anbieters. Wo keine Quelle einen Dienst eindeutig einordnet, gilt er als Graubereich.',
        ],
      },
      {
        ul: [
          ['Google Fonts von Google-Servern: Dazu gibt es ein Urteil (Landgericht München I, 20.01.2022, 3 O 17493/20).'],
          ['Einwilligung nötig: zum Beispiel Google Analytics, der Google Tag Manager, Werbedienste, Pixel sozialer Netzwerke und Dienste zur Aufzeichnung von Besuchen wie Hotjar.'],
          ['Meist Einwilligung nötig: Karten, eingebettete Videos, Beiträge aus sozialen Netzwerken und die meisten Chat-Fenster.'],
          [
            'Graubereich: etwa öffentliche Server für Programmdateien wie jsDelivr, unpkg oder cdnjs, Captchas, Zahlungsdienste, Bewertungs-Widgets und Statistikdienste wie Matomo Cloud. Das ist ein Hinweis, kein Fund mit Risiko.',
          ],
          ['Nicht markiert: Ihre eigenen Server und Ihr Einwilligungstool.'],
        ],
      },
      { p: ['Einen Server, den unsere Liste nicht kennt, nennt der Bericht als unbekannten Dienst und bittet Sie, selbst nachzusehen.'] },
    ],
  },
  {
    heading: 'Wenn wir unsicher sind',
    blocks: [
      {
        p: [
          'Was die Prüfung nicht sicher feststellen kann, kennzeichnet der Bericht mit „bitte manuell prüfen“ und nie als Fehler, meist in der Liste „Bitte selbst prüfen“. Das gilt etwa für eine E-Mail-Adresse, die als Bild im Impressum steht, oder für Text auf einem Foto, dessen Kontrast sich nicht messen lässt. Ein unsicherer Punkt mit Risiko, etwa ein Link zum Impressum, den wir nicht finden, steht weiter oben als eigene Karte.',
        ],
      },
      {
        p: [
          'Der Bericht beschreibt technische Fakten und das allgemeine Risiko. Wir sagen Ihnen auch, wenn ein Gesetz für Sie nicht gilt, etwa im BFSG-Check. Der Bericht ist keine Rechtsberatung und kein vollständiges Audit.',
        ],
      },
    ],
  },
  {
    heading: 'Was die Prüfung nicht sieht',
    blocks: [
      {
        ul: [
          ['Andere Seiten als Ihre Startseite und Ihr Impressum.'],
          [
            'Skripte, die eine Seite erst nach dem ersten Klick, dem ersten Scrollen oder der ersten Mausbewegung lädt, etwa mit der Funktion „JavaScript verzögern“ mancher Caching-Plugins. Unser Browser scrollt nicht und bewegt keine Maus, deshalb laufen diese Skripte bei uns in der Regel nicht. Echte Besucher können sie auslösen, bevor sie im Banner etwas gewählt haben.',
          ],
          ['Dienste, die Ihre Seite erst nach unserer Beobachtung lädt (siehe oben).'],
          ['Inhalte, die erst beim Scrollen nachgeladen werden, etwa Videos oder Karten weiter unten auf der Seite.'],
          ['Inhalte, die erst ein Klick zeigt, etwa in Menüs, Reitern oder aufklappbaren Bereichen.'],
          ['Ob Ihr Einwilligungsbanner eine Ablehnung richtig umsetzt. Dafür müssten wir klicken.'],
          ['Eingebettete Bereiche (iframes), auch Ihre eigenen, bei der Barrierefreiheit: Diese Prüfung gilt nur für die Startseite selbst.'],
          [
            'Alles, was ein vollständiges Audit der Barrierefreiheit ausmacht, etwa die Bedienung mit der Tastatur, die Arbeit mit einem Screenreader und verständliche Texte. Sechs Fehlertypen sind nur ein Ausschnitt.',
          ],
        ],
      },
      { p: ['Manche Websites lassen automatische Besuche nicht durch. Dann sagt der Bericht das und zeigt keine Funde.'] },
    ],
  },
  {
    heading: 'Aus welchem Land wir prüfen',
    blocks: [
      {
        p: [
          'Das Programm, das unsere Prüfungen steuert, läuft bei Cloudflare in der EU. In welchem Rechenzentrum der Browser startet, entscheidet Cloudflare bei jedem Start des Browsers; Prüfungen kurz nacheinander können sich einen Browser teilen. Bei unseren Messungen lief er in verschiedenen Ländern der EU, etwa in den Niederlanden, in Italien, in Österreich und in Schweden, nicht in Deutschland. Der Bericht nennt das Land unter „Aufgerufen aus“.',
        ],
      },
      {
        p: [
          'Ihre Seite sieht also einen Besucher aus diesem Land, auch wenn Sprache und Zeitzone deutsch eingestellt sind. Manche Dienste verhalten sich je nach Land anders: Auf einer Website sendete ein Statistikdienst bei unseren Prüfungen aus Italien meist Anfragen für Werbefunktionen, bei Besuchen von einem Rechner in Deutschland nicht. Ein Besucher aus Deutschland kann deshalb andere Anfragen auslösen als unser Browser.',
        ],
      },
    ],
  },
  {
    heading: 'Schnellprüfung ohne Browser',
    blocks: [
      {
        p: [
          'Unser Browser darf jeden Tag nur eine begrenzte Zeit laufen. Ist sie aufgebraucht, machen wir eine Schnellprüfung: Wir lesen nur den Quelltext von Startseite und Impressum, so wie Ihr Server ihn ausliefert. Fremde Dienste und Barrierefreiheit sind dann nicht geprüft, und der Bericht sagt das. Die vollständige Prüfung ist am nächsten Tag wieder möglich.',
        ],
      },
    ],
  },
  {
    heading: 'Ihr Bericht',
    blocks: [
      {
        p: [
          `Hat unser Browser dieselbe Adresse in den letzten ${F.cacheHours} Stunden geprüft, zeigen wir in der Regel diesen Bericht, statt sie noch einmal zu prüfen.`,
        ],
      },
      {
        p: [
          `Ihren Bericht kann jeder lesen, der seinen Link kennt. Suchmaschinen bitten wir, ihn nicht aufzunehmen. Nach ${F.keptDays} Tagen löschen wir ihn. Mehr dazu steht in der `,
          { href: '/datenschutz', text: 'Datenschutzerklärung' },
          '.',
        ],
      },
    ],
  },
];

export const METHODE: InfoPage = {
  key: 'methode',
  path: '/methode',
  title: 'So prüfen wir, Website-Check DE',
  description:
    'Wie Website-Check DE Startseite und Impressum prüft: ohne Klick und ohne Einwilligung, was wir messen, wie wir fremde Dienste einstufen und was die Prüfung nicht sieht.',
  heading: 'So prüfen wir',
  lead: 'Ein echter Browser besucht Ihre Startseite und Ihr Impressum wie jemand, der zum ersten Mal auf Ihre Seite kommt. Er klickt nichts an. Was dabei geschieht, halten wir fest und werten es aus.',
  sections: METHOD_SECTIONS,
  updated: METHOD_UPDATED,
  check: CHECK_BOX,
};

export const AGENTUREN: InfoPage = {
  key: 'agenturen',
  path: '/agenturen',
  title: 'Für Agenturen, Website-Check DE',
  description:
    'Website-Check DE für Agenturen: Websites Ihrer Kunden kostenlos prüfen, Berichte per Link teilen, Anleitungen für WordPress, Shopify, Shopware, Wix und Jimdo.',
  heading: 'Für Agenturen',
  lead: 'Sie betreuen Websites für Kunden? In etwa 30 Sekunden sehen Sie, welche fremden Dienste eine Startseite vor der Einwilligung lädt, welche Pflichtangaben wir finden und wo es Barrieren gibt.',
  sections: [
    {
      heading: 'Was Sie heute schon tun können',
      blocks: [
        {
          ul: [
            ['Websites prüfen, kostenlos und ohne Anmeldung.'],
            [`Den Bericht per Link weitergeben oder als PDF speichern. Der Link funktioniert bis ${F.keptDays} Tage nach der Prüfung.`],
            ['Die Liste der fremden Dienste mit einem Klick kopieren, etwa für die Datenschutzerklärung Ihrer Kunden.'],
            ['Die Anleitungen nach System lesen: WordPress, Shopify, Shopware, Wix und Jimdo.'],
          ],
        },
      ],
    },
    {
      heading: 'Was es nicht gibt',
      blocks: [
        {
          ul: [
            ['Eine Prüfung der ganzen Website: Wir prüfen Startseite und Impressum.'],
            [`Eine neue Prüfung derselben Adresse, solange ein Bericht unseres Browsers nicht älter als ${F.cacheHours} Stunden ist: Bis dahin zeigen wir diesen Bericht.`],
            [`Mehr als ${F.scansPerHour} neue Prüfungen pro Stunde und ${F.scansPerDay} pro Tag von einem Internetanschluss aus (der Tag endet um 0 Uhr UTC).`],
            ['Eine Überwachung mehrerer Websites, Zugänge für Teams oder Berichte mit Ihrem Logo.'],
          ],
        },
        {
          p: [
            'Wie die Prüfung arbeitet und wo ihre Grenzen liegen, steht unter ',
            { href: '/methode', text: 'So prüfen wir' },
            '.',
          ],
        },
      ],
    },
    {
      heading: 'Kontakt',
      blocks: [
        {
          p: [
            'Fragen oder Wünsche als Agentur? Schreiben Sie uns eine E-Mail an ',
            { owner: 'email', as: 'mailto' },
            '. Wir antworten per E-Mail.',
          ],
        },
      ],
    },
  ],
  updated: UPDATED,
  check: CHECK_BOX,
};

export const INFO_PAGES: readonly InfoPage[] = [METHODE, AGENTUREN];

/** The German 404 page (web/app/not-found.tsx): Workers Static Assets serve 404.html for an unknown path. */
export const NOT_FOUND: TextPage & { check: CheckBoxTexts } = {
  path: '/404',
  title: 'Seite nicht gefunden, Website-Check DE',
  heading: 'Seite nicht gefunden',
  lead: 'Unter dieser Adresse gibt es bei uns keine Seite. Vielleicht ist der Link veraltet oder unvollständig.',
  sections: [],
  check: CHECK_BOX,
};

/** The description meta tags of the home page and the BFSG page (brief of stage C, C6). */
export const DESCRIPTIONS = {
  home: 'Kostenlose Schnellprüfung Ihrer Website: fremde Dienste vor der Einwilligung, Pflichtangaben, Barrierefreiheit und Sicherheit, mit Anleitung für Ihr System.',
  bfsg: 'Gilt das Barrierefreiheitsstärkungsgesetz (BFSG) für Ihre Website? Drei Fragen, eine klare Antwort, auch zur Ausnahme für Kleinstunternehmen.',
} as const;
