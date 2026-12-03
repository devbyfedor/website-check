# Content drafts

Every German text in this file is a DRAFT. The agent wrote these texts in session A3 (21.11.2026), and nobody has reviewed them yet. Fedor checks them first, and a native speaker reviews them later (stage C). Until then the scanner may use them only as drafts and must never present them as final. Since session C11 (03.12.2026) the texts of part 1 of the review package have been proofread by AI, not by a native speaker, and stay drafts (section "Session C11" below). The texts in `design/` stay final and take precedence: where a draft reuses a text from `design/reference/bericht.html`, the section says so.

## Conventions

- Each section has: the text id, the title as the report shows it, the fact and the general risk ("Was passiert"), the general fix, a one-line note on when the text is used, and the status. The system tabs (WordPress, Shopify, Wix, Jimdo, Shopware) come later and are not part of these drafts.
- Placeholders: `{count}` is a number of places (axe nodes) and is at least 2 in plural titles; a singular variant is given for 1. `{check}` is the German name of the check as the report lists it: Kontrast, Bilder, Formularfelder, Links, Schaltflächen or Seitensprache (both language rules). `{ratio}` and `{expected}` are contrast values in the German format of the design, for example "2,9 : 1" and "4,5 : 1". `{value}` is a header value or attribute value exactly as received, HTML-escaped and shortened (with "…"). `{reason}` is one of the fixed German phrases listed in its section. `{status}` is an HTTP status number.
- The examples per rule (selector, HTML snippet of at most 200 characters, contrast values) are data shown under the text; they are not part of these texts.
- The wording rules of the brief (product rules 3 and 4) were checked sentence by sentence. Unsure cases say "bitte manuell prüfen". No text in this file names a law. Accessibility texts do not say that the BFSG applies to the visitor (the report links the BFSG scheme, as in the design). Security header texts do not say that a law requires the header, because no law names these headers.

## Accessibility

### `a11y-color-contrast`

- Title: Zu schwacher Kontrast an {count} Stellen (final, from `design/reference/bericht.html`). Singular (draft): Zu schwacher Kontrast an einer Stelle
- Fact and risk: An {count} Stellen hebt sich der Text zu wenig vom Hintergrund ab, der schwächste Wert liegt bei {ratio} statt mindestens {expected}. Menschen mit Sehschwäche und alle, die bei Sonnenlicht aufs Handy schauen, können ihn schwer lesen.
- Singular variant of the first sentence: An einer Stelle hebt sich der Text zu wenig vom Hintergrund ab, der Wert liegt bei {ratio} statt mindestens {expected}.
- Fix: Ändern Sie an diesen Stellen die Text- oder die Hintergrundfarbe, bis der Kontrast mindestens 4,5 : 1 erreicht, bei großer Schrift (ab 24 Pixel, fett ab etwa 19 Pixel) 3 : 1. Oft steckt eine einzige Farbe aus den Design-Einstellungen dahinter, dann genügt eine Änderung.
- Used when: axe `color-contrast` reports at least one violation; `{ratio}` is the lowest contrast ratio among the violations and `{expected}` the required ratio of that same element.
- WCAG: 2.2 SC 1.4.3 Contrast (Minimum), level AA: 4.5:1 for normal text, 3:1 for large text (at least 18 pt, or 14 pt bold; 18 pt are 24 CSS pixels, 14 pt about 18.7 CSS pixels).
- Status: Entwurf

### `a11y-image-alt`

- Title: {count} Bilder ohne Beschreibung. Singular: Ein Bild ohne Beschreibung
- Fact and risk: {count} Bilder haben keinen Alternativtext, also keine kurze Beschreibung im Attribut alt. Wer einen Screenreader nutzt, hört an diesen Stellen nur den Dateinamen oder gar nichts.
- Singular variant of the first sentence: Ein Bild hat keinen Alternativtext, also keine kurze Beschreibung im Attribut alt.
- Fix: Geben Sie jedem Bild, das etwas Wichtiges zeigt, einen kurzen Alternativtext, der sagt, was darauf zu sehen ist. Rein dekorative Bilder bekommen ein leeres Attribut alt="", dann überspringt der Screenreader sie.
- Used when: axe `image-alt` reports at least one violation. Images with `alt=""` or a presentation role pass the axe rule, but since session fix-a2 they are not counted as images with a description: they get the text `a11y-image-alt-decorative` below. The word "Beschreibung" follows the design row "Bilder mit Beschreibung".
- WCAG: 2.2 SC 1.1.1 Non-text Content, level A.
- Status: Entwurf

### `a11y-image-alt-decorative`

- Title: {count} Bilder sind als Schmuckbilder markiert, bitte manuell prüfen. Singular: Ein Bild ist als Schmuckbild markiert, bitte manuell prüfen
- Fact and risk: {count} Bilder haben ein leeres Attribut alt="" oder die Rolle „presentation“. Ein Screenreader überspringt solche Bilder. Das ist richtig, wenn ein Bild nur schmückt. Zeigt es dagegen etwas Wichtiges, etwa ein Produkt oder Ihr Team, fehlt an dieser Stelle die Beschreibung. Das kann die automatische Prüfung nicht unterscheiden. Diese Bilder gelten deshalb nicht als Fehler: Im Prüfmaß „Bilder mit Beschreibung“ zählen sie weder als beschrieben noch als unbeschrieben, und das Prüfmaß bleibt „erfüllt“, solange keinem Bild die Beschreibung fehlt.
- Singular variant of the first sentence: Ein Bild hat ein leeres Attribut alt="" oder die Rolle „presentation“.
- Fix: Bitte manuell prüfen: Sehen Sie diese Bilder durch. Wo ein Bild Inhalt trägt, tragen Sie einen kurzen Alternativtext ein. Viele Systeme setzen alt="" von selbst, wenn beim Hochladen kein Text eingegeben wurde. Reine Schmuckbilder bleiben, wie sie sind.
- Used when: at least one image passes axe `image-alt` without a text alternative, because it is marked as decoration (`alt=""`, `role="presentation"` or `role="none"`). A manual check without a risk, shown next to `a11y-image-alt` when both apply. New in session fix-a2. Changed in session fix-a3 (the owner's answer of 24.11.2026): the Prüfmaß follows axe, so these images no longer turn the row into "bitte manuell prüfen"; the sentence about the Prüfmaß was rewritten.
- WCAG: 2.2 SC 1.1.1 Non-text Content, level A (decoration is to be marked so that assistive technology can ignore it; whether an image is decoration is a judgement).
- Status: Entwurf

### `a11y-label`

- Title: {count} Formularfelder ohne Beschriftung. Singular: Ein Formularfeld ohne Beschriftung
- Fact and risk: {count} Formularfelder haben keine Beschriftung, die technisch mit dem Feld verbunden ist. Ein Screenreader kann dann nicht ansagen, was in das Feld gehört, etwa Name oder E-Mail-Adresse.
- Singular variant of the first sentence: Ein Formularfeld hat keine Beschriftung, die technisch mit dem Feld verbunden ist.
- Fix: Verbinden Sie jedes Formularfeld mit einer sichtbaren Beschriftung, im HTML mit `<label for="…">` und derselben id am Feld. Wo kein sichtbarer Text passt, etwa bei einem Suchfeld mit Lupe, hilft ein unsichtbarer Name mit aria-label.
- Used when: axe `label` reports at least one violation (an input or textarea without an accessible name). Select elements are not covered by this rule (axe checks them with `select-name`, which we do not run).
- WCAG: 2.2 SC 4.1.2 Name, Role, Value, level A (the axe tag of the rule); related: SC 1.3.1 Info and Relationships and SC 3.3.2 Labels or Instructions, both level A.
- Status: Entwurf

### `a11y-link-name`

- Title: {count} Links ohne Text. Singular: Ein Link ohne Text
- Fact and risk: {count} Links haben keinen Text, den ein Screenreader vorlesen kann, oft sind es Symbole oder Bilder ohne Beschreibung. Wer die Seite nicht sieht, erfährt nicht, wohin diese Links führen.
- Singular variant: Ein Link hat keinen Text, den ein Screenreader vorlesen kann. Meist steckt ein Symbol oder ein Bild ohne Beschreibung dahinter. Wer die Seite nicht sieht, erfährt nicht, wohin dieser Link führt.
- Fix: Geben Sie jedem Link einen Text, der sein Ziel nennt. Bei einem Symbol, etwa für Instagram, genügt ein unsichtbarer Name wie aria-label="Instagram" oder ein Alternativtext am Bild im Link.
- Used when: axe `link-name` reports at least one violation (a link without an accessible name).
- WCAG: 2.2 SC 2.4.4 Link Purpose (In Context), level A; SC 4.1.2 Name, Role, Value, level A.
- Status: Entwurf

### `a11y-button-name`

- Title: {count} Schaltflächen ohne Text. Singular: Eine Schaltfläche ohne Text
- Fact and risk: {count} Schaltflächen haben keinen Namen, den ein Screenreader vorlesen kann. Häufig sind es Menüsymbole oder die Pfeile eines Bilderkarussells. Wer die Seite nicht sieht, erfährt nicht, was diese Schaltflächen auslösen.
- Singular variant: Eine Schaltfläche hat keinen Namen, den ein Screenreader vorlesen kann. Oft ist das ein Menüsymbol oder einer der Pfeile eines Bilderkarussells. Wer die Seite nicht sieht, erfährt nicht, was diese Schaltfläche auslöst.
- Fix: Geben Sie jeder Schaltfläche einen sichtbaren Text oder, bei reinen Symbolen, einen unsichtbaren Namen wie aria-label="Menü öffnen".
- Used when: axe `button-name` reports at least one violation (a `<button>` element without an accessible name). Input buttons and elements with role=button are checked by other axe rules (`input-button-name`, `aria-command-name`), which we do not run.
- WCAG: 2.2 SC 4.1.2 Name, Role, Value, level A.
- Status: Entwurf

### `a11y-html-has-lang`

- Title: Seitensprache nicht angegeben
- Fact and risk: Ihre Seite gibt im Quelltext keine Sprache an, das Attribut lang am html-Element ist nicht gesetzt oder leer. Screenreader lesen den Text dann in ihrer eingestellten Sprache vor; ist das eine andere Sprache als die Ihrer Seite, klingt die Aussprache oft falsch.
- Fix: Tragen Sie die Sprache am Anfang des Quelltexts ein, für eine deutsche Seite: `<html lang="de">`. In vielen Systemen geschieht das über die Spracheinstellung der Website.
- Used when: axe `html-has-lang` reports a violation (the html element has no lang attribute, or an empty one).
- WCAG: 2.2 SC 3.1.1 Language of Page, level A.
- Status: Entwurf

### `a11y-html-lang-valid`

- Title: Ungültige Seitensprache: {value}
- Fact and risk: Ihre Seite gibt als Sprache „{value}“ an, das ist kein gültiger Sprachcode. Screenreader erkennen die Sprache dann nicht sicher und lesen womöglich mit der falschen Aussprache vor.
- Fix: Tragen Sie einen gültigen Code ein, für Deutsch lang="de" oder lang="de-DE". Achten Sie auf den Bindestrich: de_DE mit Unterstrich ist kein gültiger Code.
- Used when: axe `html-lang-valid` reports a violation (lang is set but its value is not a valid language code); `{value}` is the value of the lang attribute of the html element, shortened to 40 characters. Known gap: axe also checks xml:lang, and this text does not name it; if only xml:lang is invalid, `{value}` shows the lang value.
- WCAG: 2.2 SC 3.1.1 Language of Page, level A.
- Status: Entwurf

### `a11y-manual-check`

- Title: Bitte manuell prüfen: {check}, {count} Stellen. Singular: Bitte manuell prüfen: {check}, eine Stelle
- Fact and risk: An {count} Stellen konnte die automatische Prüfung nicht entscheiden, ob eine Barriere besteht.
- Singular variant: An einer Stelle konnte die automatische Prüfung nicht entscheiden, ob eine Barriere besteht.
- Fix: Bitte prüfen Sie diese Stellen manuell. Die Beispiele unten zeigen, wo sie liegen.
- Singular variant of the fix: Bitte prüfen Sie diese Stelle manuell. Das Beispiel unten zeigt, wo sie liegt.
- Used when: axe returns "incomplete" results for one of the rules on this page other than `color-contrast` (that case uses `a11y-manual-check-contrast`); one text per check, `{count}` is the number of incomplete nodes of that check. Never counted as a violation and never changes the Prüfmaße.
- Status: Entwurf

### `a11y-manual-check-contrast`

- Title: Bitte manuell prüfen: Kontrast, {count} Stellen. Singular: Bitte manuell prüfen: Kontrast, eine Stelle
- Fact and risk: An {count} Stellen konnte die automatische Prüfung nicht entscheiden, ob der Kontrast ausreicht, zum Beispiel bei Text über einem Bild oder einem Farbverlauf. Ob dort eine Barriere besteht, wissen wir nicht.
- Singular variant of the first sentence: An einer Stelle konnte die automatische Prüfung nicht entscheiden, ob der Kontrast ausreicht, zum Beispiel bei Text über einem Bild oder einem Farbverlauf.
- Fix: Bitte prüfen Sie diese Stellen manuell. Die Beispiele unten zeigen, wo sie liegen. Bei Text über Bildern hilft oft eine einfarbige, halbtransparente Fläche hinter dem Text.
- Singular variant of the first two sentences of the fix: Bitte prüfen Sie diese Stelle manuell. Das Beispiel unten zeigt, wo sie liegt.
- Used when: axe `color-contrast` returns "incomplete" results on this page; `{count}` is the number of those nodes. Never counted as a violation and never changes the Prüfmaße.
- Status: Entwurf

### `a11y-not-checked`

- Title: Barrierefreiheit nicht geprüft
- Fact and risk: Die automatische Prüfung der Barrierefreiheit ist auf dieser Seite nicht durchgelaufen (Grund: {reason}). Über Kontrast, Bilder, Formularfelder, Links, Schaltflächen und Seitensprache können wir hier deshalb nichts sagen.
- Fix: Starten Sie später eine neue Prüfung. Bis dahin gilt für diese Punkte: bitte manuell prüfen.
- Used when: axe did not finish on the page (timeout or error), or the capture has no accessibility data because it was made without a browser, or the page shows its content in a frameset or in one iframe over almost the whole window (frames are not checked); `{reason}` is "Zeitüberschreitung", "technischer Fehler", "Schnellprüfung ohne Browser" or "Inhalt in einem Frame, den wir nicht prüfen". The analyzer gives its reason in English (for example "no accessibility data in this capture"); the renderer maps it to one of these phrases, and the report names the page (Startseite or Impressum) next to the text.
- Status: Entwurf

### `a11y-check-not-checked`

- Title: Bitte manuell prüfen: {check}
- Fact and risk: Die automatische Prüfung dieses Punkts ist auf dieser Seite nicht vollständig durchgelaufen. Ob es hier Barrieren gibt, können wir deshalb nicht sagen.
- Fix: Starten Sie später eine neue Prüfung. Bis dahin: bitte manuell prüfen.
- Used when: the axe rule of this error type threw inside axe (`ruleErrors`); axe then drops the rule's whole result, so neither violations nor undecided places of this type are shown.
- Status: Entwurf

### `a11y-no-findings`

- Title: Keiner der sechs häufigsten Fehler gefunden
- Fact and risk: Auf dieser Seite haben wir keinen der sechs geprüften Fehlertypen gefunden: Kontrast, Bilder, Formularfelder, Links, Schaltflächen und Seitensprache. Eine automatische Prüfung erfasst aber nur einen Teil der Barrierefreiheit und ist kein Nachweis, dass Ihre Seite barrierefrei ist oder die WCAG erfüllt.
- Fix: Bei diesen sechs Punkten haben wir nichts gefunden. Vieles lässt sich nur von Menschen prüfen, zum Beispiel ob alles per Tastatur bedienbar ist und ob die Texte verständlich sind.
- Optional sentence, placed directly after the first sentence of the fix: Prüfen Sie nur die Stellen, die unter „Bitte manuell prüfen“ stehen.
- Used when: all seven rules ran on the page, none threw, and they returned 0 violations; it may appear together with `a11y-manual-check` or `a11y-manual-check-contrast`, and only then the optional sentence is added. Not used when any error type is `a11y-check-not-checked`. "Häufigsten" relies on the WebAIM Million (see Sources).
- Status: Entwurf

## Security

Shared note for all header texts: they describe a common protective measure and its effect. None of them says that a law requires the header.

### `security-https-ok`

- Title: Verschlüsselt über HTTPS
- Fact and risk: Ihre Seite wird verschlüsselt über HTTPS ausgeliefert. Was Besucher sehen und eingeben, wird auf dem Weg zwischen Browser und Server verschlüsselt übertragen.
- Fix: Kein Handlungsbedarf. Achten Sie darauf, dass Ihr Zertifikat automatisch verlängert wird.
- Used when: the final address of the homepage is https:// and it loaded without a certificate error (Prüfmaße row "Verschlüsselung": erfüllt).
- Status: Entwurf

### `security-https-missing`

- Title: Seite ohne HTTPS
- Fact and risk: Ihre Seite wird ohne HTTPS ausgeliefert, also unverschlüsselt. Wer sich im selben Netz befindet, etwa in einem öffentlichen WLAN, kann Inhalte und Formulareingaben sehen oder verändern; viele Browser zeigen dazu den Hinweis „Nicht sicher“.
- Fix: Richten Sie ein SSL/TLS-Zertifikat ein. Viele Hoster bieten kostenlose Zertifikate, etwa von Let’s Encrypt, mit wenigen Klicks an. Leiten Sie danach alle Aufrufe von http:// dauerhaft auf https:// weiter.
- Used when (changed in session fix-a2): the homepage ended on http:// and the scan asked for https:// itself: the address was entered with https:// and the site sent the browser to http://, or the address was entered with http:// and one request to its https:// address was refused (nothing listens there) or answered with a redirect back to http://. Never from the final address alone, and not for a reset connection or a certificate error (then `security-https-manual`). No HSTS text is shown on such a page. Note for review: Art. 32(1)(a) GDPR names encryption as an example of a suitable measure; a sentence on this could be added after review, it is deliberately not in the draft.
- Status: Entwurf

### `security-https-manual`

- Title: Verschlüsselung: bitte manuell prüfen
- Fact and risk: Wir konnten nicht feststellen, ob Ihre Seite über HTTPS ausgeliefert wird. Das ist kein Fund, sondern eine offene Frage.
- Fix: Bitte manuell prüfen: Rufen Sie Ihre Seite mit https:// auf und achten Sie auf das Schloss in der Adresszeile.
- Used when: the scanner cannot tell whether the final page of the homepage was delivered over HTTPS; since session fix-a2 also when the address was entered with http://, the page stayed there, and the request to its https:// address gave no clear answer (an error page, no answer in time, a reset connection, a certificate the scanner does not accept), went to another host than the page ended on, or was never made (a capture saved before the fix). Not a finding. Note for review: current Chrome versions show a settings symbol instead of the lock in the address bar; Firefox and Safari still show a lock.
- Status: Entwurf

### `security-https-available`

- Title: Verschlüsselt über HTTPS erreichbar
- Fact and risk: Ihre Seite ist unter https:// verschlüsselt erreichbar. Geprüft haben wir die Adresse mit http://, so wie sie eingegeben wurde; dort antwortet Ihr Server ohne Weiterleitung auf https://.
- Fix: Kein Handlungsbedarf bei der Verschlüsselung selbst. Zur fehlenden Weiterleitung siehe den Punkt „Keine Weiterleitung von http:// auf https://“.
- Used when: the address was entered with http://, the homepage stayed on http://, and one request to its https:// address got an answer (Prüfmaße row "Verschlüsselung": erfüllt). The missing redirect is its own finding (`security-http-no-redirect`). New in session fix-a2.
- Status: Entwurf

### `security-http-redirect-ok`

- Title: Weiterleitung von http:// auf https://
- Fact and risk: Wer Ihre Adresse mit http:// aufruft, landet automatisch auf einer verschlüsselten Adresse mit https://.
- Fix: Kein Handlungsbedarf.
- Used when: the http:// address answers with redirects (at most 5) that end on any https:// address; the check does not require the target to be the same site.
- Status: Entwurf

### `security-http-no-redirect`

- Title: Keine Weiterleitung von http:// auf https://
- Fact and risk: Unter http:// antwortet Ihr Server mit einer Seite statt mit einer Weiterleitung auf https://. Wer einem alten Link mit http:// folgt, kann je nach Browser auf der unverschlüsselten Fassung landen.
- Fix: Richten Sie für alle Seiten eine dauerhafte Weiterleitung (Statuscode 301) von http:// auf https:// ein. Bei vielen Hostern ist das eine Einstellung im Kundenbereich.
- Used when: the http:// address answers with a page (status 2xx) instead of a redirect to https://, the page was read to its end or at least to the end of its head (64 KB are read), and it holds neither a refresh nor an inline script that switches the address to https. The first sentence was rewritten in session fix-a2 to state only what the server answered: a redirect that an external script makes later is not seen by the check.
- Status: Entwurf

### `security-http-redirect-in-page`

- Title: Weiterleitung auf https:// erst im Browser
- Fact and risk: Unter http:// antwortet Ihr Server mit einer Seite, die den Browser erst danach auf https:// weiterleitet (per Meta-Refresh oder Refresh-Kopfzeile). Besucher landen so auf der verschlüsselten Adresse. Der erste Aufruf läuft aber unverschlüsselt, und Programme, die solche Weiterleitungen nicht ausführen, bleiben auf der unverschlüsselten Fassung.
- Fix: Nötig ist hier nichts. Sauberer ist eine dauerhafte Weiterleitung des Servers (Statuscode 301) von http:// auf https://; bei vielen Hostern ist das eine Einstellung im Kundenbereich.
- Used when: the http:// address answers with a page (status 2xx) whose `Refresh` header or meta refresh names an https:// address. A neutral note, not a finding; it lowers no count. New in session fix-a2.
- Status: Entwurf

### `security-http-redirect-manual`

- Title: Weiterleitung auf https://: bitte manuell prüfen
- Fact and risk: Wir konnten nicht feststellen, ob Ihre Adresse mit http:// auf https:// weiterleitet (Grund: {reason}). Das ist kein Fund, sondern eine offene Frage.
- Fix: Bitte manuell prüfen: Sehen Sie in den Einstellungen Ihres Hosters nach oder fragen Sie ihn, ob eine Weiterleitung auf https:// eingerichtet ist. Ein Test im eigenen Browser sagt wenig, weil manche Browser von sich aus auf https:// wechseln.
- Used when: the http:// check gives no clear answer; `{reason}` is one of "keine Antwort innerhalb von 10 Sekunden", "Fehlerseite mit Status {status}", "mehr als 5 Weiterleitungen", "Weiterleitung auf eine Adresse, die wir aus Sicherheitsgründen nicht aufrufen", "Weiterleitung ohne Zieladresse", and since session fix-a2 "die Seite unter http:// enthält ein Skript, das die Adresse auf https:// umstellen kann; ob es das tut, zeigt nur ein Browser" "die Seite unter http:// leitet auf eine weitere Adresse mit http:// weiter, die wir nicht geprüft haben" and "die Seite unter http:// wurde nicht vollständig übertragen oder ihr Kopfbereich ist länger als der geprüfte Anfang". Since session fix-a6 the report carries `params.reason` and `params.status`; the phrases by code: `timeout` "keine Antwort innerhalb von 10 Sekunden", `http-error` "Fehlerseite mit Status {status}", `too-many-redirects` "mehr als 5 Weiterleitungen", `not-allowed` "Weiterleitung auf eine Adresse, die wir aus Sicherheitsgründen nicht aufrufen", `no-location` "Weiterleitung ohne Zieladresse", `script-may-redirect`, `refresh-to-http` and `page-not-read` the three phrases of fix-a2 above, new `final-http` "die Adresse mit http:// leitet auf https:// weiter, die Seite endete im Browser aber wieder unter http://", `unknown` "das Ergebnis der Prüfung war nicht eindeutig".
- Status: Entwurf

### `security-http-unavailable`

- Title: Unter http:// nicht erreichbar
- Fact and risk: Unter http:// haben wir von Ihrem Server keine Antwort bekommen; die Verbindung wurde abgelehnt oder abgebrochen. Nimmt Ihr Server unter http:// tatsächlich keine Verbindungen an, ist das keine Schwachstelle: Unverschlüsselt lässt sich Ihre Seite dann gar nicht aufrufen.
- Fix: Nötig ist hier nichts. Wenn Besucher mit alten http://-Links nicht auf einer Fehlermeldung landen sollen, können Sie eine Weiterleitung auf https:// einrichten.
- Used when: the connection to port 80 is refused or broken off while https:// works. A neutral note, not a finding; it lowers no count.
- Status: Entwurf

### `security-header-hsts-missing`

- Title: Strict-Transport-Security nicht gesetzt
- Fact and risk: Ihre Seite wird ohne den Header Strict-Transport-Security (HSTS) ausgeliefert. Mit ihm merkt sich der Browser, Ihre Seite nur noch über HTTPS aufzurufen; ohne ihn kann jemand im selben Netz, etwa in einem öffentlichen WLAN, einen unverschlüsselten Aufruf über http:// abfangen und umlenken.
- Fix: Senden Sie den Header mit jeder HTTPS-Antwort, zum Beispiel Strict-Transport-Security: max-age=31536000 (ein Jahr); über http:// gesendet, beachtet ihn der Browser nicht. Wenn Sie unsicher sind, beginnen Sie mit einer kurzen Laufzeit, etwa max-age=86400 (ein Tag), und erhöhen Sie sie später. Den Zusatz includeSubDomains setzen Sie nur, wenn alle Subdomains HTTPS haben.
- Used when: the page is delivered over HTTPS without the header. On a page without HTTPS no HSTS text is shown, only `security-https-missing`, because HSTS needs HTTPS first.
- Status: Entwurf

### `security-header-hsts-invalid`

- Title: Strict-Transport-Security ohne Wirkung
- Fact and risk: Ihre Seite sendet den Header Strict-Transport-Security mit max-age=0. Damit schaltet sie den Schutz ausdrücklich ab.
- Fix: Senden Sie den Header in der HTTPS-Antwort mit einer Laufzeit in Sekunden, zum Beispiel max-age=31536000 für ein Jahr.
- Used when: the page is delivered over HTTPS and the header has max-age=0, and only then. On a page without HTTPS no HSTS text is shown. A short but positive max-age is valid and is not reported.
- Status: Entwurf

### `security-header-hsts-no-max-age`

- Title: Strict-Transport-Security ohne gültige Laufzeit
- Fact and risk: Im Header Strict-Transport-Security steht keine gültige Angabe max-age: „{value}“. Ohne sie wirkt der Header nicht.
- Fix: Ergänzen Sie eine Laufzeit in Sekunden in der Form max-age=Zahl, zum Beispiel Strict-Transport-Security: max-age=31536000 für ein Jahr.
- Used when: the page is delivered over HTTPS and the header is present, but max-age is missing or not a whole number (RFC 6797 requires max-age); `{value}` is the first header value. On a page without HTTPS no HSTS text is shown.
- Status: Entwurf

### `security-header-csp-missing`

- Title: Content-Security-Policy nicht gesetzt
- Fact and risk: Ihre Seite wird ohne den Header Content-Security-Policy ausgeliefert. Mit ihm legen Sie fest, aus welchen Quellen der Browser Skripte und andere Inhalte laden darf; ohne ihn gibt es diese Grenze nicht, auch nicht für fremden Code, der etwa über eine Sicherheitslücke in einem Plugin Ihres Systems in die Seite gelangt.
- Fix: Legen Sie eine Richtlinie an, die nur die Quellen erlaubt, die Ihre Seite wirklich nutzt. Testen Sie sie zuerst als Content-Security-Policy-Report-Only, dann sehen Sie, was blockiert würde, ohne dass etwas kaputtgeht.
- Used when: there is neither a Content-Security-Policy header nor a meta element with it, and no Report-Only header (that case uses `security-header-csp-report-only`).
- Status: Entwurf

### `security-header-csp-invalid`

- Title: Content-Security-Policy mit Fehlern
- Fact and risk: Ihre Seite legt eine Content-Security-Policy fest, aber diese Teile verstehen aktuelle Browser nicht: „{value}“. Sie werden ignoriert und schützen daher nicht.
- Fix: Prüfen Sie die Schreibweise, zum Beispiel script-src statt script-scr, und trennen Sie die Anweisungen mit Semikolon. Die Konsole in den Entwicklerwerkzeugen des Browsers zeigt, was er nicht versteht.
- Used when: since session fix-a6 for a policy (header or meta) without any directive, only separators such as ";" (`{value}` is the value as received); not yet for directives or source values that browsers do not recognise. An empty value counts as missing.
- Status: Entwurf

### `security-header-csp-report-only`

- Title: Content-Security-Policy nur im Testmodus
- Fact and risk: Ihre Seite sendet nur den Header Content-Security-Policy-Report-Only. Damit meldet der Browser, was er blockieren würde, blockiert aber nichts.
- Fix: Wenn die Meldungen keine Probleme mehr zeigen, senden Sie dieselbe Richtlinie als Content-Security-Policy. Den Testmodus können Sie für spätere Änderungen daneben behalten.
- Used when: only Content-Security-Policy-Report-Only is set and no enforcing policy (header or meta); counts as not present in the Prüfmaße.
- Status: Entwurf

### `security-header-csp-manual`

- Title: Content-Security-Policy: bitte manuell prüfen
- Fact and risk: Ihre Seite sendet keinen Header Content-Security-Policy. Ob die Regeln stattdessen in einem meta-Element der Seite stehen, konnten wir diesmal nicht lesen.
- Fix: Bitte manuell prüfen: Suchen Sie im Quelltext der Startseite nach `<meta http-equiv="Content-Security-Policy"`.
- Used when: no CSP header and the page's meta tags were not read (no page snapshot, or a capture made before A3); counts neither as present nor as missing.
- Status: Entwurf

### `security-header-csp-meta`

- Title: Content-Security-Policy im Quelltext statt im Header
- Fact and risk: Ihre Seite legt die Content-Security-Policy mit einem meta-Element im Quelltext fest, nicht als HTTP-Header. Das werten wir als vorhanden; einige Anweisungen wie frame-ancestors wirken auf diesem Weg allerdings nicht.
- Fix: Wenn Ihr Hoster es erlaubt, senden Sie die Richtlinie als HTTP-Header. Sonst setzen Sie das meta-Element möglichst weit oben in den head, denn es gilt erst ab seiner Stelle.
- Used when: `<meta http-equiv="Content-Security-Policy">` is found and the header is not set; counts as present, shown as a hint, not as a finding.
- Status: Entwurf

### `security-header-xcto-missing`

- Title: X-Content-Type-Options nicht gesetzt
- Fact and risk: Ihre Seite wird ohne den Header X-Content-Type-Options ausgeliefert. Ohne ihn darf der Browser bei manchen Dateien selbst raten, welcher Typ es ist, statt der Angabe Ihres Servers zu folgen; das kann Angriffe erleichtern, bei denen eine Datei als Skript ausgeführt wird.
- Fix: Senden Sie den Header X-Content-Type-Options: nosniff. Er stört nichts, solange Ihr Server Skripte und Stylesheets mit dem richtigen Typ ausliefert.
- Used when: the main document response has no X-Content-Type-Options header.
- Status: Entwurf

### `security-header-xcto-invalid`

- Title: X-Content-Type-Options mit falschem Wert
- Fact and risk: Ihre Seite sendet den Header X-Content-Type-Options mit dem Wert „{value}“. Der Browser kennt nur den Wert nosniff und beachtet den Header sonst nicht.
- Fix: Setzen Sie den Wert genau auf nosniff: X-Content-Type-Options: nosniff.
- Used when: the header is present but its first value is not "nosniff" (compared without regard to case).
- Status: Entwurf

### `security-header-referrer-policy-missing`

- Title: Referrer-Policy nicht gesetzt
- Fact and risk: Ihre Seite wird ohne den Header Referrer-Policy ausgeliefert, der regelt, wie viel von Ihrer Adresse andere Server beim Laden von Inhalten oder beim Klick auf einen Link erfahren. Aktuelle Browser nutzen ohne ihn die sparsame Voreinstellung strict-origin-when-cross-origin: Fremde Server sehen höchstens Ihre Domain, nicht die einzelne Seite. Das Risiko ist daher gering.
- Fix: Setzen Sie den Header trotzdem ausdrücklich, zum Beispiel Referrer-Policy: strict-origin-when-cross-origin. Dann hängt das Verhalten nicht von der Voreinstellung des einzelnen Browsers ab.
- Used when: neither the header nor a `<meta name="referrer">` with a recognised value is set; low priority.
- Status: Entwurf

### `security-header-referrer-policy-invalid`

- Title: Referrer-Policy mit unbekanntem Wert
- Fact and risk: Ihre Seite sendet den Header Referrer-Policy mit dem Wert „{value}“, den der Browser nicht kennt. Er ignoriert diesen Wert. Ist auch kein meta-Element gesetzt, nutzt er seine Voreinstellung, in aktuellen Browsern strict-origin-when-cross-origin. Das Risiko ist gering.
- Fix: Verwenden Sie einen der festgelegten Werte, zum Beispiel strict-origin-when-cross-origin oder no-referrer. Im Header dürfen mehrere Werte mit Komma getrennt stehen; der Browser nimmt den letzten, den er kennt.
- Used when: the header contains no value that browsers recognise and there is no meta element with a recognised value; low priority.
- Status: Entwurf

### `security-header-referrer-policy-manual`

- Title: Referrer-Policy: bitte manuell prüfen
- Fact and risk: Ihre Seite sendet keinen verwendbaren Header Referrer-Policy. Ob die Regel stattdessen in einem meta-Element der Seite steht, konnten wir diesmal nicht lesen.
- Fix: Bitte manuell prüfen: Suchen Sie im Quelltext der Startseite nach `<meta name="referrer"`.
- Used when: no Referrer-Policy header with a known value and the page's meta tags were not read; counts neither as present nor as missing.
- Status: Entwurf

### `security-header-referrer-policy-meta`

- Title: Referrer-Policy im Quelltext statt im Header
- Fact and risk: Ihre Seite legt die Referrer-Policy mit einem meta-Element im Quelltext fest, nicht als HTTP-Header. Das werten wir als vorhanden, der Browser beachtet beide Wege.
- Fix: Kein Handlungsbedarf. Wenn Sie später auch den Header setzen, verwenden Sie denselben Wert, damit sich beide Angaben nicht widersprechen.
- Used when: `<meta name="referrer">` with a recognised value is found and the header is not set or has no recognised value; counts as present, shown as a hint. Recognised in meta are the header values and the old values never, default, always and origin-when-crossorigin, which the HTML standard still accepts there.
- Status: Entwurf

### `security-header-permissions-policy-missing`

- Title: Permissions-Policy nicht gesetzt
- Fact and risk: Ihre Seite wird ohne den Header Permissions-Policy ausgeliefert, mit dem Sie Browserfunktionen wie Kamera, Mikrofon oder Standort für Ihre Seite und eingebettete Inhalte abschalten können. Der Header wirkt in Chrome, Edge und anderen Chromium-Browsern. Ohne ihn gelten die Voreinstellungen des Browsers; für diese drei Funktionen fragt er den Besucher ohnehin um Erlaubnis, der Header ist eine zusätzliche Absicherung.
- Fix: Senden Sie den Header und schalten Sie ab, was Ihre Seite nicht nutzt, zum Beispiel Permissions-Policy: camera=(), microphone=(), geolocation=().
- Used when: neither Permissions-Policy nor Feature-Policy is set (only Feature-Policy uses `security-header-permissions-policy-legacy`); low priority.
- Status: Entwurf

### `security-header-permissions-policy-invalid`

- Title: Permissions-Policy fehlerhaft geschrieben
- Fact and risk: Ihre Seite sendet den Header Permissions-Policy, aber nicht in der Schreibweise, die der Browser erwartet: „{value}“. Der Browser ignoriert den Header dann ganz oder teilweise.
- Fix: Schreiben Sie jede Funktion in der Form Name=Wert, zum Beispiel camera=() für „nirgends erlaubt“, geolocation=(self) für „nur Ihre eigene Seite“ oder fullscreen=* für „überall erlaubt“, und trennen Sie die Einträge mit Komma.
- Used when: the value does not parse as a structured field, so Chromium drops the whole header (semicolons instead of commas, single-quoted 'self', old Feature-Policy syntax such as `camera 'none'`, no '='), or it names only retired features such as `interest-cohort` (the old FLoC opt-out), which restrict nothing.
- Status: Entwurf

### `security-header-permissions-policy-legacy`

- Title: Nur der veraltete Header Feature-Policy
- Fact and risk: Ihre Seite sendet nur den älteren Header Feature-Policy. Er wurde in Permissions-Policy umbenannt und gilt als veraltet; verlassen Sie sich nicht darauf, dass Browser ihn weiter beachten.
- Fix: Senden Sie stattdessen Permissions-Policy. Die Schreibweise ist neu: Aus camera 'none' wird camera=().
- Used when: Feature-Policy is set and Permissions-Policy is not. Whether it counts as present in the Prüfmaße is decided in the analyzer; the text works either way.
- Status: Entwurf

## Mandatory information

Written in session A5 (22.11.2026) after Fedor's answers to the questions of A4 (`docs/decisions.md`). How the report shows them is decided in B3. Like every text in this file, they are drafts.

### `legal-impressum-no-link`

- Title: Impressum-Link nicht gefunden, bitte manuell prüfen (Fedor's wording, 22.11.2026)
- Fact and risk: Auf der Startseite haben wir keinen Link gefunden, der zum Impressum führt. Er kann in einem Menü stecken, das sich erst nach einem Klick öffnet, und unsere Prüfung klickt nichts an. Fehlt der Link wirklich, finden Besucher die Pflichtangaben zum Anbieter nicht, und das kann abgemahnt werden.
- Fix: Setzen Sie einen Link mit dem Text „Impressum“ in den Fußbereich jeder Seite, so dass er ohne weiteren Klick sichtbar ist.
- Used when: `analyzeLegal` gives the Impressum state `no-link` (no link on the homepage whose text or address names the Impressum). This is the only text of the mandatory information with a risk (product rule 3); every field that was not found stays "nicht gefunden, bitte manuell prüfen" without a risk.
- Status: Entwurf

### `legal-accessibility-statement-uncertain`

- Title: Link gefunden, bitte prüfen, ob es die Erklärung ist (Fedor's wording, 22.11.2026)
- Fact and risk: Auf Ihrer Seite gibt es einen Link zum Thema Barrierefreiheit. Ob er zu einer Erklärung zur Barrierefreiheit führt oder zum Beispiel zu einer Leistungsseite, können wir automatisch nicht sicher sagen.
- Fix: Öffnen Sie den Link und prüfen Sie, ob dort die Erklärung zur Barrierefreiheit steht. Wenn nicht und Ihr Angebot unter das BFSG fällt, verlinken Sie die Erklärung an derselben Stelle.
- Used when: the accessibility statement link has `certain: false` (a link that names only the topic, for example "Barrierefreiheit" or "Digitale Barrierefreiheit"). Never shown as "Erklärung vorhanden". Whether the BFSG applies is the visitor's question (BFSG scheme of the design).
- Status: Entwurf

## Unsure results of the scan (session fix-a1)

Written in session fix-a1 (23.11.2026) for three results the report gives when the scan itself is unsure. Like every text in this file, they are drafts; the look is decided in B2 to B4.

### `report-page-almost-empty`

- Text: Die Seite hat bei unserem Besuch fast keinen Inhalt gezeigt. Möglicherweise hat ein Schutz vor automatischen Zugriffen unsere Prüfung nicht durchgelassen. Was wir gesehen haben, kann zu diesem Schutz gehören und nicht zu Ihrer Website. Deshalb zeigen wir keine Funde, sondern nur Punkte, die Sie bitte manuell prüfen.
- Used when: the report is `complete`, but the page showed at most 1 500 characters of text, 3 links and 15 requests and linked to no Impressum and no Datenschutzerklärung. Such a report has no findings and no hints, and every Prüfmaß that was checked says "bitte manuell prüfen" (session fix-a2; the third and fourth sentence were rewritten then).
- Status: Entwurf

### `third-party-frame-unknown`

- Title: {service}: Herkunft der Anfrage unklar, bitte manuell prüfen
- Fact: Während unseres Besuchs ging eine Anfrage an {service} ({provider}). Wir konnten nicht feststellen, ob Ihre Seite selbst sie ausgelöst hat oder ein eingebetteter Inhalt eines anderen Anbieters, zum Beispiel ein Formular oder ein Video.
- Fix: Prüfen Sie, ob Sie {service} selbst einbinden. Wenn nicht, gehört die Anfrage zu einem eingebetteten Inhalt.
- Used when: a service that would be a finding by its risk class was seen only in requests whose document the capture does not know. A hint without a risk.
- Status: Entwurf

### `legal-impressum-no-link-empty-page`

- Title: Impressum-Link nicht gefunden, bitte manuell prüfen
- Fact: Die Seite hat bei unserem Besuch fast keinen Inhalt gezeigt, auch keinen Link zum Impressum. Das sagt nichts darüber aus, ob der Link auf Ihrer Website vorhanden ist.
- Fix: Öffnen Sie Ihre Startseite in einem Browser und prüfen Sie, ob der Link „Impressum“ ohne weiteren Klick sichtbar ist.
- Used when: the Impressum state is `no-link` on a page with the notice `report-page-almost-empty` (or its quick-check variant). Without a risk, unlike `legal-impressum-no-link`.
- Status: Entwurf

## Quick check (session fix-a2)

Written in session fix-a2 (23.11.2026). Like every text in this file, a draft.

### `legal-impressum-no-link-quick`

- Title: Impressum-Link im HTML-Quelltext nicht gefunden, bitte manuell prüfen
- Fact: Die Schnellprüfung liest nur den HTML-Quelltext Ihrer Startseite, ohne Browser. Darin steht kein Link zum Impressum. Baut erst ein Skript das Menü oder die Fußzeile im Browser auf, kann die Schnellprüfung den Link nicht sehen. Das sagt deshalb nichts darüber aus, ob der Link auf Ihrer Website vorhanden ist.
- Fix: Bitte manuell prüfen: Öffnen Sie Ihre Startseite in einem Browser und sehen Sie nach, ob der Link „Impressum“ ohne weiteren Klick sichtbar ist. Die vollständige Prüfung mit Browser ist morgen wieder möglich.
- Used when: the report is a quick check (`state: quick`) and the HTML source of the homepage holds no link to an Impressum. A manual check without a risk, never in "Drei Dinge", unlike `legal-impressum-no-link` of the full check.
- Status: Entwurf

## Legal links (session fix-a3)

Written in session fix-a3 (24.11.2026). Like every text in this file, a draft.

### `legal-datenschutz-uncertain`

- Title: Link zum Datenschutz gefunden, bitte prüfen, ob er zu Ihrer Datenschutzerklärung führt
- Fact, reason `other-site`: Auf Ihrer Startseite führt ein Link mit dem Wort „Datenschutz“ auf eine andere Website. Das kann Ihre eigene Datenschutzerklärung sein, die an anderer Stelle liegt, oder die Datenschutzhinweise eines Dienstes, den Sie einbinden. Einen Link zu einer Datenschutzerklärung auf Ihrer eigenen Website haben wir nicht gefunden.
- Fact, reason `same-page`: Auf Ihrer Startseite führt ein Link mit dem Wort „Datenschutz“ zu einer Stelle derselben Seite. Das kann ein Abschnitt mit Ihrer Datenschutzerklärung sein oder die Schaltfläche, die die Cookie-Einstellungen öffnet. Einen Link zu einer eigenen Seite mit der Datenschutzerklärung haben wir nicht gefunden.
- Fix: Bitte manuell prüfen: Öffnen Sie den Link. Steht dort die Datenschutzerklärung Ihrer Website, ist nichts zu tun. Wenn nicht, verlinken Sie Ihre Datenschutzerklärung gut sichtbar, zum Beispiel in der Fußzeile.
- Used when: the only link the scan finds for the Datenschutzerklärung leads to another registrable domain (`params.reason` `other-site`) or is an anchor of the homepage itself (`same-page`). A manual check without a risk. The report then shows no `datenschutzLink`. New in session fix-a3 (review finding 14).
- Status: Entwurf

## Limits of the scan (session fix-a4)

German drafts for what the report says when a limit of the scan was reached. All of them are drafts.

### `report-failed` with `reason: page-limit`

- Title: Prüfung abgebrochen: Die Seite ist größer, als die Prüfung aufzeichnet
- Fact: Ihre Startseite hat während des Besuchs mehr als 2 000 Anfragen gestellt oder mehr Daten geliefert, als die Prüfung aufzeichnet. Wir haben den Besuch an dieser Grenze beendet. Aus einem Teil der Seite ziehen wir keine Schlüsse, deshalb zeigt dieser Bericht keine Funde.
- Fix: Bitte manuell prüfen. Eine gewöhnliche Startseite stellt einige Dutzend bis einige Hundert Anfragen. Lädt Ihre Seite ständig nach, zum Beispiel durch ein Skript in einer Schleife, hilft ein Blick in die Netzwerkanalyse des Browsers.
- Used when: the notice `report-failed` has `params.reason` `page-limit` (`failure.reason` is `page-limit` too): more than 2,000 requests, more than 500,000 characters of request addresses, or a capture larger than 2 MB.
- Status: Entwurf

### `legal-impressum-no-link-links-cut`

- Title: Impressum-Link nicht gefunden, bitte manuell prüfen
- Fact: Die Prüfung hat nicht alle Links Ihrer Startseite gelesen: Die Seite hat mehr Links, als die Prüfung liest, oder einzelne Links haben eine ungewöhnlich lange Adresse. Unter den gelesenen Links ist kein Link zum Impressum. Er kann unter den übrigen sein.
- Fix: Bitte manuell prüfen: Ist der Link „Impressum“ auf Ihrer Startseite ohne weiteren Klick sichtbar?
- Used when: no Impressum link was found and `truncated.page` contains `homepage-links`. A manual check without a risk, never in "Drei Dinge".
- Status: Entwurf

### `security-header-too-long`

- Title: Header gesendet, Wert zu lang für die Prüfung, bitte manuell prüfen
- Fact: Ihr Server sendet diesen Header, sein Wert ist aber länger als 16 000 Zeichen. Einen so langen Wert wertet die Prüfung nicht aus. Der Header zählt deshalb weder als vorhanden noch als fehlend.
- Fix: Bitte manuell prüfen, ob der Wert so gewollt ist. Übliche Werte dieses Headers sind wenige Zeilen lang.
- Used when: a security header (or its older form) is named in the capture's `headersCut`; the header row has the status `manual`, and `truncated.page` contains `headers`.
- Status: Entwurf

### `section-not-analysed`

- Title: Dieser Teil der Prüfung konnte nicht ausgewertet werden
- Fact: Bei der Auswertung dieses Teils ist bei uns ein Fehler aufgetreten. Die übrigen Teile des Berichts sind davon nicht betroffen.
- Fix: Starten Sie die Prüfung später noch einmal.
- Used when: an analysis threw (`sections.<part>` is `not-checked` with the reason `analyzer-error`); `params.section` names the part.
- Status: Entwurf

### `report-truncated-findings`, `report-truncated-services`

- Text (findings): Die Liste zeigt die wichtigsten {shown} von {total} Einträgen.
- Text (services): Die Stückliste zeigt {shown} von {total} Diensten.
- Used when: `truncated.findings` or `truncated.services` is true; `total` comes from `counts`.
- Status: Entwurf

### `report-truncated-page`

- Text (`homepage-text`): Die Startseite hat mehr Text, als die Prüfung liest (100.000 Zeichen). Der Rest wurde nicht gelesen.
- Text (`homepage-links`): Die Startseite hat Links, die die Prüfung nicht gelesen hat (mehr als 1.500 Links oder ungewöhnlich lange Adressen).
- Text (`impressum-text`): Das Impressum hat mehr Text, als die Prüfung liest (100.000 Zeichen). Der Rest wurde nicht gelesen.
- Text (`impressum-links`): Das Impressum hat Links, die die Prüfung nicht gelesen hat.
- Text (`headers`): Ein Header der Startseite hat einen Wert, der für die Prüfung zu lang ist. Er wurde nicht ausgewertet.
- Used when: `truncated.page` names the part.
- Status: Entwurf

## Session fix-a6

### `security-header-referrer-policy-weak`

- Title: Referrer-Policy schwächer als die Voreinstellung
- Fact and risk: Ihre Seite legt die Referrer-Policy „{value}“ fest. Damit erfahren andere Server beim Laden von Inhalten und beim Klick auf einen Link die vollständige Adresse der Seite, mehr als mit der Voreinstellung aktueller Browser (strict-origin-when-cross-origin), bei der sie höchstens Ihre Domain sehen. Wir werten den Header deshalb nicht als vorhanden. Das Risiko ist gering.
- Fix: Setzen Sie Referrer-Policy: strict-origin-when-cross-origin oder einen strengeren Wert wie same-origin oder no-referrer. Prüfen Sie auch ein meta-Element name="referrer" im Quelltext: Es gilt nach dem Header.
- Used when: the effective policy (the last known token of the header, or a meta element with a known value, which is applied after the header) is `unsafe-url` (also the old meta value `always`) or `no-referrer-when-downgrade`; does not count in "{n} von 5"; low priority.
- Status: Entwurf

### `security-header-permissions-policy-open`

- Title: Permissions-Policy erlaubt alles
- Fact and risk: Ihre Seite sendet den Header Permissions-Policy, erlaubt darin aber jede genannte Funktion für jede Herkunft: „{value}“. So schränkt der Header nichts ein. Wir werten ihn deshalb nicht als vorhanden.
- Fix: Schalten Sie ab, was Ihre Seite nicht nutzt, zum Beispiel Permissions-Policy: camera=(), microphone=(), geolocation=(). Erlauben Sie eine Funktion nur dort, wo sie gebraucht wird, etwa geolocation=(self).
- Used when: every feature of the header that browsers still know has an allowlist with `*` (`camera=*` or `camera=(*)`); does not count in "{n} von 5".
- Status: Entwurf

### `security-header-hsts-duplicate`

- Title: Strict-Transport-Security mit doppelter Angabe
- Fact and risk: Im Header Strict-Transport-Security steht eine Angabe zweimal: „{value}“. Browser ignorieren einen solchen Header ganz, der Schutz wirkt also nicht.
- Fix: Nennen Sie jede Angabe nur einmal, zum Beispiel Strict-Transport-Security: max-age=31536000; includeSubDomains.
- Used when: the page is delivered over HTTPS and the first header value repeats a directive (RFC 6797 allows each only once); does not count in "{n} von 5".
- Status: Entwurf

### `a11y-frame-not-checked`

- Title: Inhalt im Frame nicht geprüft
- Fact and risk: Ein eingebetteter Bereich (iframe) nimmt {share} % des ersten Bildschirms Ihrer Startseite ein. Was darin angezeigt wird, haben wir nicht geprüft; die Prüfung der Barrierefreiheit gilt nur für den Rest der Seite.
- Fix: Bitte manuell prüfen: Öffnen Sie die Adresse des eingebetteten Bereichs direkt oder prüfen Sie ihn mit einem Werkzeug wie WAVE oder Lighthouse. Stammt er von einem Anbieter (Buchung, Karte, Shop), fragen Sie dort nach seiner Barrierefreiheit.
- Used when: the largest iframe covers at least half of the first screen (`a11y:frame-content`); the rows "Kleinster Textkontrast" and "Bilder mit Beschreibung" are then "bitte manuell prüfen" instead of "erfüllt".
- Status: Entwurf

### `report-page-still-loading`

- Title: (a line of the head, no title)
- Text: Ihre Startseite lud nach 15 Sekunden noch weitere Inhalte. Der Bericht zeigt, was bis dahin geladen war; später geladene Inhalte und Dienste sind nicht enthalten.
- Used when: `scan.stopReason` is `max-wait` on a `complete` report.
- Status: Entwurf

### Reason `not-html` of `report-failed`

- Phrase: "Unter der Adresse liegt keine Webseite, sondern eine Datei (zum Beispiel PDF, Bild oder Daten)."
- Used when: `failure.reason` is `not-html` (the main document has a content type other than HTML); the text `report-failed` itself is written in B3.
- Status: Entwurf

## Session B2 part 1

### Title of the scan screen

- Text: Prüfung läuft, Website-Check DE
- Used when: the `<title>` of the scan screen (in part 1 only on the example page of the checks, `/pruefung/beispiel`). The reference has "Prüfung läuft, Bauplan", where "Bauplan" is the name of the design; the home page has "Website-Check DE". Since part 2 also the title of the real scan screen `/pruefung?id=…`.
- Status: Entwurf

## Session B2 part 2

All texts of the real scan screen and of the form live in `web/lib/scan-texts.ts`. Texts marked "final" there are those of `design/reference/pruefung.html`; everything below is a draft. Values of the scanned site or of the visitor (the address, unknown service names, the place of the Impressum) are never part of a template: the page shows them as text of their own in `<bdi>`.

### Heading before the address is known

- Text: Ihre Website wird nachgemessen
- Used when: the scan screen has loaded but neither the form nor the API has named the address yet (a fraction of a second, or a link opened in a new tab until the first answer). The reference: "{domain} wird nachgemessen".
- Status: Entwurf

### Rows of the "Messprotokoll" while they wait for the report

- Texts, in the order of the rows: Seite aufrufen · Anfragen aufzeichnen · Einwilligungsbanner suchen · Fremde Dienste vor der Einwilligung prüfen · Impressum suchen · Pflichtangaben lesen · Barrierefreiheit prüfen · Verschlüsselung und Sicherheits-Header lesen
- Used when: the scan waits in the queue or runs; the rows name what the scan does, never a result, no number (Fedor, B2 part 2, answer 1). Shown dimmed at a contrast of at least 4.5:1, without a tick. A row whose part the report did not check stays like this after the report (part 3 gives it a state).
- Status: Entwurf

### Rows with the report: variants not in the reference

- "1 Anfrage aufgezeichnet" (singular of "{n} Anfragen aufgezeichnet"); "Anfragen aufgezeichnet" without a number for a report made before the count existed.
- "keine an fremde Server" (for "davon {n} an fremde Server" with 0); "davon 1 an einen fremden Server" (with 1).
- "Kein Einwilligungsbanner erkannt" (no banner seen; never a finding by itself).
- "1 fremder Dienst vor der Einwilligung" (singular); "Keine Funde bei fremden Diensten" (no service is a finding; tick instead of "!"; requests to third parties such as public CDNs may still be counted in the row above); after three names "und 1 weiterer" or "und {n} weitere".
- "Impressum-Link nicht gefunden" with the line "bitte manuell prüfen" (red "!", the manual check with a high risk; wording as `legal-impressum-no-link`).
- "USt-IdNr." as the fourth name in the line of "Pflichtangaben gelesen" (the reference lists "Anschrift, E-Mail, Handelsregister"); "keine gefunden, bitte manuell prüfen" when no field was found.
- Status: Entwurf

### Summary under "Fertig. Ihr Bericht ist gezeichnet."

- Pattern (final in the reference for 7 and 3): "{n} Funde, davon {p} vorrangig. Zu jedem gibt es eine Anleitung für {System}."
- Drafts: "1 Fund" (singular); "Keine Funde."; ", davon {p} vorrangig" left out when no priority is a finding; "1 Punkt bitte manuell prüfen." or "{m} Punkte bitte manuell prüfen." when the report has manual checks; "Dazu gibt es eine Anleitung für {System}." for one finding. The sentence about the instructions only when the system is known and every finding names its instructions (B4 writes them). Since session C7: "Zu jedem …" only when every finding has steps of its own for the detected system; when only some have, "Zu {k} der {n} Funde gibt es eine Anleitung für {System}." ("Zu einem der {n} Funde …" for one); when none has (Jimdo, Shopware 5, a service without steps by system), no sentence.
- "Der Bericht zeigt, was wir prüfen konnten." for a report that is not a complete check (quick check, blocked, refused, failed, almost empty page) until part 3 builds those states.
- Status: Entwurf

### Text description of the drawing (aria-label)

- While waiting: Der Plotter zeichnet die Startseite, die wir prüfen.
- With the report (B2 part 3, Fedor's answer 1): "Der Plotter zeichnet die geprüfte Startseite." when no priority has a place on the drawing; otherwise "Der Plotter zeichnet die geprüfte Startseite und markiert rot, wo vorrangige Punkte liegen: {Liste}.", where each placed priority is "Punkt {n} in Feld {Feld}" (its measured field, B2, A2 or A3) or "Punkt {n} im Quelltext" (a request made by the page's own code, or the language of the page), joined by ", " and " und ". A priority without a place is not named. The reference names the parts of the drawing ("Überschrift, Quelltext am Seitenende und Unterzeile"); the real text names the field, because the drawing is a sketch, not the visitor's page.
- Status: Entwurf

### Status line (role="status")

- In the queue: "Ihre Prüfung wartet: Platz {n} in der Warteschlange." (without a known place: "Ihre Prüfung wartet in der Warteschlange.")
- Running: "Die Messung läuft."
- Ready: "Die Messung ist fertig. Der Bericht ist bereit."
- Used when: the status region of the scan screen; a text only when the state changes (Fedor, B2 part 2, answer 3). Visible under the lead text in the cyan of "Startseite und Impressum".
- Status: Entwurf

### Temporary messages of part 2

- Removed in part 3 (24.11.2026): "Das hat nicht geklappt. Bitte versuchen Sie es später noch einmal." (scan screen) and "Das hat nicht geklappt. Bitte prüfen Sie die Adresse und versuchen Sie es noch einmal." (form). The states of part 3 below replace them.
- Status: ersetzt

## Session B2 part 3

The states that the design does not show, built only from elements of the reference (Fedor, B2 part 3). All texts live in `web/lib/scan-texts.ts`; every one of them is a draft. Each state opens at an address of its own in `npm run preview:examples`: the scan screen at `/pruefung/beispiel/<state>`, the form at `/beispiel/formular/<state>`. "Keine Funde bei fremden Diensten" (part 2) stays a draft (Fedor, B2 part 3, answer 3).

### Form of the home page: a refused start

Shown under "Website prüfen" in the light red of the marks, in a region with `role="alert"` that is there from the first paint and tied to the field (`aria-describedby`; `aria-invalid` only when the address is the problem); the focus goes back to the field. `{wann}` is the moment of `Retry-After`, rounded up to the next full minute, in the visitor's own time: "ab 14:25 Uhr" (today), "morgen ab 01:00 Uhr", "am 27.11. ab 14:04 Uhr"; "später" when the answer names no time.

- Empty field: Bitte geben Sie die Adresse Ihrer Website ein, zum Beispiel ihre-website.de.
- 400 `invalid-address`: Das ist keine Webadresse, die wir prüfen können. Bitte geben Sie sie so ein: ihre-website.de.
- 400 `address-not-found`: Zu dieser Adresse finden wir keinen Server. Bitte prüfen Sie die Schreibweise.
- 400 `address-not-allowed`, by its rule: `scheme` "Wir prüfen nur Adressen, die mit http:// oder https:// beginnen."; `credentials` "Bitte geben Sie die Adresse ohne Benutzernamen und Passwort ein."; `port` "Wir prüfen nur Websites auf den üblichen Ports. Bitte geben Sie die Adresse ohne Portnummer ein."; `host-name` "Diese Adresse ist nicht öffentlich erreichbar. Wir prüfen nur öffentliche Websites."; `address` "Diese Adresse führt zu keinem öffentlichen Server. Wir prüfen nur öffentliche Websites."; any other "Diese Adresse können wir nicht prüfen. Wir prüfen nur öffentliche Websites."
- 429 `rate-limited`, `limit` `hour`: Sie haben in dieser Stunde so viele Prüfungen gestartet, wie wir einem Besucher erlauben. Die nächste ist {wann} möglich.
- 429 `rate-limited`, `limit` `day`: Sie haben heute so viele Prüfungen gestartet, wie wir einem Besucher an einem Tag erlauben. Die nächste ist {wann} möglich.
- 429 `rate-limited`, `limit` `starts`: Sie haben in kurzer Zeit sehr viele Prüfungen gestartet. Die nächste ist {wann} möglich.
- 503 `daily-limit` ("heute ausgelastet"): Heute sind alle Prüfungen vergeben. Die nächste ist {wann} möglich.
- Our errors (503 `queue-unavailable`, `not-configured`, `dns-unavailable`, any other answer, no answer): Bei uns ist gerade ein Fehler aufgetreten. Bitte versuchen Sie es {wann} noch einmal. (without a time: "… in einigen Minuten noch einmal.")
- The texts name no number of scans, so they stay true when the limits change (`docs/backlog.md`, stage C).
- Status: Entwurf

### Scan screen: rows of the "Messprotokoll" that the report did not check

- A part the report did not check is lit, without a tick: the name of its step ("Barrierefreiheit prüfen") with the line "nicht geprüft", or "nicht geprüft, Schnellprüfung ohne Browser" (quick check), "nicht geprüft, bitte manuell prüfen" (mandatory information when the Impressum page was not read), "nicht geprüft, kein Impressum geöffnet" (no Impressum link).
- Quick check, first row: "Quelltext der Seite gelesen" with "ohne Browser, so wie Ihr Server ihn ausliefert".
- Blocked: "Prüfung blockiert" with "Ihre Website hat unseren Browser nicht durchgelassen" (and "(Antwort {Status})" when there was one); a block met by the quick check without a browser: "Ihre Website hat unsere Abfrage nicht durchgelassen".
- Accessibility when axe could not check one of the six types: "Barrierefreiheit prüfen" with "nicht geprüft, nicht alle Fehlertypen, bitte manuell prüfen".
- Failed: "Seite nicht geladen" with the reason: "sie hat nicht rechtzeitig geantwortet" (timeout), "der Server war nicht erreichbar", "der Server hat mit dem Fehler {Status} geantwortet", "unter dieser Adresse gibt es keine Website", "sie stellt mehr Anfragen oder liefert mehr Daten, als die Prüfung aufzeichnet" (page limit), "unter der Adresse liegt keine Webseite, sondern eine Datei" (not HTML), "bei der Prüfung ist ein Fehler aufgetreten" (other).
- Refused address: "Adresse nicht geprüft" with "wir prüfen nur Adressen mit http:// oder https://", "die Adresse enthält einen Benutzernamen oder ein Passwort", "wir prüfen nur die üblichen Ports 80 und 443", "die Adresse oder eine Weiterleitung führt zu keinem öffentlichen Server", "zu dieser Adresse gibt es keinen Server", "die Seite leitet mehr als fünfmal weiter", "die Adresse ist für die Prüfung nicht zugelassen".
- Services on an almost empty page (tag "manuell prüfen"): "{n} fremde Dienste, bitte manuell prüfen" ("1 fremder Dienst, …") with their names, a tick.
- The Impressum: "Impressum auf der Startseite" with "als Abschnitt, ohne eigene Seite" (an anchor of the homepage, one page asked for); "Impressum gefunden" with "als PDF, das wir nicht lesen", "die Seite ließ sich nicht lesen, bitte manuell prüfen" or "nicht geöffnet, bitte manuell prüfen". "Impressum-Link nicht gefunden" is red with "!" only when the report gives it a risk; on an almost empty page or in a quick check it has a tick.
- Status: Entwurf

### Scan screen: the summary, the status line and the drawing for a report that is not a plain complete check

- Summary of a quick check: "{Funde}. Schnellprüfung ohne Browser. Die vollständige Prüfung ist morgen wieder möglich." (the last sentence is the brief's).
- Almost empty page: "Die Seite hat bei unserem Besuch fast keinen Inhalt gezeigt. Deshalb zeigt der Bericht keine Funde, nur Punkte, die Sie bitte manuell prüfen."
- Blocked: "Ihre Website hat unsere Prüfung blockiert. Deshalb zeigt der Bericht keine Funde." Failed: "Ihre Startseite ließ sich nicht prüfen. Deshalb zeigt der Bericht keine Funde." Refused: "Diese Adresse dürfen wir nicht prüfen. Deshalb zeigt der Bericht keine Funde." All of them keep "Fertig. Ihr Bericht ist gezeichnet." and "Bericht öffnen": the report (B3) explains the state.
- Status line: "Die Schnellprüfung ist fertig. Der Bericht ist bereit."; "Die Prüfung ist beendet: Ihre Website hat sie blockiert. Der Bericht ist bereit."; "Die Prüfung ist beendet: Ihre Startseite ließ sich nicht prüfen. Der Bericht ist bereit."; "Die Prüfung ist beendet: Diese Adresse dürfen wir nicht prüfen. Der Bericht ist bereit."; while several status requests in a row get no answer (the page keeps asking): "Keine Verbindung zu unserem Server. Wir versuchen es weiter."
- Drawing (aria-label) of a scan that measured nothing: "Der Plotter zeichnet eine Startseite ohne Markierungen, denn diese Prüfung hat sie nicht gemessen."
- Status: Entwurf

### Scan screen: a scan that ended without a report

The panel of "Bericht öffnen" with its own heading and line and the button "Neue Prüfung" (to the home page); the header shows "Neue Prüfung" (the outlined link of the report's header in bericht.html) instead of "Prüfung abbrechen"; every row "nicht geprüft"; the status line says the heading of the panel. The page heading is "{Adresse} wurde nicht nachgemessen" ("Ihre Website wurde nicht nachgemessen" without an address, "Prüfung nicht gefunden" for an unknown scan).

- Cancelled by its last visitor, opened later by a link: "Diese Prüfung wurde abgebrochen." / "Sie wurde aus der Warteschlange genommen, bevor sie begann. Deshalb gibt es keinen Bericht."
- The day's cap was reached at its start: "Heute sind alle Prüfungen vergeben." / "Diese Prüfung konnte nicht mehr beginnen. Die nächste ist {wann} möglich." (the next 00:00 UTC in the visitor's time).
- Our error: "Die Prüfung ist bei uns fehlgeschlagen." / "Deshalb gibt es keinen Bericht. Bitte starten Sie eine neue Prüfung." (the review of part 3: "Das liegt nicht an Ihrer Website." claimed more than we know).
- Unknown scan (404, or a broken link): "Diese Prüfung finden wir nicht." / "Der Link ist unvollständig, oder die Prüfung ist nicht mehr gespeichert."
- The report could not be read three times (the scan is done): "Den Bericht können wir gerade nicht anzeigen." / "Die Prüfung ist fertig. Bitte laden Sie diese Seite in einigen Minuten neu." with the button "Neu laden" (this page again); the heading stays "{Adresse} wird nachgemessen" and the rows wait, because the scan did measure.
- Title of the tab (`<title>`): "Prüfung läuft, Website-Check DE" while the scan waits or runs (part 1), "Bericht bereit, Website-Check DE" with the report, "Prüfung beendet, Website-Check DE" after a scan without a report.
- Status: Entwurf

## Session B3 part 1

The upper part of the report (head, Prüfmaße, "Drei Dinge" with the plan, Zeitschnitt A–A). The texts of `design/reference/bericht.html` are final and are not listed; these are the texts the reference does not have (in `web/lib/report-texts.ts`). Every one is an Entwurf.

### Title of the report page

- `<title>`: Prüfbericht, Website-Check DE (the reference: "Prüfbericht, Bauplan").

### Head

- "Geprüfte Seiten" when only the homepage was checked: Startseite.
- "System" when the system was not recognised: unbekannt (the word of the brief).
- "System" for Shopware with a known version: Shopware 5, Shopware 6.

### Prüfmaße

- Ergebnis of a row the scan is unsure about: bitte manuell prüfen (the mark of "teilweise", the dash, in grey). Product rule 3: the accessibility statement the scan did not find is "nicht gefunden" in the column Ist and "bitte manuell prüfen" in the column Ergebnis, never "fehlt" and "nicht erfüllt" as in the reference (Fedor, 23.11.2026, `docs/report-schema.md`, conflict 14).
- Ergebnis of a row that was not checked, and Ist without a value: nicht geprüft (B3 part 2 shows these states).
- Ist of the accessibility statement: nicht gefunden; Link gefunden, bitte prüfen (a link that names only the topic). Ist of the encryption: HTTP, unbekannt.
- A failing contrast is written with one decimal, rounded down (4,47 : 1 is "4,4 : 1"), so it never reads as the required value.

### "Drei Dinge sollten Sie zuerst beheben"

- Title of a finding about a third-party service other than Google Fonts and Google Analytics (the two titles of the reference): {Dienst} startet vor der Einwilligung.
- Title of the finding about the security headers: {n} von {gesamt} Sicherheits-Headern gesetzt.
- The other titles are those of the drafts above (`a11y-*`, `security-https-missing`, `security-http-no-redirect`, `legal-impressum-no-link`).
- A text id without a title: Vorrangiger Punkt (never the id).
- Area: Pflichtangaben (mandatory information), Sicherheit (security); risk: niedriges Risiko (the reference has "Datenschutz", "Barrierefreiheit", "hohes Risiko" and "mittleres Risiko").
- The accessible name of the plan names the marks of the design by their place, as the reference does ("Überschrift in Feld B2", "Quelltext am Seitenende in Feld A3", "Unterzeile in Feld A2"); a code mark without a field (a request made by the page's own code) is "Quelltext am Seitenende". Two priorities at one place share the mark ("1, 2"), and the place is named once.

### Zeitschnitt A–A

- The small line of the site's own files: Ihre Dateien. The reference says "Ihre Dateien: Design und Skripte"; the report does not say which kind of files they are (schema v1 has the row kind `files` only). Since B3 part 2 only for a report made before or files of other types; see "Session B3 part 2".
- The small line of a third-party host without a known provider: fremder Server; of a consent tool loaded from its provider: {Anbieter}, fremder Server (the row label is then its host; the reference's "Einwilligungstool, Ihr Server" is the tool on the site's own server).

## Session B3 part 2

The report page of a real scan (`/bericht?id=…`) and the states of the upper part of the report that the design does not show, built only from elements of `design/reference/bericht.html` (Fedor, B3 part 2). All texts live in `web/lib/report-texts.ts`; every one is an Entwurf. Each state opens at an address of its own in `npm run preview:examples`: `/bericht/beispiel/<state>`.

### The page without a report to show

Built from the head of the report ("Prüfbericht für {domain}" when the address is known), the heading of a section, a paragraph and the outlined link of the sheet (`.gl`, "Arbeitsauftrag für Ihren Entwickler").

- While the report loads: Der Bericht wird geladen.
- The status region of the live page (not shown, read by a screen reader when the content changes): "Der Bericht ist geladen." with the report, otherwise the heading of the state.
- Not ready yet (the scan waits or runs): "Der Bericht ist noch nicht fertig." / "Die Prüfung läuft noch. Auf der Seite der Prüfung sehen Sie, wie weit sie ist, und öffnen den Bericht, sobald er fertig ist." / link "Zur Prüfung" (to `/pruefung?id=…`).
- Ended without a report, cancelled: "Zu dieser Prüfung gibt es keinen Bericht." / "Sie wurde aus der Warteschlange genommen, bevor sie begann." / "Neue Prüfung".
- Ended without a report, the day's cap: "Zu dieser Prüfung gibt es keinen Bericht." / "Sie konnte nicht beginnen, weil an diesem Tag alle Prüfungen vergeben waren." / "Neue Prüfung".
- Ended without a report, our error: "Die Prüfung ist bei uns fehlgeschlagen." / "Deshalb gibt es keinen Bericht. Bitte starten Sie eine neue Prüfung." (the draft of B2 part 3) / "Neue Prüfung".
- Unknown id: "Diesen Bericht finden wir nicht." / "Der Link ist unvollständig, oder der Bericht ist nicht mehr gespeichert." / "Neue Prüfung".
- No usable answer after three tries, or a report that fails the validator: "Den Bericht können wir gerade nicht anzeigen." / "Bitte laden Sie diese Seite in einigen Minuten neu." / "Neu laden" (this page again).
- Status: Entwurf

### Head

- The fifth fact, when the report knows the country of the visit (Fedor, 21.11.2026): "Aufgerufen aus" with the German name of the country ("Deutschland", "Niederlande").
- "System" when the homepage did not load: nicht geprüft (never "unbekannt").
- "Geprüfte Seiten" when the homepage did not load: keine.
- Status: Entwurf

### The note under the head

Built from the dashed box of the "Revisionen" ("So erscheint ein erledigter Fund …"): the small grey label "Hinweis" and one line per point.

- Quick check: Schnellprüfung ohne Browser: Wir haben nur den Quelltext Ihrer Startseite gelesen, so wie Ihr Server ihn ausliefert. Fremde Dienste und Barrierefreiheit sind deshalb nicht geprüft. Die vollständige Prüfung ist morgen wieder möglich. (The last sentence is the brief's.)
- Blocked: Ihre Website hat unseren Browser nicht durchgelassen (Antwort {Status}). Deshalb zeigt der Bericht keine Funde. A block met by the quick check: "… unsere Abfrage nicht durchgelassen (Antwort {Status}). Deshalb zeigt der Bericht keine Funde. Die vollständige Prüfung ist morgen wieder möglich."
- Failed: Ihre Startseite ließ sich nicht prüfen: {Grund}. Deshalb zeigt der Bericht keine Funde. {Grund} is the phrase of the scan screen (B2 part 3): "sie hat nicht rechtzeitig geantwortet", "der Server war nicht erreichbar", "der Server hat mit dem Fehler {Status} geantwortet", "unter dieser Adresse gibt es keine Website", "sie stellt mehr Anfragen oder liefert mehr Daten, als die Prüfung aufzeichnet", "unter der Adresse liegt keine Webseite, sondern eine Datei", "bei der Prüfung ist ein Fehler aufgetreten".
- Refused address: Diese Adresse dürfen wir nicht prüfen: {Grund}. Deshalb zeigt der Bericht keine Funde. {Grund} as on the scan screen ("die Seite leitet mehr als fünfmal weiter", …).
- Almost empty page: the text of `report-page-almost-empty` (fix-a1, fix-a2). A page still loading after 15 s: the text of `report-page-still-loading` (fix-a6). Texts read only in part: the texts of `report-truncated-page` (fix-a4).
- Lists cut (instead of `report-truncated-findings` and `-services` of fix-a4, which name the Stückliste and the list of findings that the page shows only from B4 on; review of B3 part 2): "Der Bericht enthält nur die wichtigsten {shown} von {total} Punkten." and "Der Bericht enthält nur {shown} von {total} fremden Diensten."
- A notice the page does not know: Der Bericht zeigt, was wir prüfen konnten. (B2 part 3)
- Status: Entwurf

### Prüfmaße

- "Ist" of "Bilder mit Beschreibung" on a page without images: keine Bilder (Fedor, 24.11.2026).
- "Ist" of a row that was checked but has no value (an unsure result, or a report of a capture made before a fix): nicht ermittelt. "nicht geprüft" stays for a row that did not run.
- A report whose homepage did not load (blocked, refused, failed) has no Prüfmaße table.
- Status: Entwurf

### "Drei Dinge"

- Heading with two priorities: Zwei Dinge sollten Sie zuerst beheben. With one: Das sollten Sie zuerst beheben. With none: "Keine vorrangigen Punkte" and the line "In den geprüften Teilen hat die automatische Prüfung keinen Punkt mit Risiko gefunden."
- A report that measured no homepage (blocked, refused, failed, almost empty page) has no such section and no plan; an almost empty page has no Zeitschnitt either (review of B3 part 2).
- Status: Entwurf

### Zeitschnitt A–A

- No banner seen: "Kein Einwilligungsbanner erkannt." (no cut, and no key of the cut in the legend).
- A banner after the window: "Einwilligungsbanner erscheint nach {s} s, nach diesem Ausschnitt."
- No third party in the window: "In den ersten drei Sekunden keine Anfrage an fremde Server."
- The small line of the site's own files (Fedor's answer 1 of B3 part 1): "Ihre Dateien: {Arten}" with the words of the types the report gives, each once, joined with ", " and " und ": "Design" (style sheets and fonts) and "Skripte" are the reference's words; "Bilder", "Medien" (video and audio), "Daten" (xhr, fetch, event streams, web sockets) and "Weiteres" (anything else) are drafts. Without types (a report made before) or with other files only: "Ihre Dateien" (the draft of B3 part 1).
- Status: Entwurf

## Session B4 part 1

The lower part of the report (Stückliste, the finding details with the system tabs, the help block, the title block) and the note next to the country of the visit. The texts of `design/reference/bericht.html` are final and are not listed (the fix instructions for Shopify, Wix, Jimdo and Shopware stay drafts by `design/README.md`); these are the texts the reference does not have. They live in `web/lib/report-detail-texts.ts` and `web/lib/report-texts.ts`; every one is an Entwurf.

### Head: the country of the visit (Fedor, answer 3)

- A second line under the country, small and grey: "Unser Prüfbrowser läuft in einem Rechenzentrum in der EU und ist eingestellt wie bei einem Besucher aus Deutschland: deutsche Sprache, Zeitzone Berlin."
- Without "in der EU" for a country outside the EU; without the part after "Rechenzentrum" when the report does not say `de-DE` and `Europe/Berlin`: "Unser Prüfbrowser läuft in einem Rechenzentrum in der EU."
- The quick check has no browser: "Unsere Abfrage kam aus einem Rechenzentrum in der EU." (review of B4 part 1).
- Since session C7, after the note of a browser outside Germany (any country but DE): "Manche Dienste und Einwilligungsbanner richten sich nach dem Land des Besuchers. Bei einem Aufruf aus Deutschland kann das Ergebnis abweichen."
- Status: Entwurf

### Stückliste

- With one service: 1 Dienst gefunden.
- Anbieter of an unknown service: unbekannt.
- The small line by category (the reference's are "Schriften", "lädt weitere Skripte", "Statistik" and, for a public CDN, "Skripte"): Aufzeichnung von Besuchen (session recording), Marketing, Werbung, Werbung in sozialen Netzwerken (social pixels), Karte, Video (the reference's "Produktvideo" names the use on the page, which the scan does not know), Beiträge aus sozialen Netzwerken (embeds), Chat, Bewertungen, Terminbuchung, Widgets, Zahlung, Schutz vor Bots (captcha), Werkzeug für Barrierefreiheit (overlay), Übersetzung, Dienst Ihres Systems (platform), Einwilligungstool, Weiteres, unbekannter Dienst.
- "Daten gehen an" (the reference's are "Server in den USA möglich" and "weltweites Servernetz"): Server in der EU; nicht bekannt.
- The tag of "Einwilligung" (the reference's are "fehlt" and "Graubereich"): nicht nötig (blue; the consent tool itself, a service of the site), keine Antwort (grey; no request of the service got an answer), bitte manuell prüfen (grey). The reference's "wird eingeholt" needs a service that waits for a click, which the scan does not see.
- Status: Entwurf

### Finding details

- "Was passiert" of a service of the classes consent-required and usually-consent, after the reference's sentence for Google Fonts: "Ihre Startseite stellt {Anzahl} an Server von {Anbieter}, die erste {Sekunden} nach dem Aufruf. {Anbieter} erhält dabei die IP-Adresse jedes Besuchers, bevor dieser zustimmen kann." ({Anzahl}: "eine Anfrage", "zwei Anfragen" … "zwölf Anfragen", then digits; {Sekunden}: "0,3 Sekunden", "1 Sekunde", "weniger als 0,1 Sekunden".)
- When the first request came after the banner, or no banner was seen, the second sentence (also of Google Fonts) is: "{Anbieter} erhält dabei die IP-Adresse jedes Besuchers, ohne dass dieser zugestimmt hat." The reference's "bevor dieser zustimmen kann" is true only before the banner.
- One request: "Ihre Startseite stellt eine Anfrage an Server von {Anbieter}, {Sekunden} nach dem Aufruf." (no "die erste").
- Ist next to "0 Anfragen an {Anbieter}" in the same case: "{n} Anfragen, ohne Einwilligung" (the reference: "2 Anfragen, vor dem Banner"); "1 Anfrage, …". When only the first request started before the banner (or the report keeps fewer requests than it counts): "{n} Anfragen, die erste vor dem Banner".
- The Soll and Ist of the contrast card are the values of its own text ("mind. 3 : 1" for large text), not the 4,5 : 1 of the Prüfmaß.
- A detected Shopware 5: its tab shows "Für Shopware 5 haben wir noch keine eigene Anleitung." (the Shopware steps of the reference are for Shopware 6).
- "Warum das wichtig ist", consent-required: "Für Dienste zur Statistik, Werbung und ähnliche Zwecke verlangen die deutschen Datenschutzbehörden eine Einwilligung, bevor sie im Browser des Besuchers starten. Ein Einwilligungsbanner allein genügt dafür nicht: Der Dienst darf erst nach der Zustimmung laden." (Sources: `dsk-oh-digitale-dienste`, `tdddg-25` in `docs/rules-sources.md`.)
- "Warum das wichtig ist", usually-consent: "Karten, Videos, Chat- und Bewertungsfenster fremder Anbieter brauchen nach Ansicht der deutschen Datenschutzbehörden meist eine Einwilligung, bevor sie laden. Eine gängige Lösung ist ein Platzhalter, der den Dienst erst nach einem Klick lädt."
- The cards of accessibility, HTTPS, the redirect and the Impressum link take the drafts above: "Fact and risk" split into "Was passiert" (the fact) and "Warum das wichtig ist" (the risk), and "Fix" as the steps of the "Montageanleitung" (one step per sentence, without tabs).
- A system tab without steps of its own and without general steps: "Für {System} haben wir noch keine eigene Anleitung." (not used yet: only Google Fonts has tabs, with all five systems).
- Status: Entwurf

### Texts that are still missing (finding × system)

- Third-party services with a risk: 32 services can be such a finding (classes precedent, consent-required, usually-consent of `scanner/data/third-party-services.json`); `fix-google-fonts` has all five systems (WordPress final, the other four drafts of the reference that still have to be checked against the real systems). Missing for all five systems: `fix-google-tag-manager`, `fix-google-analytics`, `fix-google-ads`, `fix-google-analytics-advertising-features`, `fix-yandex-metrica`, `fix-hotjar`, `fix-microsoft-clarity`, `fix-brevo-tracker`, `fix-klaviyo-client-events`, `fix-criteo`, `fix-microsoft-advertising-uet`, `fix-linkedin-insight-tag`, `fix-meta-pixel`, `fix-pinterest-tag`, `fix-snap-pixel`, `fix-tiktok-pixel`, `fix-x-pixel`, `fix-google-maps`, `fix-openstreetmap-tiles`, `fix-vimeo`, `fix-youtube`, `fix-youtube-nocookie`, `fix-facebook-social-plugins`, `fix-instagram-embeds`, `fix-x-embeds`, `fix-crisp`, `fix-intercom`, `fix-livechat`, `fix-smartsupp`, `fix-tawk-to`, `fix-zendesk-web-widget` (31 × 5 = 155 texts), and the "Was passiert" and "Warum das wichtig ist" of these classes are only the general drafts above.
- Accessibility (`a11y-color-contrast`, `-image-alt`, `-label`, `-link-name`, `-button-name`, `-html-has-lang`, `-html-lang-valid`), security (`security-https-missing`, `security-http-no-redirect`) and `legal-impressum-no-link`: only the general fix, no steps by system (10 × 5 = 50 texts).
- `security-headers` (low risk, can be among "Drei Dinge" when fewer findings have a higher risk): no "Was passiert", no "Warum das wichtig ist", no fix at all; its card shows only the title and Soll and Ist.
- Session texts-fix (Fedor's scope): every finding has its general text now, the services by their class and the five found most often by their own ("Session texts-fix" below); the card of the security headers has its texts. Steps by system only for those five; the other 27 services and the 10 other findings by system come after the launch (`docs/backlog.md`).
- Status: offen

## Session B4 part 2

The lower part of the report for a real id, its states without design, the copying and the actions of the head. Every text here is an Entwurf; the texts of `design/reference/bericht.html` are final and not listed.

### Short names of the services (Fedor, answer 2)

The name the report shows for a known service (Stückliste, the titles of "Drei Dinge" and of the finding details, the scan screen, the copied list), the field `shortName` of `scanner/data/third-party-services.json`. Brand names as the brands write them, without a version the scan does not tell ("Google Analytics", not "Google Analytics 4"). A German word in brackets only where one brand has several rules: "(Ladeskript)", "(Ereignisse)", "(Werbefunktionen)", "(erweiterter Datenschutzmodus)" (Google's German name of the Privacy Enhanced Mode), "(Telemetrie)", "(Skripte)", "(Cookie-Banner)". "Google Übersetzer" is the German name of Google Translate; "Cookie Compliance" is the product of Hu-manity.co. Checked against the brands' own pages in session C7 (01.12.2026): six names changed, four not confirmed (section "Session C7" below, sources in `docs/rules-sources.md`, "Short names of the services").

- fonts: Adobe Fonts (`adobe-fonts`), Bunny Fonts (`bunny-fonts`), Font Awesome (`font-awesome`), Google Fonts (`google-fonts`).
- tag-manager: Google Tag Manager (`google-tag-manager`).
- analytics: Cloudflare Web Analytics (`cloudflare-web-analytics`), etracker analytics (`etracker`), Fathom Analytics (`fathom`), Google Analytics (`google-analytics`), Jetpack Stats (`jetpack-stats`), Matomo Cloud (`matomo-cloud`), Plausible Analytics (`plausible`), Yandex Metrica (`yandex-metrica`; not confirmed in C7).
- session-recording: Hotjar (`hotjar`; not confirmed in C7), Microsoft Clarity (`microsoft-clarity`), Mouseflow (`mouseflow`), Mouseflow (Ladeskript) (`mouseflow-loader`).
- marketing-automation: Brevo (`brevo-tracker`), HubSpot (`hubspot-tracking-code`), Klaviyo (Ereignisse) (`klaviyo-client-events`), Klaviyo (`klaviyo-onsite-js`), Leadfeeder (`leadfeeder`).
- advertising: Awin (`awin`), Criteo (`criteo`), Google Ads / AdSense (`google-ads`), Google Analytics (Werbefunktionen) (`google-analytics-advertising-features`), Microsoft Advertising (`microsoft-advertising-uet`).
- social-pixel: LinkedIn Insight Tag (`linkedin-insight-tag`), Meta Pixel (`meta-pixel`), Pinterest-Tag (`pinterest-tag`), Snap Pixel (`snap-pixel`), TikTok Pixel (`tiktok-pixel`), X Pixel (`x-pixel`; not confirmed in C7).
- maps: Google Maps (`google-maps`), OpenStreetMap (`openstreetmap-tiles`).
- video: Vimeo (`vimeo`), YouTube (`youtube`), YouTube (erweiterter Datenschutzmodus) (`youtube-nocookie`).
- social-embed: Facebook Social Plugins (`facebook-social-plugins`), Instagram (`instagram-embeds`), X (`x-embeds`; not confirmed in C7).
- chat: Crisp (`crisp`), Intercom (`intercom`), LiveChat (`livechat`), Smartsupp (`smartsupp`), tawk.to (`tawk-to`), Tidio (`tidio`), Lime Connect (ehemals Userlike) (`userlike`), Zendesk (`zendesk-web-widget`).
- reviews: Judge.me (`judge-me`), ProvenExpert (`provenexpert`), Trusted Shops (`trusted-shops`), Trustpilot (`trustpilot`).
- booking: Calendly (`calendly`).
- widget-platform: Elfsight (`elfsight`), Trustindex (`trustindex`).
- payment: Klarna (`klarna`), PayPal (`paypal`), Stripe (`stripe`).
- captcha: Cloudflare Turnstile (`cloudflare-turnstile`), Friendly Captcha (`friendly-captcha`), reCAPTCHA (`google-recaptcha`), hCaptcha (`hcaptcha`).
- accessibility-overlay: accessiBe (`accessibe`), Eye-Able (`eye-able`), UserWay (`userway`).
- translation: Google Übersetzer (`google-translate-widget`), GTranslate (`gtranslate`).
- cdn: cdnjs (`cdnjs`), Google Hosted Libraries (`google-hosted-libraries`), Jetpack Site Accelerator (`jetpack-site-accelerator`), jQuery CDN (`jquery-cdn`), jsDelivr (`jsdelivr`), UNPKG (`unpkg`), WordPress-Emojis (`wordpress-emoji`).
- platform: Jimdo (`jimdo-static-assets`), Shopify (`shopify-cdn`), Shopify (Telemetrie) (`shopify-platform-telemetry`), Wix (`wix-media`), Wix (Skripte) (`wix-platform-other`).
- consent: CCM19 (`ccm19`), consentmanager (`consentmanager`), Cookiebot (`cookiebot`), CookieFirst (`cookiefirst`), CookieYes (`cookieyes`), Didomi (`didomi`), Cookie Compliance (`hu-manity`), iubenda (`iubenda`), Klaro! (`klaro`), OneTrust (`onetrust`), Shopify (Cookie-Banner) (`shopify-privacy-banner`), Sourcepoint (`sourcepoint`), TrustArc (`trustarc`), Usercentrics (`usercentrics`).
- other: Gravatar (`gravatar`).
- Status: Entwurf

### The lower part on the report of a real id

- The country of the visit next to every finding about data sent before consent (Fedor, 21.11.2026), as the small grey line under "vor der Einwilligung" of its row in the Stückliste and under "Was passiert" of its card: "Land des Aufrufs: {Land}" ({Land} is the German name of the country, "Deutschland", "Niederlande"; the form with a colon needs no article, "aus den Niederlanden"). Not for a report without a country.
- A finding without a fix text yet, in the box of the "Montageanleitung": "Für diesen Punkt haben wir noch keine Anleitung." (the fix texts are a session of their own after B4).
- A card of a finding without any text or value (a text id the page does not know yet): "Was passiert": "Die Prüfung hat diesen Punkt gefunden. Eine Beschreibung dazu schreiben wir noch."
- The help block names what the priorities of "Drei Dinge" are about, in their order: "Schriften lokal einbinden", "die Einwilligung richtig einstellen", "Barrieren entfernen" (the reference's), and the drafts "HTTPS einrichten", "Sicherheits-Header setzen", "den Link zum Impressum setzen": "Ich behebe die Funde für Sie: {Aufgaben}. Antwort per E-Mail." With priorities of another kind: "Ich behebe die Funde für Sie. Antwort per E-Mail."
- The help block of a report without priorities (nothing to fix first, an almost empty page): heading "Sie möchten Ihre Website genauer prüfen lassen?", text "Unsere automatische Prüfung sieht nur die Startseite und das Impressum. Ich sehe mir Ihre Website gern genauer an. Antwort per E-Mail." The button "Hilfe bei der Umsetzung anfragen" stays.
- The copied list follows the reference's script ("Externe Dienste auf {Domain} (Prüfung vom {Datum}):", then "{Pos.}. {Dienst} ({Anbieter}), {kleine Zeile}", without the provider when it is the name itself). A short name with a word in brackets takes the provider into its brackets, or none when the name before them is the provider: "Mouseflow (Ladeskript), Aufzeichnung von Besuchen", "YouTube (erweiterter Datenschutzmodus, Google), Video". A cut list ends with "… und {n} weitere Dienste, die der Bericht nicht einzeln aufführt." ("… und 1 weiterer Dienst, den der Bericht nicht einzeln aufführt.").
- When the browser refuses the clipboard: "Die Liste konnte nicht kopiert werden." and "Der Link konnte nicht kopiert werden." (shown next to the button and said by the status region). "Liste kopiert" is the reference's, "Link kopiert" Fedor's (B3 part 2).
- Status: Entwurf

## Session B5 part 1

The BFSG page (design/reference/bfsg.html). Every text on the page is the reference's (final, not listed); the claims about the law are checked against sources in stage C (the list is in the report of B5 part 1 and in `docs/backlog.md`).

- The title of the browser tab: "BFSG-Prüfschema, Website-Check DE" (the reference: "BFSG-Prüfschema, Bauplan", as the other pages: "Prüfbericht, Website-Check DE").
- Status: Entwurf

## Session texts-fix (25.11.2026)

General texts for every finding the report builder can give (Fedor, message of the session of the fix texts): the explanation and the general way to fix it. Before this session, the ids of `docs/report-schema.md` ("Texts that do not exist yet") had no text; they follow here. The texts the report page shows live in `web/lib/report-detail-texts.ts`; a unit test (`web/test/report-texts-complete.test.ts`) checks that every text id of the report builder (`REPORT_TEXT_IDS` in `scanner/src/report/types.ts`) has a section in this file, that every finding that can be among "Drei Dinge" has a card with "Was passiert", "Warum das wichtig ist" and steps, and that no text holds a forbidden word of the brief. Every text is an Entwurf; the review by a native speaker is stage C.

Rules of this session (Fedor): no menu path or name of a setting that is not in the official documentation; tools are named as options without a judgement, a free one too when there is one; no forbidden word of the brief.

### The five services with a risk found most often (step 3)

Counted in the latest analysis of each of the 30 test sites (`local/results`, no site visited): a service counts once per site, only a known service of the classes precedent, consent-required and usually-consent. Google Tag Manager 8 sites, Google Analytics 6, Google Fonts 5, Google Ads / AdSense 3, YouTube (erweiterter Datenschutzmodus) 2; every other such service at most 1 (Meta Pixel, Google Analytics (Werbefunktionen), Facebook Social Plugins, Instagram, Google Maps, Microsoft Advertising, Pinterest Tag). The 30 reports of `check:report --reports` (27 different sites, one report each) give the same first three, then YouTube (erweiterter Datenschutzmodus) with 2 and Google Ads / AdSense with 1, the same as six other services; the analysis of the 30 sites decides the fifth place. These five get steps by system in this session (Fedor: only the five most frequent); every other service the general text of its class.

- Status: Entwurf

### General fix by class of service (`third-party-consent-required`, `third-party-usually-consent`, `third-party-precedent`)

The steps of the "Montageanleitung" (without tabs) of a known service whose finding has no text of its own (`fix-<service>`), by the class of the service. "Was passiert" and "Warum das wichtig ist" of these classes are the drafts of "Session B4 part 1" (and the reference's for Google Fonts).

- `third-party-consent-required` (statistics, tag managers, advertising, social pixels, session recording, marketing automation):
  1. Laden Sie den Dienst erst, nachdem der Besucher im Einwilligungsbanner zugestimmt hat. Vorher darf sein Skript nicht starten, auch nicht über einen Tag Manager.
  2. Das übernimmt ein Einwilligungstool: Sie tragen den Dienst dort ein, und das Tool blockiert ihn laut Anbieter, bis der Besucher zustimmt. Beispiele sind CCM19, Cookiebot, Usercentrics und das quelloffene, kostenlose Klaro!.
  3. Starten Sie danach eine neue Prüfung. Vor der Zustimmung sollte keine Anfrage an den Anbieter mehr zu sehen sein.
- `third-party-usually-consent` (maps, videos, embedded posts, chat and review windows):
  1. Ersetzen Sie den eingebetteten Inhalt zunächst durch einen Platzhalter, etwa einen kurzen Hinweis oder ein Bild von Ihrem eigenen Server. Der Inhalt des Anbieters lädt erst, wenn der Besucher darauf klickt oder im Einwilligungsbanner zustimmt.
  2. Viele Einwilligungstools bringen solche Platzhalter mit. Ohne Werkzeug genügt oft ein einfacher Link, etwa zur Anfahrt auf der Karte des Anbieters oder zum Video auf seiner Seite.
  3. Starten Sie danach eine neue Prüfung. Vor dem Klick oder der Zustimmung sollte keine Anfrage an den Anbieter mehr zu sehen sein.
- `third-party-precedent` (only Google Fonts): the general steps of `fix-google-fonts` below.
- Used for: `fix-<service>` of every known service of these classes without a text of its own, in this session 27 of the 32 services (all but Google Fonts, Google Tag Manager, Google Analytics, Google Ads / AdSense and YouTube (erweiterter Datenschutzmodus), which have their own general steps below).
- Sources: see "Sources of the general texts" below.
- Status: Entwurf

### General fix of the five services found most often (`fix-google-fonts`, `fix-google-tag-manager`, `fix-google-analytics`, `fix-google-ads`, `fix-youtube-nocookie`)

The five services of step 3 above. Their general steps stand without tabs, and in a system tab that has no confirmed steps of its own (`SERVICE_FIX` in `web/lib/report-detail-texts.ts`).

- `fix-google-fonts`:
  1. Laden Sie die Schriften, die Ihre Seite nutzt, bei Google Fonts herunter und legen Sie die Dateien auf Ihren eigenen Server.
  2. Binden Sie sie mit @font-face aus diesen Dateien ein und entfernen Sie jeden Verweis auf fonts.googleapis.com und fonts.gstatic.com, auch in Theme, Plugins und eingefügtem Code.
  3. Starten Sie eine neue Prüfung. Die Anfrage an Google sollte verschwunden sein. (The sentence of the reference's WordPress steps.)
- `fix-google-tag-manager`:
  1. Laden Sie den Google Tag Manager erst nach der Zustimmung im Einwilligungsbanner. Schon das Laden seines Skripts ist eine Anfrage an Google, gleich welche Tags darin stehen.
  2. Tragen Sie ihn dazu in Ihrem Einwilligungstool als eigenen Dienst ein, so dass das Tool ihn bis zur Zustimmung blockiert. Wird das Einwilligungsbanner selbst über den Tag Manager eingebunden, binden Sie es stattdessen direkt in die Seite ein.
  3. Starten Sie danach eine neue Prüfung. Vor der Zustimmung sollte keine Anfrage an googletagmanager.com mehr zu sehen sein.
- `fix-google-analytics`:
  1. Laden Sie Google Analytics erst nach der Zustimmung im Einwilligungsbanner: Ihr Einwilligungstool blockiert den Dienst, bis der Besucher zustimmt.
  2. Wenn Sie den Einwilligungsmodus von Google (Consent Mode) nutzen, wählen Sie die einfache Umsetzung („basic“). In der erweiterten Umsetzung („advanced“) laden die Google-Tags schon beim Aufruf und senden ohne Zustimmung Daten ohne Cookies an Google.
  3. Starten Sie danach eine neue Prüfung. Vor der Zustimmung sollte keine Anfrage an Google Analytics mehr zu sehen sein.
- `fix-google-ads`:
  1. Laden Sie die Werbe-Tags von Google, etwa das Conversion-Tracking und Remarketing von Google Ads oder die Anzeigen von AdSense, erst nach der Zustimmung im Einwilligungsbanner: Ihr Einwilligungstool blockiert sie, bis der Besucher zustimmt.
  2. Wenn Sie den Einwilligungsmodus von Google (Consent Mode) nutzen, wählen Sie die einfache Umsetzung („basic“). In der erweiterten Umsetzung („advanced“) laden die Google-Tags schon beim Aufruf und senden ohne Zustimmung Daten ohne Cookies an Google.
  3. Starten Sie danach eine neue Prüfung. Vor der Zustimmung sollte keine Anfrage an doubleclick.net, googlesyndication.com oder googleadservices.com mehr zu sehen sein.
- `fix-youtube-nocookie`:
  1. Laden Sie das Video erst nach einem Klick: An seiner Stelle steht zuerst ein Vorschaubild von Ihrem eigenen Server mit einem kurzen Hinweis. Der Player lädt erst, wenn der Besucher klickt oder im Einwilligungsbanner zustimmt.
  2. Der erweiterte Datenschutzmodus allein genügt dafür nicht: Auch mit ihm lädt der Player schon beim Aufruf Ihrer Seite von youtube-nocookie.com, wie diese Prüfung zeigt.
  3. Viele Einwilligungstools bringen solche Platzhalter mit. Ohne Werkzeug genügt ein Vorschaubild von Ihrem Server mit einem Link zum Video auf YouTube. Starten Sie danach eine neue Prüfung.
- Sources: see "Sources of the general texts" below. The step "Wird das Einwilligungsbanner selbst über den Tag Manager eingebunden" follows from step 1: a banner loaded by the Tag Manager needs its script before any consent.
- Status: Entwurf

### Steps by system of the five services (step 5)

How they were found (Fedor's rules for this session): a first helper (Sonnet) looked for each of the 25 pairs of service and system in the official documentation of the system or of the plugin or app the step names, with the decisive quote; a second helper (Sonnet) tried to refute every proposed step by opening the page itself (40 steps and 5 claims of the general texts: 33 confirmed, many only in a narrower wording, which is the wording used here; 10 unconfirmed; 2 refuted). A step that was not confirmed is left out; the tab then shows the general steps of the service. A menu label stands only where a German page of the system shows it; where only the English help could be read, the step describes the place without a label or names the English label as English. Every step is an Entwurf; the review by a native speaker and a look at the real systems are stage C. `web/lib/report-detail-texts.ts`, `FIX_TEXTS`; the test `web/test/report-texts-complete.test.ts` checks that every step stands here with its source on the same line.

- `fix-google-fonts`:
  - WordPress:
    1. Finden Sie heraus, ob Ihr Theme oder ein Plugin die Schrift einbindet. Bei Block-Themes stehen die Schriften in den Stilen des Website-Editors unter „Typografie“. Quelle: https://make.wordpress.org/themes/2022/06/18/complying-with-gdpr-when-using-google-fonts/ ("Most of us have been using Google Fonts by enqueuing from Google CDN"), https://wordpress.org/documentation/article/styles-overview/ ("In the Styles panel, you will see sections for Typography, Colors, and Layout", block themes) and https://translate.wordpress.org/projects/wp/dev/de/default/ ("Typography" is „Typografie“ in the German core) (B5 part 2: narrower than the reference's "Oft steht es in den Theme-Einstellungen unter „Typografie“", for which no official page was found)
    2. Binden Sie die Schrift lokal ein, zum Beispiel mit einem Plugin für lokale Google Fonts. Die Dateien liegen danach auf Ihrem eigenen Server. Quelle: https://wordpress.org/plugins/host-webfonts-local/ (OMGF, free: "downloads them to your own server automatically", "removes the connection between your site and Google's font servers") and https://wordpress.org/plugins/local-google-fonts/ ("Host your used Google fonts on your server") (B5 part 2: confirmed as written; the reference's text)
    3. Starten Sie eine neue Prüfung. Die Anfrage an Google sollte verschwunden sein. (a new scan; no claim; the reference's text)
  - Shopify:
    1. Schriften aus der Schriftbibliothek von Shopify liefert Shopify über sein eigenes CDN aus, nicht von Google. Eine Anfrage an fonts.googleapis.com stammt aus Code, der Google Fonts zusätzlich einbindet, etwa im Theme. Quelle: https://shopify.dev/docs/storefronts/themes/best-practices/performance/self-host-web-fonts
    2. Entfernen Sie diese Einbindung im Code-Editor Ihres Themes. Quelle: https://help.shopify.com/en/manual/online-store/themes/customizing-themes/edit-code/edit-theme-code
    3. Wählen Sie die Schrift stattdessen in den Einstellungen Ihres Themes aus der Schriftbibliothek von Shopify. Diese nutzen laut Shopify alle kostenlosen Themes; bei anderen Themes bestimmt der Theme-Entwickler die Auswahl. Quelle: https://help.shopify.com/en/manual/online-store/themes/customizing-themes/theme-editor/theme-settings
    4. Starten Sie eine neue Prüfung. (a new scan; no claim)
  - Wix:
    1. Laut Wix werden Google Fonts bei Wix lokal gehostet. Schriften, die über benutzerdefiniertes Einbetten, ein benutzerdefiniertes Element oder ein iframe eingefügt sind, können dagegen von Google stammen. Quelle: https://support.wix.com/de/article/faqs-google-wix-und-die-dsgvo
    2. Entfernen Sie ein solches Element: Wählen Sie es im Editor aus und drücken Sie die Entfernen-Taste. Quelle: https://support.wix.com/de/article/faqs-google-wix-und-die-dsgvo (the two actions as the page gives them for the YouTube element)
    3. Laden Sie die gewünschte Schrift stattdessen als eigene Datei hoch: Textelement auswählen, auf „Text bearbeiten“ klicken, im Menü „Schriftarten“ auf „Schriftarten hochladen“ und danach auf „Fertig“. Quelle: https://support.wix.com/de/article/wix-editor-deine-eigenen-schriftarten-hochladen-und-verwenden
    4. Starten Sie eine neue Prüfung. (a new scan; no claim)
  - Jimdo: no confirmed steps; the tab shows the general steps.
  - Shopware:
    1. In Shopware 6 legen Sie die Schriftdateien als Asset in Ihr Theme, in den Ordner, den die theme.json unter „asset“ nennt. Quelle: https://developer.shopware.com/docs/guides/plugins/themes/assets/add-assets-to-theme.html
    2. Binden Sie die Schrift im Stylesheet des Themes mit @font-face aus diesen Dateien ein und entfernen Sie den Verweis auf fonts.googleapis.com. Quelle: https://developer.mozilla.org/en-US/docs/Web/CSS/@font-face (a step of the web standard, not of the Shopware documentation)
    3. Kompilieren Sie das Theme mit bin/console theme:compile neu und starten Sie eine neue Prüfung. Quelle: https://developer.shopware.com/docs/guides/plugins/themes/assets/add-assets-to-theme.html
- `fix-google-analytics`:
  - WordPress:
    1. Entfernen Sie Google-Analytics-Code, der schon fest im Theme oder in einem anderen Plugin steht. Quelle: https://complianz.io/statistics-implementation/
    2. Binden Sie Google Analytics über ein Einwilligungs-Plugin ein, das Skripte bis zur Zustimmung blockiert, zum Beispiel Complianz (die kostenlose Version enthält laut Plugin-Seite das Blockieren von Skripten) oder Cookiebot (laut Plugin-Seite kostenlos für eine Domain mit bis zu 50 Unterseiten). Quelle: https://wordpress.org/plugins/complianz-gdpr/ and https://wordpress.org/plugins/cookiebot/
    3. Bei Complianz Premium lassen Sie Google-Tags vor der Einwilligung blockieren (in der englischen Anleitung die Frage „Do you want to block all Google Tags before consent?“, Antwort „Yes“). Mit der Voreinstellung „No“ laden die Google-Tags laut Complianz schon beim Aufruf der Seite. Quelle: https://complianz.io/simplified-guide-to-google-consent-mode-v2/ ("The steps outlined below require Complianz Premium.")
    4. Starten Sie eine neue Prüfung. (a new scan; no claim)
  - Shopify:
    1. Prüfen Sie im Code-Editor Ihres Themes, ob Google Analytics dort fest eingetragen ist, und entfernen Sie es. Quelle: https://help.shopify.com/en/manual/online-store/themes/customizing-themes/edit-code/edit-theme-code
    2. Eine Cookie-Banner-App kann Tracking-Skripte bis zur Zustimmung blockieren, zum Beispiel Consentico (laut App-Seite mit kostenlosem Tarif). Quelle: https://apps.shopify.com/consentico
    3. Starten Sie eine neue Prüfung. (a new scan; no claim)
  - Wix:
    1. Verbinden Sie Google Analytics über „Marketing-Integrationen“ in der Website-Verwaltung (unter „Google-Tag“ auf „Verknüpfen“). Quelle: https://support.wix.com/de/article/events-auf-deiner-website-mit-google-analytics-verfolgen
    2. Schalten Sie unter „Datenschutz & Cookies“ das Cookie-Hinweisbanner ein (Schieberegler „Banner anzeigen“). Laut Wix schaltet es nicht unbedingt erforderliche Cookies und Skripte ab, bis der Besucher zustimmt; Google Analytics zählt Wix zu den Analyse-Cookies. Die Basisversion des Banners ist kostenlos. Quelle: https://support.wix.com/de/article/einen-cookie-banner-auf-deiner-website-anzeigen
    3. Eigener Code gilt bei Wix ohne weitere Einstellung als notwendig und lädt laut Wix vor der Einwilligung. Steht Google Analytics zusätzlich als eigener Code auf der Seite, entfernen Sie ihn oder ordnen Sie ihn in seinen Einstellungen einer anderen Kategorie zu (in der englischen Hilfe von Wix: „Custom Code“). Quelle: https://support.wix.com/en/article/categorizing-your-custom-code
    4. Starten Sie eine neue Prüfung. (a new scan; no claim)
  - Jimdo: no confirmed steps; the tab shows the general steps.
  - Shopware: no confirmed steps; the tab shows the general steps.
- `fix-google-tag-manager`:
  - WordPress:
    1. Prüfen Sie, wo der Google Tag Manager eingebunden ist (Theme, Plugin oder eigenes Snippet), und entfernen Sie die übrigen Einbindungen, bevor Sie ihn im Einwilligungs-Plugin einrichten. Quelle: https://complianz.io/statistics-implementation/
    2. Bei Complianz setzen Sie im Snippet des Tag Managers type="text/plain" und data-category="statistics": Laut Complianz blockiert das den Tag Manager vor der Einwilligung und gibt ihn danach frei. Quelle: https://complianz.io/how-to-set-google-tag-manager-after-consent-and-is-it-needed/
    3. Bei Real Cookie Banner wählen Sie die Vorlage „Google Tag Manager“ und lassen für den Dienst einen Inhaltsblocker anlegen; die Unterstützung für den Tag Manager gehört laut Plugin-Seite zur Pro-Version. Quelle: https://devowl.io/knowledge-base/real-cookie-banner-with-google-tag-manager-google-consent-mode/ and https://wordpress.org/plugins/real-cookie-banner/ (Pro)
    4. Starten Sie eine neue Prüfung. (a new scan; no claim)
  - Shopify:
    1. Entfernen Sie einen fest eingetragenen Tag Manager aus dem Code-Editor Ihres Themes. Quelle: https://help.shopify.com/en/manual/online-store/themes/customizing-themes/edit-code/edit-theme-code
    2. Binden Sie ihn stattdessen als eigenes Pixel ein (in der englischen Hilfe von Shopify: „Customer events“) und verlangen Sie dafür die Berechtigung des Besuchers („Permission“: „Required“). In Märkten mit Einwilligungspflicht wie dem EWR läuft ein solches Pixel laut Shopify erst, wenn der Besucher die verlangten Berechtigungen erteilt hat. Quelle: https://help.shopify.com/en/manual/promoting-marketing/pixels/custom-pixels/code and https://help.shopify.com/en/manual/promoting-marketing/pixels/custom-pixels/manage
    3. Alternativ: Eine Cookie-Banner-App kann Tracking-Skripte bis zur Zustimmung blockieren, zum Beispiel Consentico (laut App-Seite mit kostenlosem Tarif). Quelle: https://apps.shopify.com/consentico
    4. Starten Sie eine neue Prüfung. (a new scan; no claim)
  - Wix:
    1. Eigener Code gilt bei Wix ohne weitere Einstellung als notwendig und lädt laut Wix vor der Einwilligung. Steht der Tag Manager als eigener Code auf der Seite, entfernen Sie ihn oder ordnen Sie ihn in seinen Einstellungen einer anderen Kategorie zu (in der englischen Hilfe von Wix: „Custom Code“). Quelle: https://support.wix.com/en/article/categorizing-your-custom-code
    2. Ist er über die Marketing-Integrationen verbunden, sammelt er laut Wix erst nach der Einwilligung Daten. Ob er vorher schon lädt, sagt Wix nicht. Starten Sie eine neue Prüfung: Sie zeigt, ob vor der Zustimmung noch eine Anfrage an googletagmanager.com geht. Quelle: https://support.wix.com/en/article/connecting-your-google-tag-manager-account-to-your-wix-site ("Google Tag Manager will only gather data after a visitor provides consent")
  - Jimdo: no confirmed steps; the tab shows the general steps.
  - Shopware: no confirmed steps; the tab shows the general steps.
- `fix-google-ads`:
  - WordPress: no confirmed steps; the tab shows the general steps.
  - Shopify:
    1. Prüfen Sie im Code-Editor Ihres Themes, ob Code von Google Ads oder AdSense dort fest eingetragen ist. Quelle: https://help.shopify.com/en/manual/online-store/themes/customizing-themes/edit-code/edit-theme-code
    2. Eine Cookie-Banner-App kann Tracking-Skripte bis zur Zustimmung blockieren, zum Beispiel Consentico (laut App-Seite mit kostenlosem Tarif). Quelle: https://apps.shopify.com/consentico
    3. Starten Sie eine neue Prüfung. (a new scan; no claim)
  - Wix:
    1. Eigener Code gilt bei Wix ohne weitere Einstellung als notwendig und lädt laut Wix vor der Einwilligung. Steht Code von Google Ads oder AdSense als eigener Code auf der Seite, entfernen Sie ihn oder ordnen Sie ihn in seinen Einstellungen einer anderen Kategorie zu (in der englischen Hilfe von Wix: „Custom Code“). Quelle: https://support.wix.com/en/article/categorizing-your-custom-code
    2. Ist Google Ads über die Marketing-Integrationen verbunden, sammelt es laut Wix erst nach der Einwilligung Daten. Ob es vorher schon lädt, sagt Wix nicht. Starten Sie eine neue Prüfung: Sie zeigt, ob vor der Zustimmung noch eine Anfrage an Google geht. Quelle: https://support.wix.com/en/article/adding-your-google-remarketing-code-to-your-wix-site ("Google Ads only gathers data after a visitor provides consent")
  - Jimdo: no confirmed steps; the tab shows the general steps.
  - Shopware: no confirmed steps; the tab shows the general steps.
- `fix-youtube-nocookie`:
  - WordPress:
    1. Das quelloffene Plugin Embed Privacy ersetzt eingebettete Inhalte wie YouTube-Videos durch einen Platzhalter; laut Plugin-Seite lädt es sie erst, wenn der Besucher das Laden externer Inhalte erlaubt. Quelle: https://wordpress.org/plugins/embed-privacy/
    2. Ein Einwilligungs-Plugin mit Inhaltsblocker tut dasselbe, zum Beispiel Complianz, das laut Plugin-Seite iFrames wie YouTube blockiert. Quelle: https://wordpress.org/plugins/complianz-gdpr/
    3. Starten Sie eine neue Prüfung. (a new scan; no claim)
  - Shopify: no confirmed steps; the tab shows the general steps.
  - Wix:
    1. Das YouTube-Element ist laut Wix nicht in die Cookie-Banner-Lösung von Wix eingebunden; das Banner allein hält es also nicht auf. Quelle: https://support.wix.com/de/article/faqs-google-wix-und-die-dsgvo
    2. Entfernen Sie das YouTube-Element (im Editor auswählen und die Entfernen-Taste drücken). Als Alternative nennt Wix Wix Video; laut Wix werden dabei keine Besucherdaten an Google in den USA übertragen. Quelle: https://support.wix.com/de/article/faqs-google-wix-und-die-dsgvo
    3. Starten Sie eine neue Prüfung. (a new scan; no claim)
  - Jimdo: no confirmed steps; the tab shows the general steps.
  - Shopware: no confirmed steps; the tab shows the general steps.

Left out after the check (the tab shows the general steps):
- Every Jimdo pair (5): the help pages of Jimdo (help.jimdo.com, legal.jimdo.com) refused automated reading (HTTP 403), so no step could be confirmed; what the search summaries say is not a source.
- The four drafts of the reference for Google Fonts on Shopify, Wix, Jimdo and Shopware are replaced (Shopify, Wix, Shopware) or left out (Jimdo): no sentence was contradicted, but these had no source: "Google Fonts kommen meist aus einer App oder aus eingefügtem Code" and the German path "Onlineshop › Themes › Code bearbeiten" (Shopify; only the English help could be read); "Google Fonts laden meist über ein eingebettetes HTML-Element oder eine App" and the removal of an app (Wix); every Jimdo sentence; "In Shopware 6 bindet das Theme die Schriften ein", "per @font-face" with the asset path of Shopware, and the cache (Shopware). The WordPress steps of the reference stay (B5 part 2: checked the same way, step 1 narrower, see "Session B5 part 2").
- Shopware × Google Analytics, Google Tag Manager, Google Ads: no page says that the built-in integration or the cookie notice of Shopware keeps these scripts from loading before consent; the only source says in general that third-party scripts must load after consent, which is the general text.
- Shopware × YouTube: the sentence "Your cookie settings prevent us from loading YouTube …" is a placeholder of a video on the documentation page itself, not a description of the YouTube element; the cookie notice is not tied to YouTube on any page.
- Shopify × YouTube: nothing documented. Shopify × Google Analytics: "Pixel von Apps richten sich nach der Einwilligung" was not confirmed (the page says events "might be restricted", not that the Google tag does not load); the app pixels of the channel "Google & YouTube" are therefore not named as a fix.
- WordPress × Google Ads: Complianz says it blocks "cookies" of AdSense, not the scripts; the setting "Do you want to block all Google Tags before consent?" needs Complianz Premium and is not said to cover AdSense.
- Wix × Google Tag Manager and Google Ads, connected through the "Marketing-Integrationen": Wix says only that they "gather data" after consent, not that they do not load before; the steps say exactly that and ask for a new scan, and only the step on own code (which loads before consent) is a fix.
- Real Cookie Banner is not named as a free option: the plugin page puts most templates of content blockers and the support of the Google Tag Manager into the Pro version.
- Status: Entwurf

### `security-headers`

- Title (B3 part 1): {present} von {total} Sicherheits-Headern gesetzt
- Was passiert: Von den {total} gängigen Sicherheits-Headern zählen wir bei Ihrer Startseite {present} als gesetzt. Welche fehlen oder nicht wirken, steht in der Anleitung.
- Warum das wichtig ist: Diese Header sind Anweisungen Ihres Servers an den Browser. Sie erschweren bekannte Angriffe, etwa das Einschleusen fremder Skripte oder das Umlenken auf eine unverschlüsselte Verbindung. Fehlen sie, entfällt dieser zusätzliche Schutz; Ihre Seite funktioniert trotzdem.
- Montageanleitung (without tabs): first "Die Header setzen Sie in der Konfiguration Ihres Servers oder im Kundenbereich Ihres Hosters. Haben Sie darauf keinen Zugriff, etwa bei einem Baukastensystem, fragen Sie Ihren Anbieter, welche Header er sendet."; then one step per header that does not count (in the order Strict-Transport-Security, Content-Security-Policy, X-Content-Type-Options, Referrer-Policy, Permissions-Policy): the title of its text and its fix, as drafted in "Security" and "Session fix-a6" above (for example "X-Content-Type-Options nicht gesetzt. Senden Sie den Header X-Content-Type-Options: nosniff. Er stört nichts, solange Ihr Server Skripte und Stylesheets mit dem richtigen Typ ausliefert."); last "Starten Sie danach eine neue Prüfung."
- Used when: the finding `security:headers` (fewer than five headers count; low risk) is among "Drei Dinge". Like every header text, none of these says that a law requires a header.
- Status: Entwurf

### `security-http-redirect-not-checked`

- Title: Weiterleitung auf https:// nicht geprüft
- Fact: Die Anfrage an Ihre Adresse mit http:// haben wir bei dieser Prüfung nicht gestellt. Ob Ihr Server auf https:// weiterleitet, wissen wir deshalb nicht.
- Fix: Starten Sie später eine neue Prüfung. Bis dahin: bitte manuell prüfen.
- Used when: the check of the http:// address did not run (`httpRedirect` `not-checked`). Without a risk.
- Status: Entwurf

### `third-party-unknown`

- Title: {service}: unbekannter Dienst, bitte manuell prüfen
- Fact: Ihre Startseite hat Anfragen an {service} gestellt, einen fremden Server, den unsere Liste nicht kennt. Ob dabei Daten an einen Anbieter gehen, der eine Einwilligung braucht, können wir deshalb nicht sagen.
- Fix: Bitte manuell prüfen: Finden Sie heraus, zu welchem Dienst dieser Server gehört, etwa mit Ihrer Webagentur oder Ihrem Hoster. Gehört er zu einem fremden Anbieter, nennen Sie ihn in Ihrer Datenschutzerklärung und klären Sie, ob er erst nach einer Einwilligung laden darf.
- Used when: a host of another registrable domain that no rule names (`known: false`); a hint without a risk. `{service}` is the host name, a string of the page (a text node only).
- Status: Entwurf

### `third-party-grey-zone`

- Title: {service}: Graubereich
- Fact: Ihre Startseite lädt Dateien von {service} ({provider}). Der Anbieter erhält dabei die IP-Adresse Ihrer Besucher. Für diesen Dienst haben wir keine Quelle, die ihn eindeutig einordnet, deshalb führen wir ihn als Graubereich und nicht als Fund.
- Fix: Nennen Sie den Dienst in Ihrer Datenschutzerklärung. Wo Sie die Einbindung selbst steuern, etwa bei Skripten aus einem öffentlichen Servernetz, können Sie die Dateien auch auf Ihren eigenen Server legen; dann geht beim Aufruf keine Anfrage an den Anbieter.
- Used when: a known service of the class `grey-zone` (public CDNs, and every service without a source for another class, product rule 2); a hint, never a finding.
- Status: Entwurf

### `third-party-unconfirmed`

- Title: {service}: Anfragen ohne Antwort, bitte manuell prüfen
- Fact: Ihre Startseite hat Anfragen an {service} ({provider}) gestellt, aber keine davon hat bei unserem Besuch eine Antwort bekommen. Ob dabei Daten beim Anbieter angekommen sind, wissen wir nicht.
- Fix: Bitte manuell prüfen: Binden Sie {service} auf Ihrer Seite ein? Dann gilt dasselbe wie für jeden solchen Dienst: Er darf erst nach der Zustimmung im Einwilligungsbanner laden.
- Used when: a known service of a class that would be a finding, whose requests got no answer (the Stückliste says "keine Antwort"); a hint without a risk.
- Status: Entwurf

### `legal-not-checked`

- Title: Pflichtangaben nicht geprüft
- Fact: Ihre Startseite konnte bei dieser Prüfung nicht gelesen werden. Die Links zu Impressum und Datenschutzerklärung und die Angaben im Impressum haben wir deshalb nicht geprüft.
- Fix: Starten Sie später eine neue Prüfung. Bis dahin gilt für diese Punkte: bitte manuell prüfen.
- Used when: the homepage was not read (`legal.homepageRead` false). Without a risk.
- Status: Entwurf

### `legal-impressum-same-page`

- Title: Impressum auf der Startseite, bitte manuell prüfen
- Fact: Der Link zum Impressum führt zu einer Stelle Ihrer Startseite. Die Angaben dort haben wir nicht einzeln geprüft, weil die Startseite auch andere Namen und Anschriften enthalten kann.
- Fix: Bitte manuell prüfen: Stehen im Abschnitt mit dem Impressum Ihre Anschrift, eine E-Mail-Adresse und, wenn es sie für Ihr Unternehmen gibt, Handelsregister und USt-IdNr?
- Used when: the Impressum link is an anchor of the homepage (state `same-page`). Without a risk.
- Status: Entwurf

### `legal-impressum-pdf`

- Title: Impressum als PDF-Datei, bitte manuell prüfen
- Fact: Der Link zum Impressum führt zu einer PDF-Datei. Ihren Inhalt lesen wir nicht, die Angaben darin haben wir deshalb nicht geprüft.
- Fix: Bitte manuell prüfen: Stehen in der Datei Ihre Anschrift, eine E-Mail-Adresse und, wenn es sie für Ihr Unternehmen gibt, Handelsregister und USt-IdNr?
- Used when: the Impressum link leads to a PDF file (state `pdf`). Without a risk.
- Status: Entwurf

### `legal-impressum-failed`

- Title: Impressum nicht lesbar, bitte manuell prüfen
- Fact: Den Link zum Impressum haben wir gefunden, die Seite dahinter aber nicht als Impressum lesen können. Sie hat zum Beispiel nicht rechtzeitig geantwortet, eine Fehlermeldung gezeigt oder keinen Hinweis auf ein Impressum enthalten.
- Fix: Bitte manuell prüfen: Öffnen Sie den Link „Impressum“ auf Ihrer Startseite und sehen Sie nach, ob er zu Ihrem Impressum führt.
- Used when: the state of the Impressum is `failed` (the page did not load, or it is no Impressum: an error page with HTTP 200, the homepage again, a page without any sign of an Impressum; fix-a3). Without a risk.
- Status: Entwurf

### `legal-impressum-not-checked`

- Title: Impressum nicht geprüft
- Fact: Den Link zum Impressum haben wir gefunden, die Seite dahinter bei dieser Prüfung aber nicht aufgerufen. Die Angaben darin sind deshalb nicht geprüft.
- Fix: Starten Sie später eine neue Prüfung. Bis dahin: bitte manuell prüfen.
- Used when: the state of the Impressum is `not-captured`. Without a risk.
- Status: Entwurf

### `legal-field-not-found`

- Title: {Angabe} im Impressum nicht gefunden, bitte manuell prüfen. {Angabe}: "Anschrift" (`address`), "E-Mail-Adresse" (`email`), "Handelsregister" (`handelsregister`), "USt-IdNr" (`ustId`), the names of the rows of the Prüfmaß.
- Fact: Im Impressum haben wir {die Angabe} nicht gefunden. Das heißt nicht, dass sie fehlt: Sie kann zum Beispiel als Bild eingebunden oder ungewöhnlich geschrieben sein.
- Fix: Bitte manuell prüfen: Steht die Angabe als Text im Impressum? Handelsregister und USt-IdNr gehören nur dann dorthin, wenn es sie für Ihr Unternehmen gibt.
- Used when: a field of the Impressum is `not-found` (product rule 3: "nicht gefunden, bitte manuell prüfen", never "fehlt"). Without a risk.
- Status: Entwurf

### `legal-datenschutz-no-link`

- Title: Link zur Datenschutzerklärung nicht gefunden, bitte manuell prüfen
- Fact: Auf der Startseite haben wir keinen Link gefunden, der zur Datenschutzerklärung führt. Er kann in einem Menü stecken, das sich erst nach einem Klick öffnet, und unsere Prüfung klickt nichts an.
- Fix: Bitte manuell prüfen: Ist ein Link „Datenschutz“ oder „Datenschutzerklärung“ ohne weiteren Klick sichtbar, etwa in der Fußzeile? Wenn nicht, setzen Sie ihn dort auf jeder Seite.
- Used when: no link to a Datenschutzerklärung on the homepage. Without a risk (product rule 3: only the missing Impressum link has a risk).
- Status: Entwurf

### `legal-accessibility-statement-not-found`

- Title: Erklärung zur Barrierefreiheit nicht gefunden, bitte manuell prüfen
- Fact: Auf der Startseite haben wir keinen Link zu einer Erklärung zur Barrierefreiheit gefunden. Ob Ihre Website eine braucht, hängt davon ab, ob das BFSG für Ihr Angebot gilt; das zeigt das BFSG-Prüfschema.
- Fix: Bitte manuell prüfen: Gilt das BFSG für Ihr Angebot, verlinken Sie die Erklärung zur Barrierefreiheit auf jeder Seite, etwa in der Fußzeile neben Impressum und Datenschutz.
- Used when: the site looks like a shop and no link to an accessibility statement was found (the decided wording of the Prüfmaß, conflict 14 of `docs/report-schema.md`). Without a risk.
- Status: Entwurf

### Notices of the report (`report-quick-incomplete`, `report-blocked`, `report-not-allowed`, `report-failed`, `report-page-almost-empty`)

Their texts are the lines of "The note under the head" (Session B3 part 2) and of `report-page-almost-empty` (fix-a1); listed here so that every text id of the builder has a section.

- Status: Entwurf

### Sources of the general texts

Each opened by the second helper (step 5), with the decisive sentence:
- Google, "Consent mode overview" (basic: "you prevent Google tags from loading until a user interacts with a consent banner", "This setup transmits no data to Google prior to user interaction with the consent banner"; advanced: "Google tags load when a user opens the website or app"): https://developers.google.com/tag-platform/security/concepts/consent-mode
- Klaro! ("This project is licensed under a BSD-3 license", "Free and Open Source"): https://github.com/kiprotect/klaro; `klaro-readme` in `docs/rules-sources.md`.
- The consent tools block until consent, by their vendors: CCM19 ("Block cookies & scripts that require consent"): https://www.ccm19.de/en/; Cookiebot ("Cookies are blocked before consent is given"): https://wordpress.org/plugins/cookiebot/; Usercentrics (Smart Data Protector "blocks third-party technologies you added to your website" until consent): https://usercentrics.com/smart-data-protector/
- Google Fonts ("You can download all Google Fonts in a simple ZIP snapshot", "you can self-host"): https://github.com/google/fonts (the FAQ of fonts.google.com loads by script and could not be read).
- YouTube: the claim "Er ändert, was YouTube speichert" of the first draft was not confirmed (YouTube Help says only that views in the privacy-enhanced mode do not influence the viewer's experience on YouTube) and is gone; the step now says what the scan measures (a request to youtube-nocookie.com on the visit).

## Session B5 part 2 (25.11.2026)

### The list of manual checks and hints ("Bitte selbst prüfen")

Fedor's decision: the manual checks and the hints get texts of their own in the report, as a list under the finding details, one short text per item; the same hint for several items once, as a group. A state without design (`/bericht/beispiel/pruefen-und-hinweise`), built from elements of bericht.html. The titles and texts follow the drafts of their text ids above, shortened to one text that says what to check; the tag says "bitte manuell prüfen" (kind `manual`) or "kein Fund" (kind `hint`; not "Hinweis", the label of the note box of the report), so the titles drop that phrase. `web/lib/report-checks-texts.ts`; the test `web/test/report-checks.test.tsx` checks that every text id of a manual check or a hint has a title and a text.

- Heading: Bitte selbst prüfen. Next to it: „1 Punkt“ / „{n} Punkte“.
- Tags: „bitte manuell prüfen“ (manual), „kein Fund“ (hint).
- `legal-impressum-no-link` (only when it is not among "Drei Dinge"; since session C0 never in the list: with its risk it always gets a card of its own): Impressum-Link nicht gefunden. Ist der Link „Impressum“ auf Ihrer Startseite ohne weiteren Klick sichtbar, etwa in der Fußzeile? Unsere Prüfung öffnet keine Menüs.
- `legal-impressum-no-link-empty-page`: Impressum-Link nicht gefunden. Die Seite zeigte bei unserem Besuch fast keinen Inhalt. Öffnen Sie Ihre Startseite in einem Browser und prüfen Sie, ob der Link „Impressum“ ohne weiteren Klick sichtbar ist.
- `legal-impressum-no-link-links-cut`: Impressum-Link nicht gefunden. Wir haben nicht alle Links Ihrer Startseite gelesen. Ist der Link „Impressum“ ohne weiteren Klick sichtbar?
- `legal-impressum-no-link-quick`: Impressum-Link im HTML-Quelltext nicht gefunden. Die Schnellprüfung sieht keine Links, die erst ein Skript im Browser aufbaut. Öffnen Sie Ihre Startseite in einem Browser und sehen Sie nach, ob der Link „Impressum“ ohne weiteren Klick sichtbar ist.
- `legal-impressum-same-page`: Impressum auf der Startseite. Stehen im Abschnitt mit dem Impressum Ihre Anschrift, eine E-Mail-Adresse und, wenn es sie für Ihr Unternehmen gibt, Handelsregister und USt-IdNr.?
- `legal-impressum-pdf`: Impressum als PDF-Datei. Den Inhalt der Datei lesen wir nicht. Stehen darin Ihre Anschrift, eine E-Mail-Adresse und, wenn es sie für Ihr Unternehmen gibt, Handelsregister und USt-IdNr.?
- `legal-impressum-failed`: Impressum nicht lesbar. Öffnen Sie den Link „Impressum“ auf Ihrer Startseite und sehen Sie nach, ob er zu Ihrem Impressum führt.
- `legal-field-not-found`: one field „{Angabe} im Impressum nicht gefunden“, several „Im Impressum nicht gefunden: {Angaben}“ (Anschrift, E-Mail-Adresse, Handelsregister, USt-IdNr.). Text: Steht die Angabe als Text im Impressum? Sie kann zum Beispiel als Bild eingebunden oder ungewöhnlich geschrieben sein. Handelsregister und USt-IdNr. gehören nur dann dorthin, wenn es sie für Ihr Unternehmen gibt. (Several: „Stehen diese Angaben … Sie können …“.)
- `legal-datenschutz-no-link`: Link zur Datenschutzerklärung nicht gefunden. Ist ein Link „Datenschutz“ oder „Datenschutzerklärung“ ohne weiteren Klick sichtbar, etwa in der Fußzeile? Unsere Prüfung öffnet keine Menüs.
- `legal-datenschutz-uncertain`: Link zum Datenschutz: Ziel unklar. Öffnen Sie den Link „Datenschutz“ auf Ihrer Startseite. Steht dort die Datenschutzerklärung Ihrer Website, ist nichts zu tun; wenn nicht, verlinken Sie sie gut sichtbar, zum Beispiel in der Fußzeile.
- `legal-accessibility-statement-uncertain`: Link zur Barrierefreiheit gefunden. Öffnen Sie den Link und prüfen Sie, ob dort die Erklärung zur Barrierefreiheit steht und nicht etwa eine Leistungsseite.
- `legal-accessibility-statement-not-found`: Erklärung zur Barrierefreiheit nicht gefunden. Gilt das BFSG für Ihr Angebot, verlinken Sie die Erklärung zur Barrierefreiheit auf jeder Seite, etwa in der Fußzeile neben Impressum und Datenschutz. Ob es gilt, zeigt das BFSG-Prüfschema.
- `third-party-frame-unknown`: one „{Dienst}: Herkunft der Anfrage unklar“, several „Herkunft der Anfragen unklar: {Dienste}“. Text: Binden Sie diesen Dienst selbst ein? Wenn nicht, gehört die Anfrage zu einem eingebetteten Inhalt eines anderen Anbieters, etwa einem Formular oder einem Video. (Several: „diese Dienste … gehören die Anfragen …“.)
- `third-party-unknown`: one „{Dienst}: unbekannter Dienst“, several „Unbekannte Dienste: {Dienste}“. Text: Finden Sie heraus, zu welchem Dienst dieser Server gehört, etwa mit Ihrer Webagentur oder Ihrem Hoster. Gehört er zu einem fremden Anbieter, nennen Sie ihn in Ihrer Datenschutzerklärung und klären Sie, ob er erst nach einer Einwilligung laden darf. (Several: „zu welchen Diensten diese Server gehören … Gehört einer …“.)
- `third-party-grey-zone`: one „{Dienst}: Graubereich“, several „Graubereich: {Dienste}“. Text: Der Anbieter erhält die IP-Adresse Ihrer Besucher. Nennen Sie den Dienst in Ihrer Datenschutzerklärung. Dateien aus einem öffentlichen Servernetz können Sie auch auf Ihren eigenen Server legen. (Several: „Die Anbieter erhalten … Nennen Sie diese Dienste …“.)
- `third-party-unconfirmed`: one „{Dienst}: Anfragen ohne Antwort“, several „Anfragen ohne Antwort: {Dienste}“. Text: Ob dabei Daten beim Anbieter angekommen sind, wissen wir nicht. Binden Sie den Dienst auf Ihrer Seite ein, darf er erst nach der Zustimmung im Einwilligungsbanner laden. (Several in the plural.)
- `a11y-frame-not-checked`: Eingebetteter Bereich nicht geprüft. Ein eingebetteter Bereich (iframe) nimmt {share} % des ersten Bildschirms ein; die Prüfung gilt nur für den Rest der Seite. Prüfen Sie ihn mit einem Werkzeug wie WAVE oder Lighthouse, oder fragen Sie seinen Anbieter nach der Barrierefreiheit.
- `a11y-image-alt-decorative`: „{count} Bilder als Schmuckbilder markiert“ / „Ein Bild als Schmuckbild markiert“. Ein Screenreader überspringt solche Bilder. Zeigt eines davon etwas Wichtiges, etwa ein Produkt oder Ihr Team, tragen Sie dort einen kurzen Alternativtext ein.
- `a11y-manual-check`: one check „{Prüfung}: Barriere unklar“, several „Barriere unklar: {Prüfungen}“ (Kontrast, Bilder, Formularfelder, Links, Schaltflächen, Seitensprache). An einigen Stellen konnte die automatische Prüfung nicht entscheiden, ob eine Barriere besteht. Prüfen Sie diese Stellen von Hand oder mit einem Werkzeug wie WAVE.
- `a11y-manual-check-contrast`: „Kontrast an {count} Stellen unklar“ / „Kontrast an einer Stelle unklar“. Bei Text über einem Bild oder einem Farbverlauf kann die automatische Prüfung den Kontrast nicht messen. Prüfen Sie diese Stellen von Hand; oft hilft eine einfarbige, halbtransparente Fläche hinter dem Text.
- `security-https-manual`: Verschlüsselung unklar. Rufen Sie Ihre Seite mit https:// auf und prüfen Sie, ob der Browser die Verbindung als sicher anzeigt.
- `security-http-redirect-manual`: Weiterleitung auf https:// unklar. Fragen Sie Ihren Hoster, ob eine Weiterleitung von http:// auf https:// eingerichtet ist. Ein Test im eigenen Browser sagt wenig, weil manche Browser von sich aus auf https:// wechseln.
- `security-http-redirect-in-page` (hint): Weiterleitung auf https:// erst im Browser. Nötig ist hier nichts. Sauberer ist eine dauerhafte Weiterleitung des Servers (Statuscode 301); bei vielen Hostern ist das eine Einstellung im Kundenbereich.
- `security-http-unavailable` (hint): Unter http:// nicht erreichbar. Nötig ist hier nichts: Unverschlüsselt lässt sich Ihre Seite dann gar nicht aufrufen. Damit alte http://-Links nicht auf einer Fehlermeldung enden, können Sie eine Weiterleitung auf https:// einrichten.
- `security-headers` (manual, when every open header is undecided): Sicherheits-Header: Wirkung unklar. Bei mindestens einem Header konnten wir nicht feststellen, ob er wirkt. Lassen Sie die Header Ihrer Startseite von Ihrem Hoster oder Ihrer Agentur prüfen.
- An item whose text id the page does not know: „Weiterer Punkt“; „Hier war die automatische Prüfung unsicher. Bitte prüfen Sie diesen Punkt selbst.“ (manual) or „Ein Hinweis der Prüfung, kein Fund.“ (hint).
- Not in the list: the parts that were not checked (kind `not-checked`), which the Prüfmaße and the notes say; Fedor's decision names manual checks and hints.
- Status: Entwurf

### The three WordPress steps of Google Fonts of the reference (Fedor: source next to it or the step goes)

- Checked by the rules of the session of the fix texts: one helper looked for official sources, a second tried to refute each step. Step 1 stands only narrower: no official page says that the font is "oft … in den Theme-Einstellungen unter „Typografie“"; the WordPress documentation names "Typography" in the styles of block themes, and the German core translates it „Typografie“. Step 2 stands as written (OMGF, free, and Local Google Fonts on wordpress.org; the Font Library of WordPress core also stores Google Fonts on the site's own server). Step 3 is a new scan. The steps with their sources: "Steps by system of the five services" above. The comparison with the reference puts the narrower step 1 into bericht.html (`decidedWording`, web/scripts/image-diff.ts).
- Status: Entwurf (steps 2 and 3 are the reference's final text)

## Session C0 (26.11.2026)

### The cards of the other findings with a risk ("Weitere Punkte mit Risiko")

Fedor's answer 2 of B5 part 2: every finding with a risk beyond "Drei Dinge" gets a full card like the three of the plan, under a heading of its own after them and before "Bitte selbst prüfen". A state without design (`/bericht/beispiel/weitere-funde`), built from elements of bericht.html: the head of a section with its count, as the Stückliste has it ("5 Dienste gefunden"), and the finding details. The cards carry the texts of their text ids above ("Was passiert", "Warum das wichtig ist", the steps); only the heading is new. `web/lib/report-detail-texts.ts` (`moreHeading`, `moreCount`).

- Heading: Weitere Punkte mit Risiko. Next to it: „1 Punkt“ / „{n} Punkte“.
- Status: Entwurf

### The names of the tab lists (session C0 part 2)

Fedor's answer 2 of C0: "System wählen" of the reference plus the title of the card, so every tab list of a page has a name of its own. Not visible; a screen reader reads it when it reaches the tabs. `web/lib/report-detail-texts.ts` (`tablistLabel`), `web/components/report/fix-tabs.tsx`.

- Name: „System wählen: {Titel der Karte}“, for example „System wählen: Google Fonts laden vor der Einwilligung“.
- Status: Entwurf (the colon; the words are those of the reference and of the card)

## Session C2 (26.11.2026)

### `report-truncated-page`: a page the quick check read only up to its limit of elements

Fedor's answer 2 after C1: the quick check's HTML reader builds at most 20,000 elements and marks the page as read only in part (`truncated.page`: `homepage-elements`, `impressum-elements`). A new line in the existing note under the head of the report (`web/lib/report-texts.ts`, `truncatedPage`); it stands instead of the lines of the text and links cut of the same page, whose limits the page need not have reached.

- Text (`homepage-elements`): Die Startseite ist für die Schnellprüfung zu umfangreich (mehr als 20.000 HTML-Elemente). Der Rest der Seite wurde nicht gelesen.
- Text (`impressum-elements`): Das Impressum ist für die Schnellprüfung zu umfangreich (mehr als 20.000 HTML-Elemente). Der Rest der Seite wurde nicht gelesen.
- Used when: `truncated.page` names the part (only a quick check; the browser has no such limit).
- Status: Entwurf

### "So prüfen wir": requests a page makes later (for the page of stage C, not built yet)

Fedor's answer 3 after C1: what the scan cannot see of a page that calls a service late. Since C2 the waiting ends on a quiet network (1.5 s without a request) only 3 s after the start at the earliest (`CAPTURE_SETTINGS.minObserveMs`), and at 15 s in any case (`maxWaitMs`).

- Text: Wir beobachten Ihre Startseite mindestens 3 Sekunden lang und danach so lange, bis 1,5 Sekunden lang keine Anfrage mehr läuft, höchstens 15 Sekunden. Dienste, die Ihre Seite erst später lädt, sieht unsere Prüfung nicht. Ein Bericht ohne fremde Dienste heißt deshalb nicht, dass Ihre Seite nie welche lädt.
- Used when: the page "So prüfen wir" of stage C, in the part about the limits of the scan.
- Status: Entwurf

## Session C3 (26.11.2026)

ALTCHA on the start of a scan (owner decision of 26.11.2026). States without design, in the style of the form's message (`web/lib/scan-texts.ts`, `SCAN_TEXTS.form` and `SCAN_TEXTS.noscript`). All of them for the native speaker of stage C.

### `form.pending`: while the browser solves the challenge and the start is answered

- Text: Prüfung wird gestartet.
- Used when: after "Website prüfen", in a status region under the button, until the scan screen opens or a message comes (usually under a second; on a slow phone about one).
- Status: Entwurf (the words of the brief of stage C)

### `form.verification`: the security task did not work

- Text: Die Prüfung ließ sich nicht starten. Bitte laden Sie die Seite neu und versuchen Sie es noch einmal.
- Used when: the API refused the solution (403 `verification-failed`: missing, wrong, expired or used twice), or the browser found none (no web workers, no Web Crypto, more than 30 s).
- Status: Entwurf

### `form.noscript`: the home page without JavaScript

- Text: Für die Prüfung braucht diese Seite JavaScript. Bitte schalten Sie JavaScript ein und laden Sie die Seite neu.
- Used when: under the form, in a `<noscript>` element (backlog of B2 part 2).
- Status: Entwurf

### `noscript`: the scan screen without JavaScript

- Text: Den Stand der Prüfung zeigt diese Seite nur mit JavaScript. Bitte schalten Sie JavaScript ein und laden Sie die Seite neu.
- Used when: under the empty status line of the scan screen (`/pruefung?id=…`), in a `<noscript>` element.
- Status: Entwurf

## Session C4 (27.11.2026): the legal pages of our own site

The Impressum (`/impressum`), the Datenschutzerklärung (`/datenschutz`) and the Erklärung zur Barrierefreiheit (`/barrierefreiheit`), linked from the footer of every page. **Every text of the three pages is a draft written by the agent. It is not legal advice and not a reviewed legal text.** Fedor reads it first, the native speaker of stage C reviews the German, and the open legal points below are Fedor's to decide (a lawyer's look is his choice). Pages without design, built from the components of the reference (header and main navigation, the heading, lead, box headings and lists of `bfsg.html`, the footer); Fedor looks at them before the merge.

The texts live in `web/lib/legal-texts.ts`; a unit test (`web/test/legal.test.tsx`) checks that every text of the pages stands below word for word. Values in braces come from the owner file `web/content/owner.json`, which Fedor fills in and commits himself; until then it holds placeholders (`[PLATZHALTER: …]`, shown on the pages as they are), and the production build fails while one is left in it or in the legal pages. A line or section with an optional field (phone, USt-IdNr.) is left out when Fedor leaves that field empty.

### Placeholders left (the production build fails until each is filled)

- `web/content/owner.json` (Fedor): `name`, `street`, `postalCode` (five digits), `city`, `email` (the address for enquiries, also the contact of the Datenschutzerklärung and of the Erklärung zur Barrierefreiheit), `phone` (a number, or "" to leave the line out), `vatId` (DE and nine digits, or "" to leave the section out), `emailProvider` (the provider of the mailbox of that address, with its seat, in one line: the Datenschutzerklärung names it as the recipient of e-mails), `supervisoryAuthority.name`, `supervisoryAuthority.address` (one line), `supervisoryAuthority.website` (https://).
- Done in C5 (01.12.2026): `web/lib/legal-texts.ts`, the paragraph on the notification of new leads in "Anfragen über das Formular" (section "Session C5" below).

### Open points for Fedor and the review (the drafts take the choice named first)

- Telefon in the Impressum: optional field. § 5 Abs. 1 Nr. 2 DDG asks for a quick electronic contact and direct communication including the e-mail address; the CJEU (C-298/07, 16.10.2008) accepted a second channel other than the phone, such as an electronic enquiry form. Fedor answers only by e-mail (owner decision of 19.11.2026); whether the lead form of C5 is enough as the second channel is for the review. Decided on 30.11.2026 (Fedor, message of C6): the phone field stays empty; the review decides finally.
- Not in the Impressum: a person responsible under § 18 Abs. 2 MStV (only for journalistic-editorial offers; "So prüfen wir" and the BFSG page are taken as information about the service, not as such an offer); a note on consumer dispute resolution under § 36 VSBG (the duty starts above ten employees); a link to the EU ODR platform (the platform was closed on 20.07.2025, Regulation (EU) 2024/3228); a Handelsregister entry (none for a freelancer). Each to confirm in the review.
- Legal bases: the check of a website Art. 6 Abs. 1 lit. b DSGVO (the service the visitor asks for), the data of the checked sites, the visitor hash, ALTCHA and the delivery of the pages lit. f, the lead form lit. b or f. To confirm in the review.
- Data of the checked sites (Fedor's addition): the sentence "diese Erklärung ist die Information nach Art. 14 DSGVO" relies on publishing the information instead of telling each person (Art. 14 Abs. 5 lit. b DSGVO). To confirm in the review.
- No data protection officer is named (none is appointed; the thresholds of Art. 37 DSGVO and § 38 BDSG are not reached by one person). The text says nothing about it; to confirm.
- Cloudflare: the address (101 Townsend St., San Francisco), that its Data Processing Addendum covers the free self-serve plans, its certification under the EU-U.S. Data Privacy Framework and the standard contractual clauses of the addendum are taken from Cloudflare's public documents as the agent knows them; check them on Cloudflare's current pages and in the list of the Data Privacy Framework before the launch (Fedor, 30.11.2026: in C7, `docs/backlog.md`). Checked in C7 (01.12.2026): the address, the addendum for the free self-serve plans, the certification (active, next date 15.09.2027) and the clauses hold; Cloudflare's retention, its network data and the DNS service were corrected (section "Session C7"; every fact with its link in `docs/rules-sources.md`, "Cloudflare in the Datenschutzerklärung").
- "Datenbank von Cloudflare (D1), die auf die EU beschränkt ist" holds only when Fedor creates the real database with the EU jurisdiction (`npx wrangler d1 create website-check --jurisdiction=eu`; a jurisdiction can only be set when the database is created, https://developers.cloudflare.com/d1/configuration/data-location/). `docs/backlog.md` (C9) carries this into the runbook.
- The country of the browser: "bei unseren Messungen lagen sie in verschiedenen Ländern der EU" is what the measurements saw (Netherlands, Italy, Austria, Sweden; A2, A3, A5, C1), not a promise of Cloudflare.
- Time Travel: deleted rows of D1 can be restored for 7 days on the free plan (https://developers.cloudflare.com/d1/reference/time-travel/); the text says so and promises to use it only after an error. Decided on 30.11.2026 (Fedor, message of C6): the sentence stays.
- E-mail correspondence: "solange er für Ihre Anfrage und einen möglichen Auftrag nötig ist und gesetzliche Aufbewahrungspflichten es verlangen" is deliberately general (retention duties of tax and commercial law depend on Fedor's business); Fedor decides.
- Erklärung zur Barrierefreiheit: voluntary, so it names no conciliation body and no market surveillance authority. Whether the BFSG applies to the service is not claimed either way. "Stand: November 2026" on all three pages: update it when a text changes.
- After the review of this session (a second reader against the code): the storage in the browser (`sessionStorage`, the name of the site for the heading and the key to cancel) is put under § 25 Abs. 2 Nr. 2 TDDDG; the scan screen works without it (the heading then waits for the API, "Prüfung abbrechen" only leads home), so whether it is "unbedingt erforderlich" is for the review. Cloudflare's own retention of the request data of a page visit, and whether Cloudflare is itself controller for some of its network and security data (so that "in unserem Auftrag" would be too broad), are taken from Cloudflare's documents before the launch. The DNS lookup of the entered host name goes to Cloudflare's public resolver (`cloudflare-dns.com`, 1.1.1.1), which may fall under Cloudflare's own terms for that resolver rather than under the Data Processing Addendum; to check. (C7: both checked and written into the text; section "Session C7".) "Bei der Entwicklung prüfen wir …" describes the routine of the sessions (the standard checks before every merge), not a promise for every release.
- The production build warns (does not fail) when a value of the owner file looks like example data ("Muster", "Beispiel", "example", "TODO", "xxx", a reserved domain): a real value may hold such a word.
- Words to look at for the native speaker: "Programm" for a Worker and the Durable Object, "Rechtsraum „EU“" for the jurisdiction, "Hashwert", "pseudonymes Datum", "Sicherheitsaufgabe".

### Where each statement of the Datenschutzerklärung comes from

- No cookies, no analytics, no third-party requests: the CSP of every page (`worker/src/api/site-headers.ts`, `default-src 'none'`, every source `'self'`), the self-hosted fonts (`web/app/fonts.ts`), `npm run self-scan` (0 third-party services) and the checks (0 requests to other hosts).
- Workers Logs off: `observability` of `worker/wrangler.jsonc` and `worker/wrangler.scanner.jsonc` (enabled false, logs false, invocation logs false, traces false); no `console.*` in `worker/src` and in `scanner/src` outside `local/`.
- The check: the homepage and the Impressum only, no click, no consent (`scanner/src/capture/*`, brief product rule 1); the checked site sees the browser's address, not the visitor's (the browser runs on Cloudflare); the quick check without a browser (`scanner/src/quick/`); the DNS lookup of the host name over DNS-over-HTTPS at Cloudflare (`scanner/src/security/doh.ts`); the address and the cancel tokens in the queue object's storage while the scan waits or runs, deleted when it ends (`worker/src/queue/core.ts`); the country of the browser only in a check with a browser (`worker/src/capture/visit.ts`).
- The Durable Object in the EU jurisdiction: `queueStub` in `worker/src/app.ts` (`namespace.jurisdiction('eu')`).
- The report: random id of 128 bits (`worker/src/api/ids.ts`); readable by anyone with the id, no list of reports (`worker/src/api/router.ts`); `noindex` (the header `X-Robots-Tag` of `/bericht`, `/pruefung` and the API, and the robots meta of both pages); the 24-hour cache reuses only full checks (`CACHE_CONDITION`, `worker/src/db/store.ts`); deleted after 30 days by the daily cron (`purgeExpired`, `DAILY_CRON`, this session).
- Data of the checked sites: `legal.fields.*.quote` (address, e-mail, Handelsregister, USt-IdNr.), `legal.*.text` and `.href`, `services[].hosts`, `evidence.html` (at most 200 characters), `security.headers[].value` (`scanner/schema/report.v1.schema.json`, `docs/report-schema.md`).
- The visitor hash: HMAC-SHA-256 with `RATE_LIMIT_SECRET` over the salt of the UTC day and the address (IPv6: its /56), the state encrypted (AES-GCM), the salt and the rows of earlier days deleted by the first start of a new day and by the hourly cron (`worker/src/api/rate-limit.ts`, migrations 0003 and 0004, `docs/d1.md`).
- The counters in memory: `worker/src/api/visitor-limits.ts` (by the visitor key of the connection; since this session a bucket is dropped at the next call once it is a minute old, the longest refill time).
- ALTCHA: `worker/src/queue/altcha.ts` (challenge signed with `ALTCHA_HMAC_KEY`, five minutes, the nonce of an accepted solution kept until it expired and deleted by a later accepted solution), `web/lib/altcha.ts` (no cookie, web workers of our own build).
- The browser's storage: `web/lib/scan-store.ts` (`sessionStorage`, key `wc-scan:<id>`, the display host and the cancel token, removed when the scan ends or is cancelled).
- The lead form: brief of stage C, C5 (fields Name, E-Mail, Website, Nachricht; the report link; 30 days in D1); the table `leads` of migration 0001; deleted after 30 days by the daily cron (this session).
- "30 Tage, spätestens am 31. Tag": the daily cron runs at 02:30 UTC and deletes what was created more than 30 days before that moment, so a report made right after a run goes at the run 31 days later (`DAILY_CRON`, `purgeExpired`).
- E-mails to us: they are not stored by the service; they lie at the provider of Fedor's mailbox (`emailProvider` of the owner file).
- Axe "alle Regeln, die dort standardmäßig aktiv sind" and the contrast of 4.5 : 1, 3 : 1 for large text: `web/scripts/a11y.ts`, `report-check.ts`, `scan-check.ts`.

### The texts of the three pages

#### Page /impressum

- Titel des Tabs: Impressum, Website-Check DE
- Überschrift: Impressum (mit weichem Trennstrich: Impressum)
- Vorspann: Angaben zum Anbieter dieser Website nach § 5 Digitale-Dienste-Gesetz (DDG).

##### Anbieter

{Name}  
{Straße und Hausnummer}  
{PLZ} {Ort}

##### Kontakt

E-Mail: {E-Mail}  
Telefon: {Telefon, optional}

Anfragen beantworten wir per E-Mail.

##### Umsatzsteuer

Umsatzsteuer-Identifikationsnummer nach § 27a Umsatzsteuergesetz: {USt-IdNr., optional}

##### Über dieses Angebot

Website-Check DE ist eine kostenlose automatische Schnellprüfung von Websites. Ein Bericht beschreibt technische Befunde und allgemeine Risiken. Er ist keine Rechtsberatung und kein vollständiges Audit.

Wie wir mit Daten umgehen, steht in der Datenschutzerklärung (Link zu /datenschutz).

Letzte Zeile: Stand: November 2026

#### Page /datenschutz

- Titel des Tabs: Datenschutzerklärung, Website-Check DE
- Überschrift: Datenschutzerklärung (mit weichem Trennstrich: Datenschutz|erklärung)
- Vorspann: Hier steht, welche Daten Website-Check DE verarbeitet, wozu, auf welcher Rechtsgrundlage und wie lange.

##### Verantwortlicher

Verantwortlich für die Verarbeitung personenbezogener Daten auf dieser Website ist:

{Name}  
{Straße und Hausnummer}  
{PLZ} {Ort}  
E-Mail: {E-Mail}

Für Fragen zum Datenschutz und zur Ausübung Ihrer Rechte genügt eine E-Mail an diese Adresse.

##### Das Wichtigste in Kürze

- Unsere Seiten setzen keine Cookies und nutzen keine Dienste für Analyse oder Werbung.
- Unsere Seiten laden keine Schriften, Skripte oder Bilder von anderen Anbietern.
- Ihre IP-Adresse speichern wir nicht. Gegen Missbrauch speichern wir nur einen pseudonymen Wert, der am nächsten Tag gelöscht wird.
- Berichte und Anfragen über das Formular löschen wir nach 30 Tagen automatisch, spätestens am 31. Tag.
- Die Programme und Daten des Dienstes liegen bei Cloudflare, E-Mails an uns bei unserem E-Mail-Anbieter.

##### Aufruf der Website

Die Website und ihre Programme laufen bei Cloudflare, Inc., 101 Townsend St., San Francisco, CA 94107, USA („Cloudflare“). Wenn Sie eine Seite aufrufen, verarbeitet Cloudflare die technisch nötigen Daten Ihrer Anfrage, darunter Ihre IP-Adresse, die aufgerufene Adresse, die Uhrzeit und Angaben Ihres Browsers, um Ihnen die Seite auszuliefern und das Netz vor Angriffen zu schützen. Eine feste Frist, nach der diese Daten gelöscht werden, nennt Cloudflare nicht: Nach seinen Datenschutzbestimmungen bewahrt Cloudflare Daten so lange auf, wie es für seine geschäftlichen Zwecke oder gesetzliche Pflichten nötig ist.

Die Protokolle unserer Programme bei Cloudflare (Workers Logs) haben wir abgeschaltet. Bei einem Seitenaufruf sehen wir selbst keine Daten über Sie.

Cloudflare verarbeitet die Daten in unserem Auftrag (Art. 28 DSGVO) nach seinem Vertrag zur Auftragsverarbeitung. Cloudflare, Inc. ist nach dem EU-U.S. Data Privacy Framework zertifiziert; für eine Übermittlung in die USA gilt daher der Angemessenheitsbeschluss der EU-Kommission (Art. 45 DSGVO), ergänzend die Standardvertragsklauseln des Vertrags.

Aus den Daten des Netzverkehrs erstellt Cloudflare außerdem eigene Daten, etwa Statistiken über Aufrufe und Fehler sowie Bewertungen von IP-Adressen nach ihrem Risiko. Diese eigenen Daten darf Cloudflare nach seinen Vertragsbedingungen selbst nutzen, um seine Dienste bereitzustellen, zu pflegen, weiterzuentwickeln und zu verbessern; dafür gelten die Datenschutzbestimmungen von Cloudflare.

Rechtsgrundlage ist Art. 6 Abs. 1 lit. f DSGVO. Unser berechtigtes Interesse ist eine sichere und schnelle Auslieferung der Website.

##### Prüfung einer Website

Wenn Sie eine Adresse eingeben und „Website prüfen“ drücken, verarbeiten wir diese Adresse und starten die Prüfung. Ein Browser bei Cloudflare (Browser Run) öffnet die Startseite und, wenn sie darauf verlinkt, das Impressum der Website. Er klickt nichts an und stimmt in keinem Einwilligungsbanner zu. Die geprüfte Website sieht dabei nicht Ihre IP-Adresse, sondern die des Browsers bei Cloudflare. Vorher fragt unser Programm den öffentlichen DNS-Dienst von Cloudflare (1.1.1.1) nach den Servern dieser Adresse, um interne Netze als Ziel auszuschließen. Der DNS-Dienst erhält dabei nur den Domainnamen aus der eingegebenen Adresse, nicht Ihre IP-Adresse. Für diesen öffentlichen Dienst gelten die Datenschutzbestimmungen von Cloudflare; nach eigenen Angaben speichert Cloudflare dort die IP-Adresse des Absenders nur gekürzt und löscht sie innerhalb von 25 Stunden.

Die Prüfungen steuert ein Programm, das bei Cloudflare läuft und auf Rechenzentren in der EU beschränkt ist (ein Durable Object im Rechtsraum „EU“). Der Browser läuft in Rechenzentren von Cloudflare; bei unseren Messungen lagen sie in verschiedenen Ländern der EU. Das Land kann wechseln; bei einer Prüfung mit Browser nennt es der Bericht. Ist der Browser für den Tag ausgelastet, lädt eine Schnellprüfung ohne Browser nur den Quelltext und die HTTP-Header von Startseite und Impressum.

Solange eine Prüfung wartet oder läuft, liegt die Adresse mit dem Schlüssel zum Abbrechen in der Warteschlange dieses Programms. Ist die Prüfung fertig, wird beides dort gelöscht.

Das Ergebnis speichern wir als Bericht in einer Datenbank von Cloudflare (D1), die auf die EU beschränkt ist: die geprüfte Adresse, die Zeiten der Prüfung, Land und Rechenzentrum des Browsers und die Befunde mit ihren Belegen.

Jeder Bericht hat einen zufälligen Link, der sich nicht erraten lässt. Wer diesen Link hat, kann den Bericht lesen. Wir veröffentlichen Berichte nicht und verlinken sie nirgends, und Suchmaschinen sollen sie nicht aufnehmen. Wer dieselbe Website innerhalb von 24 Stunden noch einmal prüft, bekommt den vorhandenen Bericht einer vollständigen Prüfung und sieht, wann er erstellt wurde; wer die erste Prüfung gestartet hat, wird nirgends festgehalten.

Jeder Bericht wird nach 30 Tagen automatisch gelöscht. Die Löschung läuft einmal am Tag (um 2:30 Uhr UTC), ein Bericht ist also höchstens 31 Tage abrufbar.

Rechtsgrundlage ist Art. 6 Abs. 1 lit. b DSGVO: Die Prüfung ist die Leistung, die Sie mit dem Start anfordern.

##### Angaben aus geprüften Websites

Ein Bericht enthält Angaben, die auf der geprüften Website öffentlich stehen: wörtliche Zitate aus ihrem Impressum (Anschrift, E-Mail-Adresse, Handelsregister und Umsatzsteuer-Identifikationsnummer), die Texte und Adressen der Links zu Impressum, Datenschutzerklärung und Erklärung zur Barrierefreiheit, die Adressen der Dienste, die die Seite lädt, und kurze Auszüge aus ihrem Quelltext. Das können personenbezogene Daten der Menschen hinter der Website sein, etwa Namen, Anschriften und E-Mail-Adressen von Selbstständigen und von Personen, die im Impressum kleiner Unternehmen genannt sind.

Quelle sind die öffentlich erreichbare Startseite und das Impressum der geprüften Website (Art. 14 Abs. 2 lit. f DSGVO).

Zweck: Der Bericht zeigt genau, was die Prüfung gefunden hat und wo, damit es sich nachprüfen lässt.

Rechtsgrundlage ist Art. 6 Abs. 1 lit. f DSGVO. Das berechtigte Interesse ist die Prüfung von Pflichtangaben, die eine geschäftliche Website nach § 5 DDG für alle lesbar veröffentlichen muss. Wir übernehmen nur, was dort öffentlich steht, und sammeln keine weiteren Daten über die genannten Menschen.

Die Angaben stehen nur im Bericht und werden mit ihm gelöscht, nach 30 Tagen, spätestens am 31. Tag. Wer den Link zum Bericht hat, kann sie lesen, und der Link kann weitergegeben werden.

Wir benachrichtigen die Menschen hinter einer geprüften Website nicht einzeln; diese Erklärung ist die Information nach Art. 14 DSGVO. Wenn Sie nicht möchten, dass ein Bericht über Ihre Website weiter abrufbar ist, schreiben Sie uns eine E-Mail mit der Adresse Ihrer Website. Wir löschen ihn dann vorzeitig.

##### Schutz vor Missbrauch

Damit der kostenlose Dienst für alle erreichbar bleibt, begrenzen wir, wie viele Prüfungen ein Besucher je Stunde und je Tag starten und wie viele Anfragen er über das Formular senden kann.

Dazu bilden wir aus Ihrer IP-Adresse (bei IPv6 aus ihren ersten 56 Bit) einen Hashwert (HMAC-SHA-256) mit einem geheimen Schlüssel und einem Zufallswert, den wir jeden Tag um 0 Uhr Weltzeit (UTC) erneuern. In unserer Datenbank stehen nur dieser Hashwert, der Tag und ein verschlüsselter Zählerstand mit den Zeiten Ihrer Starts und Anfragen in der letzten Stunde und deren Zahl an diesem Tag. Ihre IP-Adresse selbst speichern wir nicht.

Der Hashwert ist ein pseudonymes Datum: Wer den Schlüssel und den Zufallswert des Tages kennt, könnte prüfen, ob eine bestimmte IP-Adresse an diesem Tag den Dienst genutzt hat. Den Zufallswert und alle Hashwerte eines Tages löschen wir in der ersten Stunde des nächsten Tages.

Außerdem zählt das Programm, das Ihre Aufrufe entgegennimmt, in seinem Arbeitsspeicher die Aufrufe je IP-Adresse (bei IPv6 nach den ersten 56 Bit der Adresse), damit eine Flut von Aufrufen den Dienst nicht lahmlegt. Dieser Zähler steht nur im Arbeitsspeicher und wird nicht in der Datenbank gespeichert. Eine Minute nach Ihrem letzten Aufruf hat er keine Wirkung mehr und wird beim nächsten Aufruf eines Besuchers verworfen, spätestens wenn Cloudflare das Programm beendet.

Rechtsgrundlage ist Art. 6 Abs. 1 lit. f DSGVO. Unser berechtigtes Interesse ist der Schutz des Dienstes vor Überlastung und Missbrauch.

##### Sicherheitsaufgabe bei Prüfung und Anfrage

Bevor eine Prüfung startet und bevor das Formular eine Anfrage sendet, löst Ihr Browser eine kleine Rechenaufgabe (ALTCHA, quelloffen). Die Aufgabe stellt und prüft unser eigener Server. Es ist kein fremder Dienst beteiligt, es werden keine Cookies gesetzt, und die Aufgabe enthält keine Angaben über Sie. Damit eine gelöste Aufgabe nicht zweimal verwendet wird, merken wir uns ihre zufällige Kennung. Die Kennung sagt nichts über Sie aus und wird gelöscht, wenn nach Ablauf ihrer Gültigkeit (fünf Minuten) die nächste Prüfung startet oder die nächste Anfrage eingeht.

Rechtsgrundlage ist Art. 6 Abs. 1 lit. f DSGVO. Unser berechtigtes Interesse ist der Schutz vor automatisierten Massenanfragen.

##### Speicher im Browser

Während eine Prüfung läuft, merkt sich die Seite der Prüfung im Speicher Ihres Browsers für diesen Tab (sessionStorage) den Namen der geprüften Website für die Überschrift und einen zufälligen Schlüssel, mit dem Sie die Prüfung abbrechen können. Der Eintrag wird gelöscht, wenn die Prüfung endet, spätestens wenn Sie den Tab schließen. Er dient nur der Prüfung, die Sie gestartet haben (§ 25 Abs. 2 Nr. 2 TDDDG). Andere Daten legen unsere Seiten in Ihrem Browser nicht ab.

##### E-Mails an uns

Wenn Sie uns eine E-Mail schreiben, etwa zu Ihren Rechten oder zu einer Barriere, verarbeiten wir Ihre E-Mail-Adresse, Ihren Namen, wenn Sie ihn nennen, und Ihre Nachricht, um Ihnen zu antworten.

Unsere E-Mails liegen bei unserem E-Mail-Anbieter: {E-Mail-Anbieter}.

Wir bewahren sie auf, solange es für Ihr Anliegen nötig ist oder gesetzliche Aufbewahrungspflichten es verlangen.

Rechtsgrundlage ist Art. 6 Abs. 1 lit. f DSGVO. Unser berechtigtes Interesse ist, Ihnen zu antworten. Geht es um einen Auftrag, ist die Rechtsgrundlage Art. 6 Abs. 1 lit. b DSGVO.

##### Anfragen über das Formular

Über das Formular „Hilfe bei der Umsetzung anfragen“ können Sie uns schreiben. Wir verarbeiten dabei Ihren Namen, Ihre E-Mail-Adresse, die Adresse Ihrer Website, Ihre Nachricht und, wenn Sie von einem Bericht kommen, den Link zu diesem Bericht, um Ihre Anfrage zu beantworten. Die Antwort kommt per E-Mail. Auch das Formular ist durch die Sicherheitsaufgabe geschützt.

Über eine neue Anfrage benachrichtigt uns ein Bot des Messengers Telegram. Die Benachrichtigung enthält nur die Worte „Neue Anfrage“, die laufende Nummer der Anfrage und die Uhrzeit. Ihren Namen, Ihre E-Mail-Adresse, die Adresse Ihrer Website und Ihre Nachricht erhält Telegram nicht: Die Anfrage selbst lesen wir nur aus unserer Datenbank bei Cloudflare.

Die Anfrage speichern wir in unserer Datenbank bei Cloudflare und löschen sie dort nach 30 Tagen automatisch, spätestens am 31. Tag. Für den E-Mail-Verlauf mit Ihnen gilt der Abschnitt „E-Mails an uns“.

Rechtsgrundlage ist Art. 6 Abs. 1 lit. b DSGVO, soweit Ihre Anfrage einen Auftrag vorbereitet, sonst Art. 6 Abs. 1 lit. f DSGVO. Unser berechtigtes Interesse ist dann, Ihre Anfrage zu beantworten.

##### Empfänger

Cloudflare verarbeitet die Daten des Dienstes in unserem Auftrag; E-Mails an uns verarbeitet unser E-Mail-Anbieter. Ausgenommen sind die eigenen Daten, die Cloudflare aus dem Netzverkehr erstellt, und der öffentliche DNS-Dienst von Cloudflare: Dafür ist Cloudflare nach seinen Datenschutzbestimmungen selbst verantwortlich (Abschnitte „Aufruf der Website“ und „Prüfung einer Website“). Weitere Empfänger gibt es nur, wo diese Erklärung sie nennt. Wir verkaufen keine Daten und nutzen sie nicht für Werbung.

##### Wie lange wir Daten speichern

- Daten Ihrer Seitenaufrufe bei Cloudflare: so lange, wie Cloudflare sie für seine Zwecke oder gesetzliche Pflichten braucht; eine feste Frist nennt Cloudflare nicht.
- Adresse und Schlüssel zum Abbrechen in der Warteschlange: bis die Prüfung fertig ist.
- Bericht mit der geprüften Adresse und den Angaben aus der geprüften Website: 30 Tage, spätestens bis zur täglichen Löschung am 31. Tag.
- Anfrage über das Formular: 30 Tage in unserer Datenbank, spätestens bis zur täglichen Löschung am 31. Tag.
- Pseudonymer Hashwert gegen Missbrauch: bis zur ersten Stunde des nächsten Tages.
- Zähler im Arbeitsspeicher: ohne Wirkung eine Minute nach Ihrem letzten Aufruf, verworfen beim nächsten Aufruf eines Besuchers.
- Kennung einer gelösten Sicherheitsaufgabe: bis zur nächsten Prüfung oder Anfrage nach Ablauf ihrer Gültigkeit (fünf Minuten).
- Eintrag im Speicher Ihres Browsers: bis die Prüfung endet, spätestens bis Sie den Tab schließen.
- E-Mails an uns: solange es für Ihr Anliegen nötig ist oder gesetzliche Aufbewahrungspflichten es verlangen.

Gelöschte Daten kann Cloudflare noch bis zu sieben Tage lang aus der Sicherung der Datenbank wiederherstellen (Time Travel). Wir nutzen das nur, um die Datenbank nach einem Fehler wiederherzustellen.

##### Keine automatisierten Entscheidungen

Die Prüfung läuft automatisch, bewertet aber eine Website, keine Person. Entscheidungen im Sinne von Art. 22 DSGVO treffen wir nicht.

##### Ihre Rechte

Sie haben das Recht auf Auskunft (Art. 15 DSGVO), Berichtigung (Art. 16), Löschung (Art. 17), Einschränkung der Verarbeitung (Art. 18) und Datenübertragbarkeit (Art. 20). Einer Verarbeitung nach Art. 6 Abs. 1 lit. f DSGVO können Sie aus Gründen, die sich aus Ihrer besonderen Situation ergeben, widersprechen (Art. 21). Eine E-Mail an {E-Mail} genügt.

Einen Bericht finden wir über die geprüfte Adresse oder seinen Link. Den pseudonymen Hashwert können wir nur einer IP-Adresse zuordnen, die Sie uns nennen, und nur, bis er gelöscht ist.

Sie müssen uns keine Daten geben. Ohne Adresse können wir aber keine Website prüfen und ohne E-Mail-Adresse keine Anfrage beantworten.

##### Beschwerde bei einer Aufsichtsbehörde

Sie können sich bei einer Datenschutz-Aufsichtsbehörde beschweren (Art. 77 DSGVO). Zuständig für uns ist:

{Name der Aufsichtsbehörde}  
{Anschrift der Aufsichtsbehörde}  
{Internetadresse der Aufsichtsbehörde}

##### Änderungen

Wenn sich der Dienst ändert, passen wir diese Erklärung an.

Letzte Zeile: Stand: November 2026

#### Page /barrierefreiheit

- Titel des Tabs: Erklärung zur Barrierefreiheit, Website-Check DE
- Überschrift: Erklärung zur Barrierefreiheit (mit weichem Trennstrich: Erklärung zur Barriere|freiheit)
- Vorspann: Website-Check DE soll für alle Menschen nutzbar sein. Diese Erklärung geben wir freiwillig ab.

##### Unser Ziel

Die Website soll die Web Content Accessibility Guidelines (WCAG) 2.1 auf Stufe AA erfüllen. Daran richten wir Gestaltung, Texte und Programmierung aus.

##### Wie wir prüfen

Bei der Entwicklung prüfen wir die Seiten in ihren Zuständen (etwa eine laufende Prüfung, ein fertiger Bericht, eine Fehlermeldung) automatisch, bei 1440 und bei 390 Pixeln Breite:

- mit axe-core und allen Regeln, die dort standardmäßig aktiv sind;
- mit der Tastatur: Jedes Bedienelement ist in einer sinnvollen Reihenfolge erreichbar, und sein Fokus ist deutlich sichtbar;
- mit einer Messung des Schriftkontrasts, auch an den Pixeln des Bildschirms: mindestens 4,5 : 1, bei großer Schrift 3 : 1;
- mit der Einstellung „Bewegung reduzieren“: Alle Animationen zeigen sofort ihren Endzustand.

Dazu kommen Messungen mit Lighthouse (Kategorie Barrierefreiheit) und die Prüfung der Website mit unserem eigenen Website-Check.

Eine Prüfung durch Fachleute für Barrierefreiheit und ein Test mit Menschen, die Screenreader oder andere Hilfsmittel nutzen, stehen noch aus.

##### Bekannte Einschränkungen

- Berichte zeigen Texte der geprüften Website wörtlich, etwa Zitate aus ihrem Impressum und Auszüge aus ihrem Quelltext. Die Sprache dieser Texte ist nicht eigens gekennzeichnet, und wie verständlich sie sind, liegt nicht in unserer Hand.
- Ohne JavaScript lässt sich keine Prüfung starten, weil Ihr Browser vor dem Start eine Sicherheitsaufgabe löst. Die Startseite und die Seite der Prüfung sagen das in einem Hinweis.
- Die Sicherheitsaufgabe braucht auf langsamen Geräten einen Moment. Währenddessen steht „Prüfung wird gestartet“ unter dem Formular, und Screenreader sagen es an.
- „Als PDF speichern“ nutzt die Druckfunktion Ihres Browsers. Ob das PDF für Screenreader aufbereitet ist, hängt vom Browser ab.
- Es gibt keine Texte in Leichter Sprache und keine Videos in Gebärdensprache.

##### Barrieren melden

Wenn Sie auf eine Barriere stoßen, schreiben Sie uns bitte eine E-Mail an {E-Mail}: auf welcher Seite die Barriere auftritt, was nicht funktioniert und, wenn Sie mögen, welches Hilfsmittel Sie nutzen. Wir antworten per E-Mail und beheben, was wir können.

Letzte Zeile: Stand: November 2026


## Session C6 (30.11.2026): "So prüfen wir", "Für Agenturen", the 404 page, the description meta tags

The page "So prüfen wir" (`/methode`, the first link of the header; the reference links to `#methode`), the page "Für Agenturen" (`/agenturen`, the last link of the header; the reference links to `#agenturen`), the German 404 page (`web/out/404.html`, which Workers Static Assets serve for an unknown address with status 404), and the description meta tags of the home page and the BFSG page. **Every text below is a draft written by the agent**, for Fedor and the native speaker of stage C. Pages without design, built from the components of the reference as the legal pages of C4 (header and main navigation, the heading, lead, box headings and lists of `bfsg.html`, its box "Wie barrierefrei ist Ihre Seite?" with the button "Website prüfen", the footer); Fedor looks at them before the merge.

The texts live in `web/lib/info-texts.ts`; a unit test (`web/test/info-pages.test.tsx`) checks that every text stands below word for word, that no forbidden word of product rule 4 and no "fehlt" is in them, and that every number of "So prüfen wir" is the one of the code (`METHOD_FACTS`: the observation of `CAPTURE_SETTINGS`, the window, the 95 services of the rules data, axe-core 4.14.1 and its seven rules, the cache of 24 hours, the 30 days, the visitor limits). The paragraph of the observation is the sentence of session C2 word for word (Fedor, message of C6). Values in braces come from the owner file (`{email}`, a placeholder until Fedor fills it in).

- Status: Entwurf (every text of this section)

### Where each statement of "So prüfen wir" comes from (checked by a second reader against the code, 22 points; the changes it asked for are in the texts below)

- Only the homepage and the Impressum, the Impressum only through a link of the homepage (no guessed address), the Datenschutzerklärung never opened: `scanner/src/legal/links.ts`, `scanner/src/analyzers/legal.ts`, brief A4.
- Chromium of Browser Run on Cloudflare; German, Berlin, 1440 × 900, the user agent of Chrome on Windows: `scanner/src/capture/settings.ts`, `worker/src/capture/emulation.ts`; a fresh browser context for every check, so no cookies of earlier visits: `worker/src/capture/visit.ts`, `cdp-events.ts`, `scanner/src/local/playwright-capture.ts`.
- No click, no scrolling, no menus, no forms, no mouse: no such call in `scanner/src` and `worker/src` (the page scripts only read); product rule 1.
- The banner time only for known consent tools, only in the Zeitschnitt, never the base of a finding: `scanner/data/consent-tools.json`, `scanner/src/analyzers/third-party.ts`, `web/lib/report-view.ts`.
- The observation (3 s at least, 1.5 s without a request after the load event, 15 s at most): `CAPTURE_SETTINGS`, `networkQuietNow`; the sentence of session C2.
- In the Impressum only text and links: `scanner/src/legal/impressum-capture.ts` (no request list, no axe); the analysis of services uses the requests of the homepage only.
- Services: first party by registrable domain (`scanner/src/domain/`), 95 services, unknown servers as "unbekannter Dienst" with a manual check (`third-party-unknown`).
- The classes and their examples: `scanner/data/third-party-services.json` and `docs/rules-sources.md` (analytics, tag manager, advertising, social pixels, Hotjar and Clarity `consent-required`; maps, videos, social embeds and six of eight chat widgets `usually-consent`; Matomo Cloud, Plausible and the other analytics without a specific source, review widgets, captchas, payment and the CDNs `grey-zone`, a hint without risk).
- The statement link is looked for on the homepage and, when it is missing or unsure there, in the Impressum: `scanner/src/analyzers/legal.ts`.
- Accessibility: seven rules of axe-core 4.14.1 for six kinds of error, the homepage only, every iframe left out (`iframes: false`): `scanner/src/a11y/`.
- Security: HTTPS, the redirect, the five headers of the homepage: `scanner/src/analyzers/security.ts`.
- System: the fingerprints of `scanner/src/platform/fingerprints.ts` (source, headers, requests); the tab of the detected system selected (`web/lib/report-detail-view.ts`).
- Unsure is "bitte manuell prüfen", mostly in the list "Bitte selbst prüfen"; a manual point with a risk (the Impressum link not found) is a card: `scanner/src/report/build.ts`, `web/lib/report-detail-view.ts`.
- The country: the queue object in the EU jurisdiction (`worker/src/app.ts`), the place read once per browser session, a browser shared by checks that run close together (`worker/src/capture/visit.ts`, `worker/src/queue/object.ts`); the countries of the measurements (`docs/measurements/a2.md`, `a3.md`, `a5.md`, `c1.md`); the example of the advertising requests in 2 of 3 checks from Italy and 0 of 5 visits from the laptop in Germany (`docs/measurements/a2.md`).
- The quick check: `scanner/src/quick/quick-capture.ts`, `worker/src/queue/core.ts`, the note of the report (`web/lib/report-texts.ts`).
- The cache reuses a check with the browser (state `complete` or `blocked`) of the last 24 hours, not a quick, failed or refused one ("in der Regel"): `CACHE_CONDITION`, `worker/src/db/store.ts`; the link, noindex and the 30 days: `docs/content-drafts.md`, "Session C4".
- "Für Agenturen": the limits count new scans (5 an hour, rolling, and 15 a UTC day) by the address of the connection (IPv4, or the first 56 bits of IPv6): `worker/src/api/rate-limit.ts`; the copy button, the PDF and the tabs of five systems: the report.

### Open points for Fedor and the review

- "Für Agenturen" is a product page: what it offers (nothing beyond the free check), what it does not ("Eine Überwachung mehrerer Websites, Zugänge für Teams oder Berichte mit Ihrem Logo") and the contact by e-mail are Fedor's to decide. It promises nothing for later.
- The URLs `/methode` and `/agenturen` keep the words of the anchors of the reference.
- "etwa 30 Sekunden" is the figure of the reference (start.html), not a measurement; a check in the queue can take longer.
- Words for the native speaker: "Prüfprogramm" is avoided ("Das Programm, das unsere Prüfungen steuert"), "HTTP-Headern", "Programmdateien" for the files of a CDN, "Internetanschluss" for the address of the connection.

### The texts

#### Page /methode

- Title: So prüfen wir, Website-Check DE
- Description: Wie Website-Check DE Startseite und Impressum prüft: ohne Klick und ohne Einwilligung, was wir messen, wie wir fremde Dienste einstufen und was die Prüfung nicht sieht.
- Heading: So prüfen wir
- Lead: Ein echter Browser besucht Ihre Startseite und Ihr Impressum wie jemand, der zum ersten Mal auf Ihre Seite kommt. Er klickt nichts an. Was dabei geschieht, halten wir fest und werten es aus.

##### Was wir besuchen

Wir prüfen zwei Seiten: Ihre Startseite und Ihr Impressum. Das Impressum öffnen wir nur, wenn Ihre Startseite darauf verlinkt. Andere Seiten Ihrer Website, etwa Unterseiten, Ihren Shop oder Ihre Datenschutzerklärung, öffnen wir nicht.

Unser Browser ist ein Chromium und läuft in einem Rechenzentrum von Cloudflare. Er ist eingestellt wie bei einem Besucher aus Deutschland: deutsche Sprache, Zeitzone Berlin, ein Fenster von 1440 × 900 Pixeln. Ihrer Seite gegenüber tritt er als Chrome unter Windows auf. Cookies von früheren Besuchen bringt er nicht mit.

##### Ohne Klick und ohne Einwilligung

Unser Browser klickt nichts an, auch nicht im Einwilligungsbanner. Er scrollt nicht, öffnet keine Menüs und füllt keine Formulare aus. Jede Anfrage an einen fremden Server, die wir sehen, hat Ihre Seite also gesendet, bevor jemand zugestimmt hat.

Wann das Einwilligungsbanner erscheint, erkennen wir bei bekannten Einwilligungstools. Der Bericht zeigt diese Zeit im Zeitschnitt A–A. Einen Fund stützen wir nie allein auf sie.

##### Wie lange wir hinsehen

Wir beobachten Ihre Startseite mindestens 3 Sekunden lang und danach so lange, bis 1,5 Sekunden lang keine Anfrage mehr läuft, höchstens 15 Sekunden. Dienste, die Ihre Seite erst später lädt, sieht unsere Prüfung nicht. Ein Bericht ohne fremde Dienste heißt deshalb nicht, dass Ihre Seite nie welche lädt.

Im Impressum lesen wir nur Text und Links. Fremde Dienste und Barrierefreiheit prüfen wir dort nicht.

##### Was wir messen

- Fremde Dienste: Jede Anfrage Ihrer Startseite an einen Server, der nicht zur Domain Ihrer Website gehört, ordnen wir einem Dienst zu. Unsere Liste kennt derzeit 97 Dienste.
- Pflichtangaben: ob Ihre Startseite auf Impressum und Datenschutzerklärung verlinkt; im Impressum Anschrift, E-Mail-Adresse und, wenn es sie für Ihr Unternehmen gibt, Handelsregister und USt-IdNr.; ob Ihre Startseite oder Ihr Impressum auf eine Erklärung zur Barrierefreiheit verlinkt.
- Barrierefreiheit: die sechs häufigsten Fehler auf Ihrer Startseite, also zu geringer Textkontrast, Bilder ohne Beschreibung, Formularfelder ohne Beschriftung, Links und Schaltflächen ohne Namen und eine fehlende oder ungültige Angabe der Sprache. Dafür nutzen wir sieben Regeln von axe-core 4.14.1.
- Sicherheit: ob Ihre Startseite verschlüsselt ausgeliefert wird (https://), ob http:// auf https:// weiterleitet und ob die Startseite fünf Sicherheits-Header sendet: Strict-Transport-Security, Content-Security-Policy, X-Content-Type-Options, Referrer-Policy und Permissions-Policy.
- System: ob Ihre Website mit WordPress (auch mit WooCommerce), Shopify, Shopware, Wix oder Jimdo gebaut ist. Das erkennen wir an Merkmalen im Quelltext, in den HTTP-Headern und in den Anfragen. Bei den Anleitungen im Bericht ist dann dieses System ausgewählt.

##### Wie wir fremde Dienste einstufen

Jeder Dienst unserer Liste ist eingestuft, und jede Einstufung hat eine Quelle: ein Gerichtsurteil, eine Orientierungshilfe der Datenschutzbehörden, den Gesetzestext oder die Dokumentation des Anbieters. Wo keine Quelle einen Dienst eindeutig einordnet, gilt er als Graubereich.

- Google Fonts von Google-Servern: Dazu gibt es ein Urteil (Landgericht München I, 20.01.2022, 3 O 17493/20).
- Einwilligung nötig: zum Beispiel Google Analytics, der Google Tag Manager, Werbedienste, Pixel sozialer Netzwerke und Dienste zur Aufzeichnung von Besuchen wie Hotjar.
- Meist Einwilligung nötig: Karten, eingebettete Videos, Beiträge aus sozialen Netzwerken und die meisten Chat-Fenster.
- Graubereich: etwa öffentliche Server für Programmdateien wie jsDelivr, unpkg oder cdnjs, Captchas, Zahlungsdienste, Bewertungs-Widgets und Statistikdienste wie Matomo Cloud. Das ist ein Hinweis, kein Fund mit Risiko.
- Nicht markiert: Ihre eigenen Server und Ihr Einwilligungstool.

Einen Server, den unsere Liste nicht kennt, nennt der Bericht als unbekannten Dienst und bittet Sie, selbst nachzusehen.

##### Wenn wir unsicher sind

Was die Prüfung nicht sicher feststellen kann, kennzeichnet der Bericht mit „bitte manuell prüfen“ und nie als Fehler, meist in der Liste „Bitte selbst prüfen“. Das gilt etwa für eine E-Mail-Adresse, die als Bild im Impressum steht, oder für Text auf einem Foto, dessen Kontrast sich nicht messen lässt. Ein unsicherer Punkt mit Risiko, etwa ein Link zum Impressum, den wir nicht finden, steht weiter oben als eigene Karte.

Der Bericht beschreibt technische Fakten und das allgemeine Risiko. Wir sagen Ihnen auch, wenn ein Gesetz für Sie nicht gilt, etwa im BFSG-Check. Der Bericht ist keine Rechtsberatung und kein vollständiges Audit.

##### Was die Prüfung nicht sieht

- Andere Seiten als Ihre Startseite und Ihr Impressum.
- Skripte, die eine Seite erst nach dem ersten Klick, dem ersten Scrollen oder der ersten Mausbewegung lädt, etwa mit der Funktion „JavaScript verzögern“ mancher Caching-Plugins. Unser Browser scrollt nicht und bewegt keine Maus, deshalb laufen diese Skripte bei uns in der Regel nicht. Echte Besucher können sie auslösen, bevor sie im Banner etwas gewählt haben.
- Dienste, die Ihre Seite erst nach unserer Beobachtung lädt (siehe oben).
- Inhalte, die erst beim Scrollen nachgeladen werden, etwa Videos oder Karten weiter unten auf der Seite.
- Inhalte, die erst ein Klick zeigt, etwa in Menüs, Reitern oder aufklappbaren Bereichen.
- Ob Ihr Einwilligungsbanner eine Ablehnung richtig umsetzt. Dafür müssten wir klicken.
- Eingebettete Bereiche (iframes), auch Ihre eigenen, bei der Barrierefreiheit: Diese Prüfung gilt nur für die Startseite selbst.
- Alles, was ein vollständiges Audit der Barrierefreiheit ausmacht, etwa die Bedienung mit der Tastatur, die Arbeit mit einem Screenreader und verständliche Texte. Sechs Fehlertypen sind nur ein Ausschnitt.

Manche Websites lassen automatische Besuche nicht durch. Dann sagt der Bericht das und zeigt keine Funde.

##### Aus welchem Land wir prüfen

Das Programm, das unsere Prüfungen steuert, läuft bei Cloudflare in der EU. In welchem Rechenzentrum der Browser startet, entscheidet Cloudflare bei jedem Start des Browsers; Prüfungen kurz nacheinander können sich einen Browser teilen. Bei unseren Messungen lief er in verschiedenen Ländern der EU, etwa in den Niederlanden, in Italien, in Österreich und in Schweden, nicht in Deutschland. Der Bericht nennt das Land unter „Aufgerufen aus“.

Ihre Seite sieht also einen Besucher aus diesem Land, auch wenn Sprache und Zeitzone deutsch eingestellt sind. Manche Dienste verhalten sich je nach Land anders: Auf einer Website sendete ein Statistikdienst bei unseren Prüfungen aus Italien meist Anfragen für Werbefunktionen, bei Besuchen von einem Rechner in Deutschland nicht. Ein Besucher aus Deutschland kann deshalb andere Anfragen auslösen als unser Browser.

##### Schnellprüfung ohne Browser

Unser Browser darf jeden Tag nur eine begrenzte Zeit laufen. Ist sie aufgebraucht, machen wir eine Schnellprüfung: Wir lesen nur den Quelltext von Startseite und Impressum, so wie Ihr Server ihn ausliefert. Fremde Dienste und Barrierefreiheit sind dann nicht geprüft, und der Bericht sagt das. Die vollständige Prüfung ist am nächsten Tag wieder möglich.

##### Ihr Bericht

Hat unser Browser dieselbe Adresse in den letzten 24 Stunden geprüft, zeigen wir in der Regel diesen Bericht, statt sie noch einmal zu prüfen.

Ihren Bericht kann jeder lesen, der seinen Link kennt. Suchmaschinen bitten wir, ihn nicht aufzunehmen. Nach 30 Tagen löschen wir ihn. Mehr dazu steht in der [Datenschutzerklärung](/datenschutz).

Last line: Stand: Dezember 2026 (since 03.12.2026, Fedor, end of session C11; before: Stand: November 2026)

#### Page /agenturen

- Title: Für Agenturen, Website-Check DE
- Description: Website-Check DE für Agenturen: Websites Ihrer Kunden kostenlos prüfen, Berichte per Link teilen, Anleitungen für WordPress, Shopify, Shopware, Wix und Jimdo.
- Heading: Für Agenturen
- Lead: Sie betreuen Websites für Kunden? In etwa 30 Sekunden sehen Sie, welche fremden Dienste eine Startseite vor der Einwilligung lädt, welche Pflichtangaben wir finden und wo es Barrieren gibt.

##### Was Sie heute schon tun können

- Websites prüfen, kostenlos und ohne Anmeldung.
- Den Bericht per Link weitergeben oder als PDF speichern. Der Link funktioniert bis 30 Tage nach der Prüfung.
- Die Liste der fremden Dienste mit einem Klick kopieren, etwa für die Datenschutzerklärung Ihrer Kunden.
- Die Anleitungen nach System lesen: WordPress, Shopify, Shopware, Wix und Jimdo.

##### Was es nicht gibt

- Eine Prüfung der ganzen Website: Wir prüfen Startseite und Impressum.
- Eine neue Prüfung derselben Adresse, solange ein Bericht unseres Browsers nicht älter als 24 Stunden ist: Bis dahin zeigen wir diesen Bericht.
- Mehr als 5 neue Prüfungen pro Stunde und 15 pro Tag von einem Internetanschluss aus (der Tag endet um 0 Uhr UTC).
- Eine Überwachung mehrerer Websites, Zugänge für Teams oder Berichte mit Ihrem Logo.

Wie die Prüfung arbeitet und wo ihre Grenzen liegen, steht unter [So prüfen wir](/methode).

##### Kontakt

Fragen oder Wünsche als Agentur? Schreiben Sie uns eine E-Mail an {email}. Wir antworten per E-Mail.

Last line: Stand: November 2026

#### Page /404

- Title: Seite nicht gefunden, Website-Check DE
- Heading: Seite nicht gefunden
- Lead: Unter dieser Adresse gibt es bei uns keine Seite. Vielleicht ist der Link veraltet oder unvollständig.

#### The box under the text of the three pages 
- Heading: Ihre Website prüfen
- Text: Startseite und Impressum, etwa 30 Sekunden, kostenlos.
- Button: Website prüfen

#### Description meta tags 
- Home page (/): Kostenlose Schnellprüfung Ihrer Website: fremde Dienste vor der Einwilligung, Pflichtangaben, Barrierefreiheit und Sicherheit, mit Anleitung für Ihr System.
- BFSG page (/bfsg): Gilt das Barrierefreiheitsstärkungsgesetz (BFSG) für Ihre Website? Drei Fragen, eine klare Antwort, auch zur Ausnahme für Kleinstunternehmen.
- /methode: Wie Website-Check DE Startseite und Impressum prüft: ohne Klick und ohne Einwilligung, was wir messen, wie wir fremde Dienste einstufen und was die Prüfung nicht sieht.
- /agenturen: Website-Check DE für Agenturen: Websites Ihrer Kunden kostenlos prüfen, Berichte per Link teilen, Anleitungen für WordPress, Shopify, Shopware, Wix und Jimdo.

## Session C5 (01.12.2026): the lead form "Hilfe bei der Umsetzung anfragen" and the notification of new leads

The page `/anfrage`, where the button "Hilfe bei der Umsetzung anfragen" of every report leads (`/anfrage?bericht=<id>`), its states, the line of a printed report, and the paragraph of the Datenschutzerklärung on the notifications (the placeholder of C4). **Every text below is a draft written by the agent**, for Fedor and the native speaker of stage C. A page without design, built from the components of the reference (the screen of the legal pages: header and main navigation, heading and lead of `bfsg.html`; the title block "Schriftfeld" of `start.html` with more rows and its button below it; the box of `bfsg.html` after a lead is taken; the footer); Fedor looks at it before the merge.

Fedor's decisions of 30.11.2026 (`docs/decisions.md`): the site starts on `website-check.devbyfedor-dev.workers.dev` without a domain of its own; a new lead is notified by a Telegram bot with only "Neue Anfrage #<number>" and the time, no name, no e-mail address, no website and no text; Fedor reads the lead with `npm run leads`.

The texts live in `web/lib/lead-texts.ts` (and the line of the printed report in `web/lib/report-detail-texts.ts`); a unit test (`web/test/lead-form.test.tsx`) checks that every text stands below word for word and that no forbidden word of product rule 4 and no "fehlt" is in them. `{wann}` is the moment computed from the `Retry-After` of the answer, as in the form of the home page ("ab 14:44 Uhr", "morgen ab 01:00 Uhr").

- Status: Entwurf (every text of this section)

### Open points for Fedor and the review

- The notification (Fedor's decision): Telegram gets only "Neue Anfrage #<number>" and the time, so the Datenschutzerklärung does not list Telegram under "Empfänger" and names no legal basis for it. Whether that holds (the time of a lead and its number could be linked to a person by someone who also has the database) is for the review. Telegram's provider and seat are not named; to add if the review wants them.
- "Die Antwort kommt per E-Mail." stands in the lead and under the button (owner decision of 19.11.2026: the form says that the answer comes by e-mail).
- The limits of a visitor (3 leads an hour, 5 a day) and of all visitors (50 a day) are new; the messages say when the next lead is possible and, at the cap of the day, point to the e-mail address of the Impressum.
- Decided (Fedor, 01.12.2026, C7): the page is not indexed (`noindex, nofollow` in its robots meta and in the header `X-Robots-Tag` of `/anfrage`); it keeps its description. Before: indexed like the other information pages.
- Words for the native speaker: "Anfrage" for a lead (also used for a request of a page in the report: "Anfragen an Google"), "Bericht" as the label of the row of the report.

### Changes to the texts of session C4 (the Datenschutzerklärung)

- "Anfragen über das Formular": the placeholder of the notifications is now the paragraph below.
- "Schutz vor Missbrauch": the visitor hash also counts the leads ("… starten und wie viele Anfragen er über das Formular senden kann", "… mit den Zeiten Ihrer Starts und Anfragen der letzten Stunde …"): the limit of leads is counted in the same encrypted state of the day (`worker/src/api/rate-limit.ts`, `takeLead`).
- The section "Sicherheitsaufgabe beim Start" is now "Sicherheitsaufgabe bei Prüfung und Anfrage": the form solves an ALTCHA challenge too, and the nonce of a solution is deleted with the next accepted check or lead (`worker/src/queue/altcha.ts`, the same replay guard).
- The words in the section "The texts of the three pages" above are the new ones (a unit test keeps them equal to the page).

### Where each statement comes from

- The fields, their limits (Name 100, E-Mail 254, Website 300, Nachricht 2,000 characters) and what is refused (control characters, the marks of the direction of text, broken UTF-16): `scanner/src/lead.ts`, the same rules in the page and in the API Worker.
- The report link: the id of the report in the address of the form, kept in D1 only while that report exists (`insertLead`, `worker/src/db/store.ts`); 30 days like every lead (`purgeExpired`).
- The notification: `worker/src/api/telegram.ts` (`leadNotice`: "Neue Anfrage #<number>" and the time in Berlin; plain text, no `parse_mode`); the token and the chat id are secrets of the API Worker; a failed notification is logged with the number and a fixed code only, the lead stays in D1 and keeps that code (`notice_error`), which `npm run leads` shows (the second reader of C5: Workers Logs are off). The form has `method="post"` and its button works only once the script runs, so no field ever lands in an address.
- ALTCHA and the visitor limit of leads: `POST /lead-gate` of the queue object (`worker/src/queue/object.ts`, `worker/src/api/lead-gate.ts`), where the start of a check verifies its solution (the CPU rule of C3).

### The texts

#### Page /anfrage

- Title: Hilfe bei der Umsetzung anfragen, Website-Check DE
- Description: Hilfe bei der Umsetzung anfragen: Schreiben Sie uns, welche Punkte aus Ihrem Prüfbericht wir für Sie umsetzen sollen. Die Antwort kommt per E-Mail.
- Heading: Hilfe bei der Umsetzung anfragen
- Lead: Sie möchten die Punkte aus Ihrem Bericht nicht selbst umsetzen? Schreiben Sie uns, worum es geht. Die Antwort kommt per E-Mail.

#### The form (the title block)

- Labels: Name, E-Mail, Website, Bericht (only when the form comes from a report), Nachricht
- Placeholders: Vor- und Nachname; name@ihre-website.de; ihre-website.de; Wobei sollen wir helfen?
- The row of the report: Der Link zu Ihrem Bericht wird mitgeschickt.
- Button: Anfrage senden
- While the lead is sent (status region): Anfrage wird gesendet.
- Under the button: Die Antwort kommt per E-Mail. Wie wir Ihre Angaben verarbeiten, steht in der Datenschutzerklärung. (the last word links to /datenschutz)
- Without JavaScript: Das Formular braucht JavaScript. Ohne JavaScript erreichen Sie uns per E-Mail, die Adresse steht im Impressum.

#### Messages (one region with role="alert"; for the fields, one sentence per field in the order of the form)

- Name empty: Bitte geben Sie Ihren Namen an.
- Name too long: Der Name ist zu lang (höchstens 100 Zeichen).
- Name not accepted: Der Name enthält Zeichen, die wir nicht annehmen können.
- E-mail empty: Bitte geben Sie Ihre E-Mail-Adresse an, denn die Antwort kommt per E-Mail.
- E-mail too long: Die E-Mail-Adresse ist zu lang (höchstens 254 Zeichen).
- E-mail not of its form: Bitte prüfen Sie Ihre E-Mail-Adresse. Beispiel: name@ihre-website.de.
- Website too long: Die Adresse der Website ist zu lang (höchstens 300 Zeichen).
- Website not accepted: Die Adresse der Website enthält Zeichen, die wir nicht annehmen können.
- Message empty: Bitte schreiben Sie uns, wobei wir helfen sollen.
- Message too long: Die Nachricht ist zu lang (höchstens 2.000 Zeichen).
- Message not accepted: Die Nachricht enthält Zeichen, die wir nicht annehmen können.
- The visitor's limit: Sie haben in kurzer Zeit mehrere Anfragen gesendet. Die nächste ist {wann} möglich.
- The cap of the day: Heute sind schon sehr viele Anfragen eingegangen. Die nächste ist {wann} möglich. Sie erreichen uns auch per E-Mail, die Adresse steht im Impressum.
- The ALTCHA solution refused or not found: Die Anfrage ließ sich nicht senden. Bitte versuchen Sie es noch einmal.
- Our error or no connection: Bei uns ist gerade ein Fehler aufgetreten. Bitte versuchen Sie es {wann} noch einmal. ("in einigen Minuten" when the answer names no time; the words of the form of the home page)
- (`later`, a fallback of {wann}): später

#### After a lead is taken (the box; its heading gets the focus)

- Heading: Danke, Ihre Anfrage ist angekommen.
- Text: Wir antworten Ihnen per E-Mail. Bis dahin müssen Sie nichts weiter tun.
- Link: Zurück zum Bericht (to the report the form came from) or Zur Startseite

#### The printed report (help block; on paper the button is hidden)

- Anfrage über das Formular: website-check.devbyfedor-dev.workers.dev/anfrage

#### Datenschutzerklärung, "Anfragen über das Formular" (in place of the placeholder of C4)

Über eine neue Anfrage benachrichtigt uns ein Bot des Messengers Telegram. Die Benachrichtigung enthält nur die Worte „Neue Anfrage“, die laufende Nummer der Anfrage und die Uhrzeit. Ihren Namen, Ihre E-Mail-Adresse, die Adresse Ihrer Website und Ihre Nachricht erhält Telegram nicht: Die Anfrage selbst lesen wir nur aus unserer Datenbank bei Cloudflare.

#### The notification (not a text of the site; the whole message in Telegram)

- Neue Anfrage #12, then on the next line the time in Berlin: 01.12.2026, 10:15

## Session C7 (01.12.2026): texts and statements about the law

Every statement of the BFSG page and every fact about Cloudflare in the Datenschutzerklärung was checked against its source (`docs/rules-sources.md`, sections "Statements of the BFSG page" and "Cloudflare in the Datenschutzerklärung", each fact with its link); the short names of the 95 services against the brands' own pages. What changed is below. **Every text here is a draft**, not legal advice; the native speaker reviews the German (the package: `docs/review-package.md`).

### The BFSG page (Fedor, 01.12.2026: corrected as found)

The texts of the reference are final; these three now say what the law says more exactly. `npm run visual`, `motion` and `a11y` put them into the reference before comparing (`BFSG_DECIDED_TEXTS`, `web/scripts/image-diff.ts`), as the decided dimming of the cards.

- Question 2, hint. Reference: "Gezählt werden alle Beschäftigten, auch in Teilzeit." Now: "Gezählt werden alle Beschäftigten, Teilzeitkräfte anteilig nach ihrer Arbeitszeit." (part-time staff count as fractions of an annual work unit by the EU recommendation the BFSG definition goes back to).
- Question 3, hint. Reference: "Ist einer der beiden Werte niedriger, gelten Sie als Kleinstunternehmen." Now: "Liegt einer der beiden Werte bei höchstens 2 Millionen Euro, gelten Sie als Kleinstunternehmen." (§ 2 Nr. 17 BFSG: "höchstens 2 Millionen Euro"; a value of exactly 2 million was "nicht niedriger").
- "Gut zu wissen", first line. Reference: "Stellen Sie selbst Produkte her, etwa Geräte mit Bildschirm oder E-Book-Reader, gelten zusätzliche Regeln." Now: "Stellen Sie selbst Produkte her, die das Gesetz abschließend aufzählt, etwa Computer und Smartphones für Verbraucher, Selbstbedienungsterminals oder E-Book-Lesegeräte, gelten zusätzliche Regeln." (§ 1 Abs. 2 BFSG is a closed list; "Geräte mit Bildschirm" was broader).
- Status: Entwurf

### The Datenschutzerklärung (Fedor, 01.12.2026: corrected as found)

The four changed places stand in the texts of session C4 above.
- "Aufruf der Website", first paragraph: Cloudflare names no fixed period (its privacy policy, section 11), instead of "legt Cloudflare in seinen Datenschutzbestimmungen fest".
- "Aufruf der Website", a new paragraph after the one on the processing agreement: the network data Cloudflare derives from the traffic and may use under its own terms.
- "Prüfung einer Website", first paragraph: the DNS service receives only the domain name, not the visitor's IP address; its own privacy terms; the sender's IP address truncated and deleted within 25 hours.
- "Wie lange wir Daten speichern", first line: no fixed period of Cloudflare.
- Status: Entwurf

### The summary of the scan screen and the country of the visit

- "Zu jedem gibt es eine Anleitung für {System}." only when every finding has steps of its own for the detected system (section "Summary under …" above); else "Zu {k} der {n} Funde gibt es eine Anleitung für {System}." or no sentence.
- Findings that depend on the browser's country (backlog of A5): after the note of a browser outside Germany, "Manche Dienste und Einwilligungsbanner richten sich nach dem Land des Besuchers. Bei einem Aufruf aus Deutschland kann das Ergebnis abweichen." (Google lets Google signals be switched per region; consent tools can consent by location). The country already stands next to every finding with data sent before consent.
- Jimdo keeps the general text: no step for Jimdo could be verified (help.jimdo.com refuses automated reads, as in the session of the fix texts), so the tab "Jimdo" shows the general steps, and the summary names no instructions for Jimdo.
- Status: Entwurf

### The short names of the services (section "Short names of the services (Fedor, answer 2)" above)

- Changed (Fedor, 01.12.2026): "etracker Analytics" to "etracker analytics"; "Pinterest Tag" to "Pinterest-Tag" (Pinterest's German help); "Userlike" to "Lime Connect (ehemals Userlike)" (userlike.com leads to Lime Connect); "Jetpack CDN" to "Jetpack Site Accelerator"; "unpkg" to "UNPKG"; "Google reCAPTCHA" to "reCAPTCHA".
- Not confirmed, kept as they are (Fedor): Hotjar (hotjar.com leads to Contentsquare, "Hotjar by Contentsquare"), Yandex Metrica (the brand's page names only the Russian "Яндекс Метрика"), X Pixel and X (the pages of x.com refused the automated reads).
- Noted: the field `name` of `leadfeeder` ("Leadfeeder / Dealfront Web Visitors", not shown to visitors) is out of date; the brand now writes "Leadfeeder (formerly Dealfront)". Changed in C9a (Fedor's decision on point 9 of the report of C9): `name` is "Leadfeeder (formerly Dealfront)"; `shortName` "Leadfeeder" and `provider` "Dealfront" stay.
- Status: Entwurf

### The package for the native speaker

`docs/review-package.md`, written by `npm run review:package` from the sources (930 texts on 01.12.2026, in 10 groups by page; each with its place in the code, a note in English and "reference" for the final texts of the design or "draft"). A unit test (`web/test/review-package.test.ts`) fails when the file is not current and when it holds a forbidden word. The texts of this file that are not on the site (the Telegram message of C5) are not in it.

### Open points for Fedor and the review

- The home page says "Zu jedem Fund gibt es die passende Anleitung für Ihr System." (reference, final). Since only five services have steps by system and Jimdo has none, this says more than the report holds; the meta description of the home page ("mit Anleitung für Ihr System") is softer. Fedor decides whether the line of the reference changes.
- "Empfänger" still says "Die Daten des Dienstes verarbeitet Cloudflare in unserem Auftrag". Cloudflare's privacy policy says Cloudflare is itself the controller for the data of visitors of its customers' sites, except the customer logs and the content (section "Cloudflare in the Datenschutzerklärung" of `docs/rules-sources.md`); the new paragraph on network data names Cloudflare's own use, and the review decides whether the sentence on the processing on behalf needs a limit.
- "Stand: November 2026" is one line for the three legal pages; the Datenschutzerklärung changed on 01.12.2026 (C5 and C7). To set at the launch.
- Question 2 of the BFSG page: by the same EU recommendation, apprentices and trainees are not counted; the hint does not say so (Fedor's correction named part-time staff only).

The first three points were decided by Fedor on 01.12.2026 (section "Session C8").

## Session C8 (01.12.2026): Fedor's answers to the open points of C7

**Every text here is a draft**, not legal advice; the native speaker reviews the German.

### The home page

- Reference (final, `design/reference/start.html`): "Zu jedem Fund gibt es die passende Anleitung für Ihr System." Now (Fedor: soften it, it is not true): "Zu den häufigsten Funden gibt es eine Anleitung für Ihr System." The first sentence of the paragraph stays as in the reference. `npm run visual` and `motion` put the decided paragraph into the reference of the home page (`HOME_DECIDED_TEXTS`, `web/scripts/image-diff.ts`); `web/test/home-text.test.tsx` keeps page, reference and list in step.
- Status: Entwurf

### The Datenschutzerklärung, "Empfänger"

- Was: "Die Daten des Dienstes verarbeitet Cloudflare in unserem Auftrag, E-Mails an uns unser E-Mail-Anbieter. Weitere Empfänger gibt es nur, …". Now with the limit (Fedor: yes): "Ausgenommen sind die eigenen Daten, die Cloudflare aus dem Netzverkehr erstellt, und der öffentliche DNS-Dienst von Cloudflare: Dafür ist Cloudflare nach seinen Datenschutzbestimmungen selbst verantwortlich (Abschnitte „Aufruf der Website“ und „Prüfung einer Website“)." Sources: Cloudflare's Privacy Policy ("Cloudflare is a data controller for the personal information collected from all categories of data subjects listed above, with the following exceptions …"), the Self-Serve Subscription Agreement, section 2.5 (Network Data), the page of the public resolver (`docs/rules-sources.md`, "Cloudflare in the Datenschutzerklärung"). The whole section stands in the texts of session C4 above.
- Status: Entwurf

### "Stand: November 2026"

- Set in C9, before the launch (Fedor, 01.12.2026; `docs/backlog.md`, C9).

### The package for the native speaker in two parts (Fedor, 01.12.2026)

- `docs/review-package.md`, written by `npm run review:package`: part 1 "Vor dem Start" (the legal pages, header and footer, the home page with the form, the lead form, the scan screen, the frame of the report with its head, measures, labels, notes and states, the BFSG page, "So prüfen wir", "Für Agenturen", the 404 page) and part 2 "Nach dem Start" (the titles and texts of findings, the steps of the fixes, the texts of the points of "Bitte selbst prüfen", the names of services with a German part, then stage D). Which constants of the three files of report texts are findings is listed in the script (`REPORT_TEXT_NAMES`); a new name stops the command until it is put into one list. The final texts of the reference are marked "reference: final, no review needed".
- On 01.12.2026: 931 texts; part 1 679 (450 drafts, 229 final texts of the reference), part 2 252 (219 drafts, 33 final texts of the reference). One text more than in C7: "Bilder", a word of the Stückliste (frame) and the name of a manual check (findings), is now listed in each part.

## Session C9 (01.12.2026): before the deploy

**Every text here is a draft**, not legal advice; the native speaker reviews the German.

- The date of the three legal pages (Impressum, Datenschutzerklärung, Erklärung zur Barrierefreiheit; `web/lib/legal-texts.ts`): "Stand: Dezember 2026" instead of "Stand: November 2026" (Fedor, message of C9; the Datenschutzerklärung changed on 01.12.2026 in C5, C7 and C8). "So prüfen wir" and "Für Agenturen" keep "Stand: November 2026" (`web/lib/info-texts.ts`): their texts did not change in December. Status: Entwurf.
- The texts of "Bitte selbst prüfen" stay in part 2 of the review package ("Nach dem Start"; Fedor, message of C9, answer 2). `npm run review:package` after the date: still 931 texts (part 1 679, part 2 252); only the date and the line numbers of `web/lib/legal-texts.ts` changed.
- The open legal points of C4, C5, C7 and C8 are unchanged; the report of C9 lists them for Fedor with options (no text changed).

## Session C9a (02.12.2026): Fedor's decisions on the open legal points of C9

**Every text here is a draft**, not legal advice; the native speaker reviews the German.

- BFSG page, question 2, hint (Fedor, message of C9a, answer 2): "Gezählt werden alle Beschäftigten, Teilzeitkräfte anteilig nach ihrer Arbeitszeit. Auszubildende zählen nicht mit." The new second sentence follows Art. 5 of the Annex of Recommendation 2003/361/EG, by which the BFSG's micro-enterprise counts its staff (`docs/rules-sources.md`, "Statements of the BFSG page"; the wording of the article was not read automatically in C9a, see there). Reference: "Gezählt werden alle Beschäftigten, auch in Teilzeit."; `npm run visual`, `motion` and `a11y` put the decided text into the reference (`BFSG_DECIDED_TEXTS`). Status: Entwurf.
- `leadfeeder`, field `name` (not shown to visitors, in the report JSON): "Leadfeeder (formerly Dealfront)" (Fedor, point 9 of the report of C9; section "Session C7" above).
- Points 1 to 7 and 11 of the report of C9 stay as they are, drafts until the native speaker's review; no paid review by a lawyer (zero budget). Point 10, the check of Cloudflare's documents again on the day of the launch, is in the plan of C10 (`docs/progress.md`).

## Session C10 (02.12.2026): the facts about Cloudflare checked again on the live day

No text changed (Fedor's message of C10). The facts of the section "Session C7" (`docs/rules-sources.md`, "Cloudflare in the Datenschutzerklärung") read again on Cloudflare's current pages on 02.12.2026 by two helpers (Sonnet, read only; 11 pages, every one HTTP 200), plus the data location of Durable Objects and the DNS over HTTPS endpoint, which the Datenschutzerklärung also states. **Every fact holds; no difference changes a sentence of `/datenschutz`.** The Datenschutzerklärung stays a draft until the native speaker's review.

- Address "Cloudflare, Inc., 101 Townsend St., San Francisco, CA 94107, USA": holds (Privacy Policy, effective 4 November 2025, header and section "Contact information"; Annex 1 of the Data Processing Addendum writes "Street").
- The Data Processing Addendum incorporated into the Self-Serve Subscription Agreement (last updated 12 September 2025, section 6.1), the free services part of the same agreement (section 2.6): holds. The addendum is now **version 6.4, effective 3 April 2026** (C7 named no version; the date is before C7, so nothing changed since).
- GDPR page: holds in substance; its words are "no action is required to ensure that the appropriate cross-border data transfer mechanisms are in place" (because the addendum is incorporated), and the standard contractual clauses apply "should these certifications lapse".
- Standard contractual clauses of Implementing Decision 2021/914, modules two and three (addendum, sections 1.1(g) and 6.2): holds.
- EU-U.S. Data Privacy Framework: holds by the data of the list (participant 5666, "Cloudflare, Inc.", EU-US certification "Active", the date 15.09.2027); the page of the list itself needs JavaScript and was not read as text.
- Retention of the data of a page visit, no fixed period (Privacy Policy, section 11): holds.
- Network data (Self-Serve Subscription Agreement; the clause is in **section 2.5.5** under the heading 2.5, which `docs/rules-sources.md` cites as 2.5) and Cloudflare as controller except for Customer Logs and some account data (Privacy Policy, section 6): holds.
- 1.1.1.1 under the Privacy Policy, the truncated IP address deleted within 25 hours: holds ("Last updated March 27, 2024" as in C7).
- D1 Time Travel, 7 days on the Workers Free plan: holds. The jurisdiction of D1 only at creation: holds.
- Durable Objects in the jurisdiction "eu" "only run and store data within a region": holds.
- DNS over HTTPS at `https://cloudflare-dns.com/dns-query`: holds.
- Two notes for the review, no text changed: (1) the page on the data location of Durable Objects says that an object's id "will be logged outside of the specified jurisdiction for billing and debugging purposes"; our one queue object has a fixed name and its id says nothing about a visitor, but the sentence "auf Rechenzentren in der EU beschränkt" is about running and storing, not about Cloudflare's logs. (2) The page on the data location of D1 says that Workers reach a database restricted to the EU from anywhere: the report is stored in the EU, and the API Worker that reads it for a visitor runs where Cloudflare answers the visitor; the Datenschutzerklärung says "Datenbank …, die auf die EU beschränkt ist" about the storage only.

## Session C10a (02.12.2026): a reset of the connection over http://

Fedor's answer 2 of the session message: a reset of the connection over http:// is repeated once; if the repeat fails too, the redirect is "bitte manuell prüfen" with a reason of its own. A refused connection (`ECONNREFUSED`) stays "Unter http:// nicht erreichbar".

### `security-http-redirect-reset`

- Title: Weiterleitung auf https:// unklar (the same title as `security-http-redirect-manual`)
- Text: Unter http:// ist die Verbindung zu Ihrem Server zweimal abgebrochen, bevor eine Antwort kam. Ob eine Weiterleitung auf https:// eingerichtet ist, konnten wir deshalb nicht feststellen. Fragen Sie Ihren Hoster danach; ein Test im eigenen Browser sagt wenig, weil manche Browser von sich aus auf https:// wechseln.
- Used when: the request over http:// was reset (or broken off) and its one repeat failed too, by a reset, a refusal or another failure of the connection; `params.reason` is `connection-reset`. In the list "Bitte selbst prüfen" (kind `manual`): no finding, no risk, not in the priorities. Where it is: `web/lib/report-checks-texts.ts`; in `docs/review-package.md`.
- Status: Entwurf

## Session C10b (03.12.2026): the Prüfmaß "Fremde Dienste vor der Einwilligung" with an unknown service

Fedor's decision 1 of the session message: when an unknown service starts before consent (in the Stückliste "unbekannter Dienst" with "Graubereich") and no known service that needs consent does, the row is "bitte manuell prüfen", not "erfüllt". No new text: the row uses two drafts that exist since B3 part 2, in a new situation.

- The row reads: "Fremde Dienste vor der Einwilligung · Soll 0 · Ist nicht ermittelt · bitte manuell prüfen" (`MEASURE_NAMES`, `STATE_DRAFTS.notDetermined`, `RESULT_TEXTS.manual` in `web/lib/report-texts.ts`; in `docs/review-package.md` already). The same row showed this combination before only on an almost empty page.
- Why "nicht ermittelt" and not "0": the number of services that need consent before consent is not known while nobody knows what the unknown service does; "Ist 0" next to "Soll 0" would read as met. A known service with a finding still gives the count and "nicht erfüllt".
- For the review: whether "nicht ermittelt" next to "bitte manuell prüfen" reads naturally in this row. Example page: `/bericht/beispiel/unbekannter-dienst` (`npm run preview:examples`).
- Status: Entwurf (the two texts as before)

## Session C10c (03.12.2026): hosts of the platforms, a known service "bitte manuell prüfen"

No new German sentence. What changed in texts that visitors read:

- Two new short names of services in the Stückliste (`shortName` in `scanner/data/third-party-services.json`), the brands as Shopify writes them, without a German word (so not in the review package): "Shop Pay" (`shopify-shop-pay`, host `shop.app`) and "Shopify Forms" (`shopify-forms`, host `forms.shopifyapps.com`). Sources in `docs/rules-sources.md`, "Hosts of the platforms". Status: Entwurf, like the other short names (B4 part 2).
- "So prüfen wir" (`/methode`): the number of services in "Unsere Liste kennt derzeit 97 Dienste." is 97 instead of 95 (`METHOD_FACTS.services`, checked by a unit test against the rules data); the sentence is the draft of C6 above.
- The row "Fremde Dienste vor der Einwilligung" shows "nicht ermittelt" and "bitte manuell prüfen" also for a known service that the Stückliste marks "bitte manuell prüfen" (Fedor's answer 3), the two texts of C10b.
- The review package (`docs/review-package.md`) has a short block "One separate question before the review" at the start of part 1, in English for the reviewer (Fedor's answer 2); its texts are unchanged.

## Session C11 (03.12.2026): part 1 of the review package proofread by AI

There is no native speaker (Fedor's message of C11). The texts of part 1 of `docs/review-package.md` ("Vor dem Start": the legal pages, the lead form, "So prüfen wir", "Für Agenturen", the 404 page, the states of the scan screen and of the report without design) were proofread by AI in session C11, not by a native speaker. Every one of these texts REMAINS A DRAFT. A review by a person comes after the launch, if a native speaker is found (`docs/backlog.md`).

- How it was read: the agent read all 679 texts of part 1 (450 drafts, 229 final texts of the reference) in their place on the page; a second reader (a helper on another model, who had not seen the agent's corrections) read the three legal pages by the same rules. The rules: spelling, grammar and punctuation by Duden; plain language for owners of small businesses, "Sie" everywhere; the same word for the same thing across the site and as in the final texts of the reference; the usual terms of DSGVO and DDG; none of the forbidden words of the brief; no change of legal meaning, facts, deadlines, names, amounts or links.
- What changed: 42 corrections in drafts, 23 on the legal pages and 19 in the other texts of part 1. The corrected wording stands in place in the sections above (this file is compared word for word with the sources by the unit tests); the wording before, the kind and the reason of every correction are in `docs/review-c11.md`.
- What did not change: no final text of the reference; no text of part 2; nothing in `design/`. Proposals that would change a meaning were not applied and are listed with a recommendation in `docs/review-c11.md`, for Fedor.
- The question at the start of the package (the heading "Soll nach Gesetz und Richtlinie, Ist auf Ihrer Startseite" above the row "Sicherheits-Header · 5 von 5"): the answer is yes, a reader can take every target for a legal duty. Recommendation, not applied: "Soll nach Gesetz und Empfehlung, Ist auf Ihrer Startseite". The reasoning is in `docs/review-c11.md`; the decision is Fedor's ("Note for Fedor" at the end of this file).
- Status of every text of part 1: Entwurf, proofread by AI (C11), not reviewed by a native speaker.

## Session C11, end (03.12.2026): Fedor's answers to the review by AI

Fedor's message at the end of session C11. **Every text here is a draft**, proofread by AI and not by a native speaker, and not legal advice. The wording before stands in `docs/review-c11.md` (sections 2.1, 3, 5 and 8).

### Two decided texts instead of final texts of the reference

`design/` stays as it is; `npm run visual` and `motion` put the decided text into the reference (`web/scripts/image-diff.ts`), as for the home page (C8) and the BFSG page (C7).

- The line next to the heading "Prüfmaße" of every report (`REPORT_TEXTS.measuresLead`, `web/lib/report-texts.ts`). Reference (final, `design/reference/bericht.html`): "Soll nach Gesetz und Richtlinie, Ist auf Ihrer Startseite". Now (Fedor: decided): "Soll nach Gesetz und Empfehlung, Ist auf Ihrer Startseite". Reason: next to "Gesetz" a German reader takes "Richtlinie" for a legal act, and the table also holds rows that no law names ("Sicherheits-Header").
- Exit 4 of the BFSG page (`BFSG_EXITS[3].text`, `web/lib/bfsg-view.ts`). Reference (final, `design/reference/bfsg.html`): "Als Kleinstunternehmen gelten die Pflichten für Dienstleistungen nicht für Sie. Datenschutz und Impressum betreffen Sie trotzdem." Now (Fedor: decided): "Für Sie als Kleinstunternehmen gelten die Pflichten für Dienstleistungen nicht. Datenschutz und Impressum betreffen Sie trotzdem." The same statement (§ 3 Abs. 3 BFSG, `docs/rules-sources.md`, "BFSG page"); only the word order of the first sentence changed.
- Status: Entwurf (decided by Fedor, proofread by AI).

### Four corrections of the Datenschutzerklärung (Fedor's answer 2: four of the ten points of `docs/review-c11.md`, section 2.1)

The corrected wording stands in place in section "Session C4" above (compared word for word with `web/lib/legal-texts.ts`); the other six points stay as they are.

- Entry 52 ("Schutz vor Missbrauch"). Was: "Dieser Zähler wird nicht gespeichert." Now: "Dieser Zähler steht nur im Arbeitsspeicher und wird nicht in der Datenbank gespeichert." Checked in the code on 03.12.2026: the counter is the `VisitorLimiter` of the API Worker (`worker/src/api/visitor-limits.ts`), one object in the memory of the isolate (`worker/src/app.ts`); the visitor key is kept nowhere else (no D1, no log, no answer).
- Entries 55 ("Sicherheitsaufgabe bei Prüfung und Anfrage") and 78 ("Wie lange wir Daten speichern"). Was: "nach ihrem Ablauf (fünf Minuten)". Now: "nach Ablauf ihrer Gültigkeit (fünf Minuten)". Checked in the code on 03.12.2026: a challenge expires 300 seconds after it was created (`ALTCHA_SETTINGS.ttlSeconds`, `worker/src/queue/altcha.ts`); the identifier of a solved challenge is kept until that time and deleted with the next accepted solution after it.
- Entry 42 ("Angaben aus geprüften Websites"). Was: "… von Selbstständigen und kleinen Unternehmen." Now: "… von Selbstständigen und von Personen, die im Impressum kleiner Unternehmen genannt sind." (A company is no data subject.)
- Entry 70 ("Empfänger"). Was: "Die Daten des Dienstes verarbeitet Cloudflare in unserem Auftrag, E-Mails an uns unser E-Mail-Anbieter." Now: "Cloudflare verarbeitet die Daten des Dienstes in unserem Auftrag; E-Mails an uns verarbeitet unser E-Mail-Anbieter." The e-mail provider is not called a processor on our behalf. No other place of the three legal pages calls it one ("Das Wichtigste in Kürze": "E-Mails an uns bei unserem E-Mail-Anbieter"; "E-Mails an uns": "Unsere E-Mails liegen bei unserem E-Mail-Anbieter").
- Status: Entwurf (decided by Fedor, proofread by AI).

### Two small changes (Fedor, end of C11)

- "So prüfen wir": the last line reads "Stand: Dezember 2026" (`METHOD_UPDATED`, `web/lib/info-texts.ts`); the page changed on 03.12.2026 (C10c, C11). "Für Agenturen" keeps "Stand: November 2026".
- "USt-IdNr." with the full stop of the abbreviation also in the five texts of part 2 that wrote "USt-IdNr" (`web/lib/report-checks-texts.ts`: the name of the field and the texts of `legal-impressum-same-page`, `legal-impressum-pdf` and `legal-field-not-found`, one and several), as part 1 since C11. At the end of a question the full stop of the abbreviation stays before the question mark ("… Handelsregister und USt-IdNr.?"). The section "The list of manual checks and hints" above holds the new wording. The older drafts of the same text ids (section "Session texts-fix" above: "Fix: Bitte manuell prüfen: …") are not shown on the site and were not changed.
- Status: Entwurf.

## Session P1 (03.12.2026): the help block with a missing redirect

Fedor's message of session P1, after his check of the live site from a phone. **A draft**, not reviewed by a native speaker.

- The help block of the report ("Ich behebe die Funde für Sie: {Aufgaben}. Antwort per E-Mail.", section "Session B4 part 2" above) names the finding "Keine Weiterleitung von http:// auf https://" (`security-http-no-redirect`) now with its own task: "Weiterleitung auf HTTPS einrichten" (`HELP_TASKS.redirect`, `web/lib/report-detail-texts.ts`). Before it was "HTTPS einrichten", which a visitor whose site has HTTPS reads as wrong. Example: "Ich behebe die Funde für Sie: Weiterleitung auf HTTPS einrichten, Sicherheits-Header setzen. Antwort per E-Mail."
- When the report finds the site without HTTPS (`security-https-missing`), both findings stay "HTTPS einrichten", once, as before: setting HTTPS up includes the redirect (its fix text ends with "Leiten Sie danach alle Aufrufe von http:// dauerhaft auf https:// weiter."). When HTTPS is "bitte manuell prüfen", the missing redirect is "Weiterleitung auf HTTPS einrichten", because the line names only what the finding says.
- The line stands on no page that `npm run visual` compares with the reference (the example report names Google Fonts, Google Analytics and the contrast), so no decided text in the reference.
- Status: Entwurf.

## Session P2 (03.12.2026): the name of the STRATO website builder

Fedor's message of session P2: the builder of STRATO is detected and named, without fix steps of its own. **A draft**, not reviewed by a native speaker.

- The line "System" of the head of the report names it "STRATO Homepage-Baukasten" (`SYSTEM_NAMES.strato`, `web/lib/scan-texts.ts`). By STRATO's own product page (https://www.strato.de/homepage-baukasten/): the heading "Homepage-Baukasten", the brand STRATO, and in its text "STRATO Homepage-Baukasten"; the tariffs are called "SmartWebsite", which names a tariff, not the builder.
- The name stands nowhere else: no tab of the "Montageanleitung", no sentence "Zu jedem gibt es eine Anleitung für …" on the scan screen (`docs/cms-fingerprints.md`, "STRATO Homepage-Baukasten"), not in the lists of systems on the home page and on "So prüfen wir".
- Status: Entwurf.

## Sources

- W3C, Web Content Accessibility Guidelines (WCAG) 2.2: https://www.w3.org/TR/WCAG22/
- W3C, Understanding SC 1.1.1 Non-text Content: https://www.w3.org/WAI/WCAG22/Understanding/non-text-content.html
- W3C, Understanding SC 1.3.1 Info and Relationships: https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships.html
- W3C, Understanding SC 1.4.3 Contrast (Minimum) (4.5:1, 3:1 for large text, definition of large text): https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html
- W3C, Understanding SC 2.4.4 Link Purpose (In Context): https://www.w3.org/WAI/WCAG22/Understanding/link-purpose-in-context.html
- W3C, Understanding SC 3.1.1 Language of Page: https://www.w3.org/WAI/WCAG22/Understanding/language-of-page.html
- W3C, Understanding SC 3.3.2 Labels or Instructions: https://www.w3.org/WAI/WCAG22/Understanding/labels-or-instructions.html
- W3C, Understanding SC 4.1.2 Name, Role, Value: https://www.w3.org/WAI/WCAG22/Understanding/name-role-value.html
- Deque, axe-core rule descriptions (rules and their WCAG tags): https://github.com/dequelabs/axe-core/blob/develop/doc/rule-descriptions.md
- WebAIM, The WebAIM Million (the six most common automatically detected error types): https://webaim.org/projects/million/
- MDN, lang attribute: https://developer.mozilla.org/en-US/docs/Web/HTML/Global_attributes/lang
- IETF, RFC 5646 (BCP 47), Tags for Identifying Languages (subtags separated by hyphens): https://www.rfc-editor.org/rfc/rfc5646
- IETF, RFC 6797, HTTP Strict Transport Security (section 6.1.1: max-age, max-age=0 ends HSTS for the host; section 8.1: the header is ignored over non-secure transport): https://www.rfc-editor.org/rfc/rfc6797
- MDN, Strict-Transport-Security: https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Strict-Transport-Security
- MDN, Content-Security-Policy: https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Content-Security-Policy
- MDN, Content-Security-Policy-Report-Only: https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Content-Security-Policy-Report-Only
- W3C, Content Security Policy Level 3 (meta element: no frame-ancestors, report-uri or sandbox, and it applies only to content after it): https://www.w3.org/TR/CSP3/
- MDN, X-Content-Type-Options: https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/X-Content-Type-Options
- WHATWG, Fetch Standard, X-Content-Type-Options header (only "nosniff"): https://fetch.spec.whatwg.org/#x-content-type-options-header
- MDN, Referrer-Policy (default strict-origin-when-cross-origin, comma-separated fallback list): https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Referrer-Policy
- W3C, Referrer Policy: https://www.w3.org/TR/referrer-policy/
- MDN, meta name="referrer": https://developer.mozilla.org/en-US/docs/Web/HTML/Element/meta/name
- WHATWG, HTML Standard, meta name="referrer" (legacy values never, default, always, origin-when-crossorigin): https://html.spec.whatwg.org/multipage/semantics.html#meta-referrer
- MDN, Permissions-Policy: https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Permissions-Policy
- MDN, Feature-Policy (renamed to Permissions-Policy, deprecated): https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Feature-Policy
- W3C, Permissions Policy: https://www.w3.org/TR/permissions-policy/
- Chromium Blog, "A secure web is here to stay" (HTTP pages marked "Not secure"): https://blog.chromium.org/2018/02/a-secure-web-is-here-to-stay.html
- Let's Encrypt (free TLS certificates): https://letsencrypt.org/

## Note for Fedor

The Prüfmaße table in `design/reference/bericht.html` is headed "Soll nach Gesetz und Richtlinie" and contains the row "Sicherheits-Header" with "5 von 5" as the target. A reader can take this to mean that a law requires these five headers, while the drafts above say on purpose that no law names them. `design/` is read-only for the agent, so nothing was changed there; this is only a question for you: keep the heading as it is, or reword it (for example "Soll nach Gesetz, Richtlinie und gängiger Praxis") in a later design change.

Decided by Fedor on 03.12.2026 (end of session C11): the site shows "Soll nach Gesetz und Empfehlung, Ist auf Ihrer Startseite"; the file in `design/` stays as it is (section "Session C11, end" above).
