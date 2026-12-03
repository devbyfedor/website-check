import type { OwnerField } from './owner-check';

// Session C4: the texts of the three legal pages of our own site (Impressum, Datenschutzerklärung, Erklärung zur
// Barrierefreiheit). Every text here is a DRAFT (docs/content-drafts.md, "Session C4"), not legal advice. Session C11
// (03.12.2026): reviewed by AI, not by a native speaker (docs/review-c11.md); the texts stay drafts. What the
// Datenschutzerklärung says is taken from the code and the docs (the sources of each statement are listed in
// docs/content-drafts.md).
//
// The owner's values come from web/content/owner.json (`{ owner: … }`); a line, paragraph or list item that names an
// optional field left empty (phone, USt-IdNr.) is left out, and a section without anything left is left out. A
// placeholder (the word PLATZHALTER in square brackets) marks what is still open; the production build fails while
// one is left (web/scripts/placeholder-gate.ts).

/** Text, a value of the owner file (as a mailto or https link where it is one), or a link of our own site. */
export type Inline = string | { owner: OwnerField; as?: 'mailto' | 'link' } | { href: string; text: string };
/** A paragraph, a list, or lines of an address (one paragraph with line breaks). */
export type Block = { p: Inline[] } | { ul: Inline[][] } | { lines: Inline[][] };

export interface LegalSection {
  heading: string;
  blocks: Block[];
}

export type LegalKey = 'impressum' | 'datenschutz' | 'barrierefreiheit';

/** A page of text (session C4; since C6 also "So prüfen wir", "Für Agenturen" and the 404 page, web/lib/info-texts.ts). */
export interface TextPage {
  path: string;
  /** The title of the document (the tab), as the other pages: "…, Website-Check DE". */
  title: string;
  /** The heading of the page; a soft hyphen where a long word must break at 390 px. */
  heading: string;
  lead: string;
  sections: LegalSection[];
  /** The last line of the page, if it has one. */
  updated?: string;
}

export interface LegalPage extends TextPage {
  key: LegalKey;
  path: `/${LegalKey}`;
  updated: string;
}

// Session C9 (docs/backlog.md, Fedor's decision of C8): the month of the launch; the Datenschutzerklärung changed on
// 01.12.2026 (C5, C7, C8).
const UPDATED = 'Stand: Dezember 2026';

export const IMPRESSUM: LegalPage = {
  key: 'impressum',
  path: '/impressum',
  title: 'Impressum, Website-Check DE',
  heading: 'Impressum',
  lead: 'Angaben zum Anbieter dieser Website nach § 5 Digitale-Dienste-Gesetz (DDG).',
  sections: [
    {
      heading: 'Anbieter',
      blocks: [{ lines: [[{ owner: 'name' }], [{ owner: 'street' }], [{ owner: 'postalCode' }, ' ', { owner: 'city' }]] }],
    },
    {
      heading: 'Kontakt',
      blocks: [
        { lines: [['E-Mail: ', { owner: 'email', as: 'mailto' }], ['Telefon: ', { owner: 'phone' }]] },
        { p: ['Anfragen beantworten wir per E-Mail.'] },
      ],
    },
    {
      heading: 'Umsatzsteuer',
      blocks: [{ p: ['Umsatzsteuer-Identifikationsnummer nach § 27a Umsatzsteuergesetz: ', { owner: 'vatId' }] }],
    },
    {
      heading: 'Über dieses Angebot',
      blocks: [
        {
          p: [
            'Website-Check DE ist eine kostenlose automatische Schnellprüfung von Websites. Ein Bericht beschreibt technische Befunde und allgemeine Risiken. Er ist keine Rechtsberatung und kein vollständiges Audit.',
          ],
        },
        { p: ['Wie wir mit Daten umgehen, steht in der ', { href: '/datenschutz', text: 'Datenschutzerklärung' }, '.'] },
      ],
    },
  ],
  updated: UPDATED,
};

export const DATENSCHUTZ: LegalPage = {
  key: 'datenschutz',
  path: '/datenschutz',
  title: 'Datenschutzerklärung, Website-Check DE',
  heading: 'Datenschutz­erklärung',
  lead: 'Hier steht, welche Daten Website-Check DE verarbeitet, wozu, auf welcher Rechtsgrundlage und wie lange.',
  sections: [
    {
      heading: 'Verantwortlicher',
      blocks: [
        { p: ['Verantwortlich für die Verarbeitung personenbezogener Daten auf dieser Website ist:'] },
        { lines: [[{ owner: 'name' }], [{ owner: 'street' }], [{ owner: 'postalCode' }, ' ', { owner: 'city' }], ['E-Mail: ', { owner: 'email', as: 'mailto' }]] },
        { p: ['Für Fragen zum Datenschutz und zur Ausübung Ihrer Rechte genügt eine E-Mail an diese Adresse.'] },
      ],
    },
    {
      heading: 'Das Wichtigste in Kürze',
      blocks: [
        {
          ul: [
            ['Unsere Seiten setzen keine Cookies und nutzen keine Dienste für Analyse oder Werbung.'],
            ['Unsere Seiten laden keine Schriften, Skripte oder Bilder von anderen Anbietern.'],
            ['Ihre IP-Adresse speichern wir nicht. Gegen Missbrauch speichern wir nur einen pseudonymen Wert, der am nächsten Tag gelöscht wird.'],
            ['Berichte und Anfragen über das Formular löschen wir nach 30 Tagen automatisch, spätestens am 31. Tag.'],
            ['Die Programme und Daten des Dienstes liegen bei Cloudflare, E-Mails an uns bei unserem E-Mail-Anbieter.'],
          ],
        },
      ],
    },
    {
      heading: 'Aufruf der Website',
      blocks: [
        {
          p: [
            'Die Website und ihre Programme laufen bei Cloudflare, Inc., 101 Townsend St., San Francisco, CA 94107, USA („Cloudflare“). Wenn Sie eine Seite aufrufen, verarbeitet Cloudflare die technisch nötigen Daten Ihrer Anfrage, darunter Ihre IP-Adresse, die aufgerufene Adresse, die Uhrzeit und Angaben Ihres Browsers, um Ihnen die Seite auszuliefern und das Netz vor Angriffen zu schützen. Eine feste Frist, nach der diese Daten gelöscht werden, nennt Cloudflare nicht: Nach seinen Datenschutzbestimmungen bewahrt Cloudflare Daten so lange auf, wie es für seine geschäftlichen Zwecke oder gesetzliche Pflichten nötig ist.',
          ],
        },
        { p: ['Die Protokolle unserer Programme bei Cloudflare (Workers Logs) haben wir abgeschaltet. Bei einem Seitenaufruf sehen wir selbst keine Daten über Sie.'] },
        {
          p: [
            'Cloudflare verarbeitet die Daten in unserem Auftrag (Art. 28 DSGVO) nach seinem Vertrag zur Auftragsverarbeitung. Cloudflare, Inc. ist nach dem EU-U.S. Data Privacy Framework zertifiziert; für eine Übermittlung in die USA gilt daher der Angemessenheitsbeschluss der EU-Kommission (Art. 45 DSGVO), ergänzend die Standardvertragsklauseln des Vertrags.',
          ],
        },
        {
          p: [
            'Aus den Daten des Netzverkehrs erstellt Cloudflare außerdem eigene Daten, etwa Statistiken über Aufrufe und Fehler sowie Bewertungen von IP-Adressen nach ihrem Risiko. Diese eigenen Daten darf Cloudflare nach seinen Vertragsbedingungen selbst nutzen, um seine Dienste bereitzustellen, zu pflegen, weiterzuentwickeln und zu verbessern; dafür gelten die Datenschutzbestimmungen von Cloudflare.',
          ],
        },
        { p: ['Rechtsgrundlage ist Art. 6 Abs. 1 lit. f DSGVO. Unser berechtigtes Interesse ist eine sichere und schnelle Auslieferung der Website.'] },
      ],
    },
    {
      heading: 'Prüfung einer Website',
      blocks: [
        {
          p: [
            'Wenn Sie eine Adresse eingeben und „Website prüfen“ drücken, verarbeiten wir diese Adresse und starten die Prüfung. Ein Browser bei Cloudflare (Browser Run) öffnet die Startseite und, wenn sie darauf verlinkt, das Impressum der Website. Er klickt nichts an und stimmt in keinem Einwilligungsbanner zu. Die geprüfte Website sieht dabei nicht Ihre IP-Adresse, sondern die des Browsers bei Cloudflare. Vorher fragt unser Programm den öffentlichen DNS-Dienst von Cloudflare (1.1.1.1) nach den Servern dieser Adresse, um interne Netze als Ziel auszuschließen. Der DNS-Dienst erhält dabei nur den Domainnamen aus der eingegebenen Adresse, nicht Ihre IP-Adresse. Für diesen öffentlichen Dienst gelten die Datenschutzbestimmungen von Cloudflare; nach eigenen Angaben speichert Cloudflare dort die IP-Adresse des Absenders nur gekürzt und löscht sie innerhalb von 25 Stunden.',
          ],
        },
        {
          p: [
            'Die Prüfungen steuert ein Programm, das bei Cloudflare läuft und auf Rechenzentren in der EU beschränkt ist (ein Durable Object im Rechtsraum „EU“). Der Browser läuft in Rechenzentren von Cloudflare; bei unseren Messungen lagen sie in verschiedenen Ländern der EU. Das Land kann wechseln; bei einer Prüfung mit Browser nennt es der Bericht. Ist der Browser für den Tag ausgelastet, lädt eine Schnellprüfung ohne Browser nur den Quelltext und die HTTP-Header von Startseite und Impressum.',
          ],
        },
        { p: ['Solange eine Prüfung wartet oder läuft, liegt die Adresse mit dem Schlüssel zum Abbrechen in der Warteschlange dieses Programms. Ist die Prüfung fertig, wird beides dort gelöscht.'] },
        {
          p: [
            'Das Ergebnis speichern wir als Bericht in einer Datenbank von Cloudflare (D1), die auf die EU beschränkt ist: die geprüfte Adresse, die Zeiten der Prüfung, Land und Rechenzentrum des Browsers und die Befunde mit ihren Belegen.',
          ],
        },
        {
          p: [
            'Jeder Bericht hat einen zufälligen Link, der sich nicht erraten lässt. Wer diesen Link hat, kann den Bericht lesen. Wir veröffentlichen Berichte nicht und verlinken sie nirgends, und Suchmaschinen sollen sie nicht aufnehmen. Wer dieselbe Website innerhalb von 24 Stunden noch einmal prüft, bekommt den vorhandenen Bericht einer vollständigen Prüfung und sieht, wann er erstellt wurde; wer die erste Prüfung gestartet hat, wird nirgends festgehalten.',
          ],
        },
        { p: ['Jeder Bericht wird nach 30 Tagen automatisch gelöscht. Die Löschung läuft einmal am Tag (um 2:30 Uhr UTC), ein Bericht ist also höchstens 31 Tage abrufbar.'] },
        { p: ['Rechtsgrundlage ist Art. 6 Abs. 1 lit. b DSGVO: Die Prüfung ist die Leistung, die Sie mit dem Start anfordern.'] },
      ],
    },
    {
      heading: 'Angaben aus geprüften Websites',
      blocks: [
        {
          p: [
            'Ein Bericht enthält Angaben, die auf der geprüften Website öffentlich stehen: wörtliche Zitate aus ihrem Impressum (Anschrift, E-Mail-Adresse, Handelsregister und Umsatzsteuer-Identifikationsnummer), die Texte und Adressen der Links zu Impressum, Datenschutzerklärung und Erklärung zur Barrierefreiheit, die Adressen der Dienste, die die Seite lädt, und kurze Auszüge aus ihrem Quelltext. Das können personenbezogene Daten der Menschen hinter der Website sein, etwa Namen, Anschriften und E-Mail-Adressen von Selbstständigen und von Personen, die im Impressum kleiner Unternehmen genannt sind.',
          ],
        },
        { p: ['Quelle sind die öffentlich erreichbare Startseite und das Impressum der geprüften Website (Art. 14 Abs. 2 lit. f DSGVO).'] },
        { p: ['Zweck: Der Bericht zeigt genau, was die Prüfung gefunden hat und wo, damit es sich nachprüfen lässt.'] },
        {
          p: [
            'Rechtsgrundlage ist Art. 6 Abs. 1 lit. f DSGVO. Das berechtigte Interesse ist die Prüfung von Pflichtangaben, die eine geschäftliche Website nach § 5 DDG für alle lesbar veröffentlichen muss. Wir übernehmen nur, was dort öffentlich steht, und sammeln keine weiteren Daten über die genannten Menschen.',
          ],
        },
        { p: ['Die Angaben stehen nur im Bericht und werden mit ihm gelöscht, nach 30 Tagen, spätestens am 31. Tag. Wer den Link zum Bericht hat, kann sie lesen, und der Link kann weitergegeben werden.'] },
        {
          p: [
            'Wir benachrichtigen die Menschen hinter einer geprüften Website nicht einzeln; diese Erklärung ist die Information nach Art. 14 DSGVO. Wenn Sie nicht möchten, dass ein Bericht über Ihre Website weiter abrufbar ist, schreiben Sie uns eine E-Mail mit der Adresse Ihrer Website. Wir löschen ihn dann vorzeitig.',
          ],
        },
      ],
    },
    {
      heading: 'Schutz vor Missbrauch',
      blocks: [
        { p: ['Damit der kostenlose Dienst für alle erreichbar bleibt, begrenzen wir, wie viele Prüfungen ein Besucher je Stunde und je Tag starten und wie viele Anfragen er über das Formular senden kann.'] },
        {
          p: [
            'Dazu bilden wir aus Ihrer IP-Adresse (bei IPv6 aus ihren ersten 56 Bit) einen Hashwert (HMAC-SHA-256) mit einem geheimen Schlüssel und einem Zufallswert, den wir jeden Tag um 0 Uhr Weltzeit (UTC) erneuern. In unserer Datenbank stehen nur dieser Hashwert, der Tag und ein verschlüsselter Zählerstand mit den Zeiten Ihrer Starts und Anfragen in der letzten Stunde und deren Zahl an diesem Tag. Ihre IP-Adresse selbst speichern wir nicht.',
          ],
        },
        {
          p: [
            'Der Hashwert ist ein pseudonymes Datum: Wer den Schlüssel und den Zufallswert des Tages kennt, könnte prüfen, ob eine bestimmte IP-Adresse an diesem Tag den Dienst genutzt hat. Den Zufallswert und alle Hashwerte eines Tages löschen wir in der ersten Stunde des nächsten Tages.',
          ],
        },
        {
          p: [
            'Außerdem zählt das Programm, das Ihre Aufrufe entgegennimmt, in seinem Arbeitsspeicher die Aufrufe je IP-Adresse (bei IPv6 nach den ersten 56 Bit der Adresse), damit eine Flut von Aufrufen den Dienst nicht lahmlegt. Dieser Zähler steht nur im Arbeitsspeicher und wird nicht in der Datenbank gespeichert. Eine Minute nach Ihrem letzten Aufruf hat er keine Wirkung mehr und wird beim nächsten Aufruf eines Besuchers verworfen, spätestens wenn Cloudflare das Programm beendet.',
          ],
        },
        { p: ['Rechtsgrundlage ist Art. 6 Abs. 1 lit. f DSGVO. Unser berechtigtes Interesse ist der Schutz des Dienstes vor Überlastung und Missbrauch.'] },
      ],
    },
    {
      heading: 'Sicherheitsaufgabe bei Prüfung und Anfrage',
      blocks: [
        {
          p: [
            'Bevor eine Prüfung startet und bevor das Formular eine Anfrage sendet, löst Ihr Browser eine kleine Rechenaufgabe (ALTCHA, quelloffen). Die Aufgabe stellt und prüft unser eigener Server. Es ist kein fremder Dienst beteiligt, es werden keine Cookies gesetzt, und die Aufgabe enthält keine Angaben über Sie. Damit eine gelöste Aufgabe nicht zweimal verwendet wird, merken wir uns ihre zufällige Kennung. Die Kennung sagt nichts über Sie aus und wird gelöscht, wenn nach Ablauf ihrer Gültigkeit (fünf Minuten) die nächste Prüfung startet oder die nächste Anfrage eingeht.',
          ],
        },
        { p: ['Rechtsgrundlage ist Art. 6 Abs. 1 lit. f DSGVO. Unser berechtigtes Interesse ist der Schutz vor automatisierten Massenanfragen.'] },
      ],
    },
    {
      heading: 'Speicher im Browser',
      blocks: [
        {
          p: [
            'Während eine Prüfung läuft, merkt sich die Seite der Prüfung im Speicher Ihres Browsers für diesen Tab (sessionStorage) den Namen der geprüften Website für die Überschrift und einen zufälligen Schlüssel, mit dem Sie die Prüfung abbrechen können. Der Eintrag wird gelöscht, wenn die Prüfung endet, spätestens wenn Sie den Tab schließen. Er dient nur der Prüfung, die Sie gestartet haben (§ 25 Abs. 2 Nr. 2 TDDDG). Andere Daten legen unsere Seiten in Ihrem Browser nicht ab.',
          ],
        },
      ],
    },
    {
      heading: 'E-Mails an uns',
      blocks: [
        {
          p: [
            'Wenn Sie uns eine E-Mail schreiben, etwa zu Ihren Rechten oder zu einer Barriere, verarbeiten wir Ihre E-Mail-Adresse, Ihren Namen, wenn Sie ihn nennen, und Ihre Nachricht, um Ihnen zu antworten.',
          ],
        },
        { p: ['Unsere E-Mails liegen bei unserem E-Mail-Anbieter: ', { owner: 'emailProvider' }, '.'] },
        { p: ['Wir bewahren sie auf, solange es für Ihr Anliegen nötig ist oder gesetzliche Aufbewahrungspflichten es verlangen.'] },
        { p: ['Rechtsgrundlage ist Art. 6 Abs. 1 lit. f DSGVO. Unser berechtigtes Interesse ist, Ihnen zu antworten. Geht es um einen Auftrag, ist die Rechtsgrundlage Art. 6 Abs. 1 lit. b DSGVO.'] },
      ],
    },
    {
      heading: 'Anfragen über das Formular',
      blocks: [
        {
          p: [
            'Über das Formular „Hilfe bei der Umsetzung anfragen“ können Sie uns schreiben. Wir verarbeiten dabei Ihren Namen, Ihre E-Mail-Adresse, die Adresse Ihrer Website, Ihre Nachricht und, wenn Sie von einem Bericht kommen, den Link zu diesem Bericht, um Ihre Anfrage zu beantworten. Die Antwort kommt per E-Mail. Auch das Formular ist durch die Sicherheitsaufgabe geschützt.',
          ],
        },
        { p: ['Über eine neue Anfrage benachrichtigt uns ein Bot des Messengers Telegram. Die Benachrichtigung enthält nur die Worte „Neue Anfrage“, die laufende Nummer der Anfrage und die Uhrzeit. Ihren Namen, Ihre E-Mail-Adresse, die Adresse Ihrer Website und Ihre Nachricht erhält Telegram nicht: Die Anfrage selbst lesen wir nur aus unserer Datenbank bei Cloudflare.'] },
        {
          p: [
            'Die Anfrage speichern wir in unserer Datenbank bei Cloudflare und löschen sie dort nach 30 Tagen automatisch, spätestens am 31. Tag. Für den E-Mail-Verlauf mit Ihnen gilt der Abschnitt „E-Mails an uns“.',
          ],
        },
        { p: ['Rechtsgrundlage ist Art. 6 Abs. 1 lit. b DSGVO, soweit Ihre Anfrage einen Auftrag vorbereitet, sonst Art. 6 Abs. 1 lit. f DSGVO. Unser berechtigtes Interesse ist dann, Ihre Anfrage zu beantworten.'] },
      ],
    },
    {
      heading: 'Empfänger',
      blocks: [
        {
          p: [
            'Cloudflare verarbeitet die Daten des Dienstes in unserem Auftrag; E-Mails an uns verarbeitet unser E-Mail-Anbieter. Ausgenommen sind die eigenen Daten, die Cloudflare aus dem Netzverkehr erstellt, und der öffentliche DNS-Dienst von Cloudflare: Dafür ist Cloudflare nach seinen Datenschutzbestimmungen selbst verantwortlich (Abschnitte „Aufruf der Website“ und „Prüfung einer Website“). Weitere Empfänger gibt es nur, wo diese Erklärung sie nennt. Wir verkaufen keine Daten und nutzen sie nicht für Werbung.',
          ],
        },
      ],
    },
    {
      heading: 'Wie lange wir Daten speichern',
      blocks: [
        {
          ul: [
            ['Daten Ihrer Seitenaufrufe bei Cloudflare: so lange, wie Cloudflare sie für seine Zwecke oder gesetzliche Pflichten braucht; eine feste Frist nennt Cloudflare nicht.'],
            ['Adresse und Schlüssel zum Abbrechen in der Warteschlange: bis die Prüfung fertig ist.'],
            ['Bericht mit der geprüften Adresse und den Angaben aus der geprüften Website: 30 Tage, spätestens bis zur täglichen Löschung am 31. Tag.'],
            ['Anfrage über das Formular: 30 Tage in unserer Datenbank, spätestens bis zur täglichen Löschung am 31. Tag.'],
            ['Pseudonymer Hashwert gegen Missbrauch: bis zur ersten Stunde des nächsten Tages.'],
            ['Zähler im Arbeitsspeicher: ohne Wirkung eine Minute nach Ihrem letzten Aufruf, verworfen beim nächsten Aufruf eines Besuchers.'],
            ['Kennung einer gelösten Sicherheitsaufgabe: bis zur nächsten Prüfung oder Anfrage nach Ablauf ihrer Gültigkeit (fünf Minuten).'],
            ['Eintrag im Speicher Ihres Browsers: bis die Prüfung endet, spätestens bis Sie den Tab schließen.'],
            ['E-Mails an uns: solange es für Ihr Anliegen nötig ist oder gesetzliche Aufbewahrungspflichten es verlangen.'],
          ],
        },
        {
          p: [
            'Gelöschte Daten kann Cloudflare noch bis zu sieben Tage lang aus der Sicherung der Datenbank wiederherstellen (Time Travel). Wir nutzen das nur, um die Datenbank nach einem Fehler wiederherzustellen.',
          ],
        },
      ],
    },
    {
      heading: 'Keine automatisierten Entscheidungen',
      blocks: [{ p: ['Die Prüfung läuft automatisch, bewertet aber eine Website, keine Person. Entscheidungen im Sinne von Art. 22 DSGVO treffen wir nicht.'] }],
    },
    {
      heading: 'Ihre Rechte',
      blocks: [
        {
          p: [
            'Sie haben das Recht auf Auskunft (Art. 15 DSGVO), Berichtigung (Art. 16), Löschung (Art. 17), Einschränkung der Verarbeitung (Art. 18) und Datenübertragbarkeit (Art. 20). Einer Verarbeitung nach Art. 6 Abs. 1 lit. f DSGVO können Sie aus Gründen, die sich aus Ihrer besonderen Situation ergeben, widersprechen (Art. 21). Eine E-Mail an ',
            { owner: 'email', as: 'mailto' },
            ' genügt.',
          ],
        },
        { p: ['Einen Bericht finden wir über die geprüfte Adresse oder seinen Link. Den pseudonymen Hashwert können wir nur einer IP-Adresse zuordnen, die Sie uns nennen, und nur, bis er gelöscht ist.'] },
        { p: ['Sie müssen uns keine Daten geben. Ohne Adresse können wir aber keine Website prüfen und ohne E-Mail-Adresse keine Anfrage beantworten.'] },
      ],
    },
    {
      heading: 'Beschwerde bei einer Aufsichtsbehörde',
      blocks: [
        { p: ['Sie können sich bei einer Datenschutz-Aufsichtsbehörde beschweren (Art. 77 DSGVO). Zuständig für uns ist:'] },
        { lines: [[{ owner: 'authorityName' }], [{ owner: 'authorityAddress' }], [{ owner: 'authorityWebsite', as: 'link' }]] },
      ],
    },
    {
      heading: 'Änderungen',
      blocks: [{ p: ['Wenn sich der Dienst ändert, passen wir diese Erklärung an.'] }],
    },
  ],
  updated: UPDATED,
};

export const BARRIEREFREIHEIT: LegalPage = {
  key: 'barrierefreiheit',
  path: '/barrierefreiheit',
  title: 'Erklärung zur Barrierefreiheit, Website-Check DE',
  heading: 'Erklärung zur Barriere­freiheit',
  lead: 'Website-Check DE soll für alle Menschen nutzbar sein. Diese Erklärung geben wir freiwillig ab.',
  sections: [
    {
      heading: 'Unser Ziel',
      blocks: [{ p: ['Die Website soll die Web Content Accessibility Guidelines (WCAG) 2.1 auf Stufe AA erfüllen. Daran richten wir Gestaltung, Texte und Programmierung aus.'] }],
    },
    {
      heading: 'Wie wir prüfen',
      blocks: [
        { p: ['Bei der Entwicklung prüfen wir die Seiten in ihren Zuständen (etwa eine laufende Prüfung, ein fertiger Bericht, eine Fehlermeldung) automatisch, bei 1440 und bei 390 Pixeln Breite:'] },
        {
          ul: [
            ['mit axe-core und allen Regeln, die dort standardmäßig aktiv sind;'],
            ['mit der Tastatur: Jedes Bedienelement ist in einer sinnvollen Reihenfolge erreichbar, und sein Fokus ist deutlich sichtbar;'],
            // No break inside the ratio (non-breaking spaces).
            ['mit einer Messung des Schriftkontrasts, auch an den Pixeln des Bildschirms: mindestens 4,5 : 1, bei großer Schrift 3 : 1;'],
            ['mit der Einstellung „Bewegung reduzieren“: Alle Animationen zeigen sofort ihren Endzustand.'],
          ],
        },
        { p: ['Dazu kommen Messungen mit Lighthouse (Kategorie Barrierefreiheit) und die Prüfung der Website mit unserem eigenen Website-Check.'] },
        { p: ['Eine Prüfung durch Fachleute für Barrierefreiheit und ein Test mit Menschen, die Screenreader oder andere Hilfsmittel nutzen, stehen noch aus.'] },
      ],
    },
    {
      heading: 'Bekannte Einschränkungen',
      blocks: [
        {
          ul: [
            ['Berichte zeigen Texte der geprüften Website wörtlich, etwa Zitate aus ihrem Impressum und Auszüge aus ihrem Quelltext. Die Sprache dieser Texte ist nicht eigens gekennzeichnet, und wie verständlich sie sind, liegt nicht in unserer Hand.'],
            ['Ohne JavaScript lässt sich keine Prüfung starten, weil Ihr Browser vor dem Start eine Sicherheitsaufgabe löst. Die Startseite und die Seite der Prüfung sagen das in einem Hinweis.'],
            ['Die Sicherheitsaufgabe braucht auf langsamen Geräten einen Moment. Währenddessen steht „Prüfung wird gestartet“ unter dem Formular, und Screenreader sagen es an.'],
            ['„Als PDF speichern“ nutzt die Druckfunktion Ihres Browsers. Ob das PDF für Screenreader aufbereitet ist, hängt vom Browser ab.'],
            ['Es gibt keine Texte in Leichter Sprache und keine Videos in Gebärdensprache.'],
          ],
        },
      ],
    },
    {
      heading: 'Barrieren melden',
      blocks: [
        {
          p: [
            'Wenn Sie auf eine Barriere stoßen, schreiben Sie uns bitte eine E-Mail an ',
            { owner: 'email', as: 'mailto' },
            ': auf welcher Seite die Barriere auftritt, was nicht funktioniert und, wenn Sie mögen, welches Hilfsmittel Sie nutzen. Wir antworten per E-Mail und beheben, was wir können.',
          ],
        },
      ],
    },
  ],
  updated: UPDATED,
};

export const LEGAL_PAGES: readonly LegalPage[] = [IMPRESSUM, DATENSCHUTZ, BARRIEREFREIHEIT];
