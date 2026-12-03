# Review C11: part 1 of the review package, proofread by AI

Session C11, 03.12.2026. There is no native speaker (Fedor's message of C11), so the agent proofread part 1 of `docs/review-package.md` ("Vor dem Start") itself. **Every text of part 1 remains a draft**: this is a review by AI, not by a native speaker and not by a lawyer.

The entry numbers below are those of `docs/review-package.md` (rebuilt in this session; the numbering did not change). The reason of every correction is in Russian, one sentence, as the session message asks.

## How it was read

- The agent read all 679 texts of part 1 in their place on the page: 450 drafts and 229 final texts of the reference.
- A second reader (one helper on Sonnet, who had not seen the agent's corrections) read the 114 entries of the three legal pages by the same rules.
- The rules: spelling, grammar and punctuation by Duden; plain language for owners of small businesses, "Sie" everywhere; the same word for the same thing across the site and as in the final texts of the reference; the usual terms of DSGVO and DDG; none of the forbidden words of the brief; no change of legal meaning, facts, deadlines, names, amounts or links; the text fits its place at 1440 and 390 px.
- Final texts of the reference were not changed. `design/` was not touched.

## Numbers

- Texts read: 679 (450 drafts, 229 final).
- Corrections applied: 42, in 35 texts. Legal pages 23 (in 17 texts), other texts of part 1 19 (in 18 texts).
- By kind: Stil 19, Terminologie 10, Rechtschreibung 9, Grammatik 4.
- By page: Datenschutzerklärung 17, Erklärung zur Barrierefreiheit 6, Impressum 0, "So prüfen wir" 8, report 9, lead form 1, form of the home page 1. "Für Agenturen", the 404 page, the scan screen, the header and the footer: 0.
- Proposals not applied: 15. Ten would change a meaning or a fact (listed with a recommendation for Fedor), four are a matter of taste, one cannot be written with the tools of the session (no-break spaces).
- Forbidden words of the brief in part 1: 0 found.
- "Sie": the same everywhere, no "du" or "ihr" found.

## 1. Corrections applied

Where: `/datenschutz` and `/barrierefreiheit` in `web/lib/legal-texts.ts`, the report in `web/lib/report-texts.ts`, "So prüfen wir" in `web/lib/info-texts.ts`, the lead form in `web/lib/lead-texts.ts`, the form of the home page in `web/lib/scan-texts.ts`. The same wording stands in `docs/content-drafts.md` (the unit tests compare it word for word) and in the copies of the check scripts and tests.

### Datenschutzerklärung (`/datenschutz`), 17 corrections

1. Entry 20, `DATENSCHUTZ.sections[0].blocks[2].p[0]`
   - Was: «Für Fragen zum Datenschutz und für Ihre Rechte genügt eine E-Mail an diese Adresse.»
   - Became: «Für Fragen zum Datenschutz und zur Ausübung Ihrer Rechte genügt eine E-Mail an diese Adresse.»
   - Kind: Stil
   - Причина: письмо нужно не «для прав», а чтобы ими воспользоваться; «Ausübung der Rechte» — обычная формула DSGVO.

2. Entry 31, `DATENSCHUTZ.sections[2].blocks[3].p[0]`
   - Was: «… etwa Statistiken über Aufrufe und Fehler und Bewertungen von IP-Adressen nach ihrem Risiko.»
   - Became: «… etwa Statistiken über Aufrufe und Fehler sowie Bewertungen von IP-Adressen nach ihrem Risiko.»
   - Kind: Stil
   - Причина: два «und» подряд допускали неверную группировку («Fehler und Bewertungen»); «sowie» отделяет второй член перечня.

3. Entry 31, the same text
   - Was: «Diese darf Cloudflare nach seinen Vertragsbedingungen selbst nutzen …»
   - Became: «Diese eigenen Daten darf Cloudflare nach seinen Vertragsbedingungen selbst nutzen …»
   - Kind: Stil
   - Причина: «Diese» могло относиться к IP-адресам, статистикам или оценкам; теперь названо то же, что в предыдущей фразе и в разделе о получателях («die eigenen Daten»).

4. Entry 34, `DATENSCHUTZ.sections[3].blocks[0].p[0]`
   - Was: «… öffnet die Startseite und, wenn sie es verlinkt, das Impressum der Website.»
   - Became: «… öffnet die Startseite und, wenn sie darauf verlinkt, das Impressum der Website.»
   - Kind: Stil
   - Причина: сайт везде говорит «auf etwas verlinken» (запись 609: «wenn Ihre Startseite darauf verlinkt»), а «es verlinkt» читалось неровно.

5. Entry 34, the same text
   - Was: «Er klickt nichts an und stimmt keinem Cookie-Banner zu.»
   - Became: «Er klickt nichts an und stimmt in keinem Einwilligungsbanner zu.»
   - Kind: Terminologie
   - Причина: на сайте этот элемент называется «Einwilligungsbanner» (записи 481, 523, 612, 613), и согласие дают «в баннере», а не «баннеру».

6. Entry 34, the same text
   - Was: «… nach seinen Angaben speichert Cloudflare dort die IP-Adresse des Absenders nur gekürzt …»
   - Became: «… nach eigenen Angaben speichert Cloudflare dort die IP-Adresse des Absenders nur gekürzt …»
   - Kind: Stil
   - Причина: «seinen» можно было отнести к DNS-сервису, и оно указывало вперёд на «Cloudflare»; «nach eigenen Angaben» — устойчивый оборот без этой двусмысленности.

7. Entry 35, `DATENSCHUTZ.sections[3].blocks[1].p[0]`
   - Was: «Die Prüfungen steuert ein Programm bei Cloudflare, das auf Rechenzentren in der EU beschränkt ist …»
   - Became: «Die Prüfungen steuert ein Programm, das bei Cloudflare läuft und auf Rechenzentren in der EU beschränkt ist …»
   - Kind: Grammatik
   - Причина: придаточное стояло после «Cloudflare» и читалось как «Cloudflare ограничен дата-центрами ЕС» (оба слова среднего рода); теперь оно однозначно относится к программе.

8. Entry 35, the same text
   - Was: «… bei einer Prüfung mit Browser nennt der Bericht es.»
   - Became: «… bei einer Prüfung mit Browser nennt es der Bericht.»
   - Kind: Stil
   - Причина: безударное местоимение в немецком стоит перед подлежащим-существительным; прежний порядок слов звучал как калька.

9. Entry 35, the same text
   - Was: «… lädt eine Schnellprüfung ohne Browser nur den Quelltext und die Kopfzeilen dieser Seiten.»
   - Became: «… lädt eine Schnellprüfung ohne Browser nur den Quelltext und die HTTP-Header von Startseite und Impressum.»
   - Kind: Terminologie
   - Причина: сайт и эталон говорят «HTTP-Header», «Header» и «Sicherheits-Header» (записи 622, 804), «Kopfzeilen» обычно значит колонтитулы документа, а «dieser Seiten» в этом абзаце не на что было опереть — страницы названы так же, как в записи 34.

10. Entry 38, `DATENSCHUTZ.sections[3].blocks[4].p[0]`
    - Was: «Jeder Bericht hat eine zufällige Adresse, die sich nicht erraten lässt.»
    - Became: «Jeder Bericht hat einen zufälligen Link, der sich nicht erraten lässt.»
    - Kind: Terminologie
    - Причина: «Adresse» на этой странице везде значит адрес проверяемого сайта, а следующая фраза уже говорит «Wer diesen Link hat».

11. Entry 50, `DATENSCHUTZ.sections[5].blocks[1].p[0]`
    - Was: «… mit den Zeiten Ihrer Starts und Anfragen der letzten Stunde und ihrer Zahl an diesem Tag.»
    - Became: «… mit den Zeiten Ihrer Starts und Anfragen in der letzten Stunde und deren Zahl an diesem Tag.»
    - Kind: Stil
    - Причина: цепочка родительных падежей читалась тяжело, а «ihrer» легко принять за обращение «Ihrer»; «in der letzten Stunde … deren Zahl» однозначно.

12. Entry 55, `DATENSCHUTZ.sections[6].blocks[0].p[0]`
    - Was: «Sie sagt nichts über Sie aus und wird gelöscht, …»
    - Became: «Die Kennung sagt nichts über Sie aus und wird gelöscht, …»
    - Kind: Stil
    - Причина: «Sie» (метка задачи) в начале предложения рядом с «Sie» (читатель) сбивает при чтении.

13. Entry 58, `DATENSCHUTZ.sections[7].blocks[0].p[0]`
    - Was: «Während eine Prüfung läuft, merkt sich der Prüfbildschirm im Speicher Ihres Browsers …»
    - Became: «Während eine Prüfung läuft, merkt sich die Seite der Prüfung im Speicher Ihres Browsers …»
    - Kind: Terminologie
    - Причина: слова «Prüfbildschirm» посетитель нигде на сайте не видит; сайт называет её «die Seite der Prüfung» (запись 529).

14. Entry 63, `DATENSCHUTZ.sections[8].blocks[3].p[0]`
    - Was: «Geht es um einen Auftrag, ist es Art. 6 Abs. 1 lit. b DSGVO.»
    - Became: «Geht es um einen Auftrag, ist die Rechtsgrundlage Art. 6 Abs. 1 lit. b DSGVO.»
    - Kind: Stil
    - Причина: после фразы о «berechtigtes Interesse» у «ist es» не было ясного слова, к которому оно относится; основание (lit. b) то же.

15. Entry 65, `DATENSCHUTZ.sections[9].blocks[0].p[0]`
    - Was: «Auch das Formular schützt die Sicherheitsaufgabe.»
    - Became: «Auch das Formular ist durch die Sicherheitsaufgabe geschützt.»
    - Kind: Grammatik
    - Причина: именительный и винительный падежи у обоих слов совпадают, и фраза читалась как «форма защищает задачу».

16. Entry 66, `DATENSCHUTZ.sections[9].blocks[1].p[0]` (the paragraph stands twice in `docs/content-drafts.md`, sessions C4 and C5)
    - Was: «Die Nachricht enthält nur die Worte „Neue Anfrage“, …»
    - Became: «Die Benachrichtigung enthält nur die Worte „Neue Anfrage“, …»
    - Kind: Terminologie
    - Причина: через две фразы «Ihre Nachricht» — это сообщение посетителя; уведомление в Telegram теперь названо другим словом, как глагол «benachrichtigt» перед ним.

17. Entry 81, `DATENSCHUTZ.sections[11].blocks[1].p[0]`
    - Was: «… noch bis zu 7 Tage lang aus der Sicherung der Datenbank wiederherstellen …»
    - Became: «… noch bis zu sieben Tage lang aus der Sicherung der Datenbank wiederherstellen …»
    - Kind: Rechtschreibung
    - Причина: страница пишет числа до двенадцати словами («fünf Minuten», «Eine Minute»), «7» было единственным исключением; срок тот же.

### Erklärung zur Barrierefreiheit (`/barrierefreiheit`), 6 corrections

18. Entry 107, `BARRIEREFREIHEIT.sections[2].blocks[0].ul[0][0]`
    - Was: «Die Sprache dieser Texte ist nicht eigens ausgezeichnet, …»
    - Became: «Die Sprache dieser Texte ist nicht eigens gekennzeichnet, …»
    - Kind: Stil
    - Причина: «ausgezeichnet» неспециалист читает как «отличный»; «gekennzeichnet» говорит то же (язык не размечен) без этого значения.

19. Entry 107, the same text
    - Was: «… und wie verständlich sie sind, liegt nicht bei uns.»
    - Became: «… und wie verständlich sie sind, liegt nicht in unserer Hand.»
    - Kind: Stil
    - Причина: «liegt nicht bei uns» звучит оборванно; устойчивое выражение — «liegt nicht in unserer Hand».

20. Entry 108, `BARRIEREFREIHEIT.sections[2].blocks[0].ul[1][0]`
    - Was: «Die Startseite und der Prüfbildschirm sagen das in einem Hinweis.»
    - Became: «Die Startseite und die Seite der Prüfung sagen das in einem Hinweis.»
    - Kind: Terminologie
    - Причина: то же слово, что в записи 58: посетитель знает «Seite der Prüfung», а не «Prüfbildschirm».

21. Entry 109, `BARRIEREFREIHEIT.sections[2].blocks[0].ul[2][0]`
    - Was: «Währenddessen steht „Prüfung wird gestartet.“ unter dem Formular, …»
    - Became: «Währenddessen steht „Prüfung wird gestartet“ unter dem Formular, …»
    - Kind: Rechtschreibung
    - Причина: по Duden точка в конце цитаты, встроенной в предложение, опускается.

22. Entry 110, `BARRIEREFREIHEIT.sections[2].blocks[0].ul[3][0]`
    - Was: «Ob das PDF für Screenreader ausgezeichnet ist, hängt vom Browser ab.»
    - Became: «Ob das PDF für Screenreader aufbereitet ist, hängt vom Browser ab.»
    - Kind: Stil
    - Причина: здесь «ausgezeichnet» особенно легко прочитать как «отлично подходит»; «aufbereitet» значит «подготовлен для чтения программой».

23. Entry 114, `BARRIEREFREIHEIT.sections[3].blocks[0].p[2]`
    - Was: «: welche Seite, was nicht funktioniert und, wenn Sie mögen, welches Hilfsmittel Sie nutzen.»
    - Became: «: auf welcher Seite die Barriere auftritt, was nicht funktioniert und, wenn Sie mögen, welches Hilfsmittel Sie nutzen.»
    - Kind: Grammatik
    - Причина: «welche Seite» было обрывком без глагола между двумя придаточными; теперь все три члена перечня построены одинаково.

### Form of the home page (`/`), 1 correction

24. Entry 271, `SCAN_TEXTS.form.invalid`
    - Was: «Das ist keine Web-Adresse, die wir prüfen können. …»
    - Became: «Das ist keine Webadresse, die wir prüfen können. …»
    - Kind: Rechtschreibung
    - Причина: Duden пишет «Webadresse» слитно, как «Website» на всём сайте.

### Lead form (`/anfrage`), 1 correction

25. Entry 320, `LEAD_TEXTS.fields.email.invalid`
    - Was: «Bitte prüfen Sie Ihre E-Mail-Adresse, zum Beispiel name@ihre-website.de.»
    - Became: «Bitte prüfen Sie Ihre E-Mail-Adresse. Beispiel: name@ihre-website.de.»
    - Kind: Stil
    - Причина: фраза читалась как «проверьте, например, адрес name@…»; образец теперь стоит отдельно, как в подсказке формы на главной («Bitte geben Sie sie so ein: …»).

### Report (`/bericht`): notes and states without design, 9 corrections

26. Entry 495, `STATE_DRAFTS.visitNote`
    - Was: «… und ist eingestellt wie ein Besucher aus Deutschland: deutsche Sprache, Zeitzone Berlin.»
    - Became: «… und ist eingestellt wie bei einem Besucher aus Deutschland: deutsche Sprache, Zeitzone Berlin.»
    - Kind: Stil
    - Причина: настроен браузер, а не человек: сравнение шло с посетителем, а не с его браузером.

27. Entry 496, `STATE_DRAFTS.visitNoteCountry`
    - Was: «Manche Dienste und Cookie-Banner richten sich nach dem Land des Besuchers.»
    - Became: «Manche Dienste und Einwilligungsbanner richten sich nach dem Land des Besuchers.»
    - Kind: Terminologie
    - Причина: это тот же баннер согласия, который отчёт везде называет «Einwilligungsbanner».

28. Entry 496, the same text
    - Was: «Aus Deutschland aufgerufen kann das Ergebnis abweichen.»
    - Became: «Bei einem Aufruf aus Deutschland kann das Ergebnis abweichen.»
    - Kind: Grammatik
    - Причина: причастный оборот относился к «das Ergebnis», хотя открывают страницу, а не результат.

29. Entry 507, `STATE_DRAFTS.almostEmpty`
    - Was: «Deshalb zeigen wir keine Befunde, sondern nur Punkte, die Sie bitte manuell prüfen.»
    - Became: «Deshalb zeigen wir keine Funde, sondern nur Punkte, die Sie bitte manuell prüfen.»
    - Kind: Terminologie
    - Причина: в отчёте и на странице проверки это «Funde»; запись 201 говорит ту же фразу со словом «Funde».

30. Entry 512, `STATE_DRAFTS.truncatedPage.homepage-text`
    - Was: «… als die Prüfung liest (100 000 Zeichen).» (with a plain space)
    - Became: «… als die Prüfung liest (100.000 Zeichen).»
    - Kind: Rechtschreibung
    - Причина: с обычным пробелом число может разорваться между строками; Duden допускает точку как разделитель тысяч, и форма заявки уже пишет «2.000 Zeichen».

31. Entry 513, `STATE_DRAFTS.truncatedPage.homepage-links`
    - Was: «… (mehr als 1 500 Links oder ungewöhnlich lange Adressen).»
    - Became: «… (mehr als 1.500 Links oder ungewöhnlich lange Adressen).»
    - Kind: Rechtschreibung
    - Причина: та же, что в правке 30.

32. Entry 514, `STATE_DRAFTS.truncatedPage.homepage-elements`
    - Was: «… (mehr als 20 000 HTML-Elemente).»
    - Became: «… (mehr als 20.000 HTML-Elemente).»
    - Kind: Rechtschreibung
    - Причина: та же, что в правке 30.

33. Entry 515, `STATE_DRAFTS.truncatedPage.impressum-elements`
    - Was: «… (mehr als 20 000 HTML-Elemente).»
    - Became: «… (mehr als 20.000 HTML-Elemente).»
    - Kind: Rechtschreibung
    - Причина: та же, что в правке 30.

34. Entry 516, `STATE_DRAFTS.truncatedPage.impressum-text`
    - Was: «… als die Prüfung liest (100 000 Zeichen).»
    - Became: «… als die Prüfung liest (100.000 Zeichen).»
    - Kind: Rechtschreibung
    - Причина: та же, что в правке 30.

### "So prüfen wir" (`/methode`), 8 corrections

35. Entry 610, `METHOD_SECTIONS[0].blocks[1].p[0]`
    - Was: «Er ist eingestellt wie ein Besucher aus Deutschland: …»
    - Became: «Er ist eingestellt wie bei einem Besucher aus Deutschland: …»
    - Kind: Stil
    - Причина: та же, что в правке 26, и обе фразы теперь говорят одинаково.

36. Entry 619, `METHOD_SECTIONS[3].blocks[0].ul[1][0]`
    - Was: «… Handelsregister und USt-IdNr; ob Ihre Startseite …»
    - Became: «… Handelsregister und USt-IdNr.; ob Ihre Startseite …»
    - Kind: Rechtschreibung
    - Причина: сокращение «Nr.» пишется с точкой (Duden), обычная запись — «USt-IdNr.».

37. Entry 625, `METHOD_SECTIONS[4].blocks[1].ul[0][0]`
    - Was: «Google Fonts von Servern von Google: Dazu gibt es ein Urteil …»
    - Became: «Google Fonts von Google-Servern: Dazu gibt es ein Urteil …»
    - Kind: Stil
    - Причина: два «von» подряд; «Google-Servern» — слово эталона («direkt von Google-Servern»).

38. Entry 626, `METHOD_SECTIONS[4].blocks[1].ul[1][0]`
    - Was: «… Pixel sozialer Netzwerke und Aufzeichnungen von Besuchen wie Hotjar.»
    - Became: «… Pixel sozialer Netzwerke und Dienste zur Aufzeichnung von Besuchen wie Hotjar.»
    - Kind: Stil
    - Причина: Hotjar — сервис, а не «запись»; перечень называет сервисы.

39. Entry 632, `METHOD_SECTIONS[5].blocks[0].p[0]`
    - Was: «Was die Prüfung nicht sicher feststellen kann, nennt der Bericht „bitte manuell prüfen“ und nie einen Fehler, …»
    - Became: «Was die Prüfung nicht sicher feststellen kann, kennzeichnet der Bericht mit „bitte manuell prüfen“ und nie als Fehler, …»
    - Kind: Stil
    - Причина: у «nennt» было два разных дополнения (цитата и «einen Fehler»); «kennzeichnet mit … und nie als Fehler» читается ровно и говорит то же.

40. Entry 642, `METHOD_SECTIONS[6].blocks[0].ul[7][0]`
    - Was: «Sechs Fehlerarten sind nur ein Ausschnitt.»
    - Became: «Sechs Fehlertypen sind nur ein Ausschnitt.»
    - Kind: Terminologie
    - Причина: отчёт называет их «Fehlertypen» («keinen der sechs geprüften Fehlertypen»).

41. Entry 645, `METHOD_SECTIONS[7].blocks[0].p[0]`
    - Was: «Bei unseren Messungen lag er in verschiedenen Ländern der EU, …»
    - Became: «Bei unseren Messungen lief er in verschiedenen Ländern der EU, …»
    - Kind: Stil
    - Причина: «er» — это браузер, а браузер «läuft»; «liegen» может дата-центр (так сказано в Datenschutzerklärung о дата-центрах).

42. Entry 646, `METHOD_SECTIONS[7].blocks[1].p[0]`
    - Was: «Auf einer Website sendete ein Analysedienst bei unseren Prüfungen aus Italien …»
    - Became: «Auf einer Website sendete ein Statistikdienst bei unseren Prüfungen aus Italien …»
    - Kind: Terminologie
    - Причина: категория в отчёте и на этой же странице называется «Statistik» и «Statistikdienste».

## 2. Not applied

### 2.1 Would change a meaning or a fact: for Fedor, each with a recommendation (10)

All ten are on the legal pages; all come from the second reader (five of them the reader itself marked "not without the owner").

1. Entries 13 (Impressum) and 37 (Datenschutzerklärung): «Befunde» → «Funde».
   - Почему нет: «Fund» в продукте — это карточка с риском, а отчёт хранит ещё подсказки и пункты «bitte manuell prüfen»; замена сузила бы то, что Impressum и Datenschutzerklärung говорят об отчёте.
   - Рекомендация: оставить «Befunde» как общее слово юридических страниц. Если нужно одно слово на всём сайте: в записи 13 «technische Fakten» (как на «So prüfen wir», запись 633), в записи 37 «die Ergebnisse der Prüfung mit ihren Belegen».
   - Counted as two proposals.

2. Entry 35: «Ist der Browser für den Tag ausgelastet» → «Ist die Laufzeit des Browsers für den Tag aufgebraucht».
   - Почему нет: быстрая проверка включается не только когда израсходовано время браузера, но и при дневном пределе числа полных проверок и при отказе Cloudflare (`worker/src/queue/core.ts`); новая формулировка назвала бы одну причину из трёх.
   - Рекомендация: оставить.

3. Entry 45: «Das berechtigte Interesse ist die Prüfung von Pflichtangaben» → «Unser berechtigtes Interesse ist …».
   - Почему нет: чей интерес назван основанием по Art. 6 Abs. 1 lit. f DSGVO — юридическое утверждение (закон допускает и интерес третьих лиц).
   - Рекомендация: оставить; изменить только по решению Федора.

4. Entry 61: «Unsere E-Mails liegen bei unserem E-Mail-Anbieter:» → «Die E-Mails an uns liegen …».
   - Почему нет: сузило бы фразу до входящих писем, а у провайдера лежат и ответы; текст закреплён тестом.
   - Рекомендация: оставить.

5. Entry 52: «Dieser Zähler wird nicht gespeichert.»
   - Почему нет: рядом стоит «in seinem Arbeitsspeicher», а счётчик есть в списке «Wie lange wir Daten speichern», и читатель видит противоречие; но любое уточнение — это утверждение о хранении данных.
   - Рекомендация: «Dieser Zähler steht nur im Arbeitsspeicher und wird nicht in der Datenbank gespeichert.»

6. Entries 55 and 78: «nach ihrem Ablauf (fünf Minuten)».
   - Почему нет: неясно, что именно истекает за пять минут; уточнение называет факт о сроке.
   - Рекомендация: «nach Ablauf ihrer Gültigkeit (fünf Minuten)», если пять минут — срок действия задачи.

7. Entry 42: «… etwa Namen, Anschriften und E-Mail-Adressen von Selbstständigen und kleinen Unternehmen.»
   - Почему нет: предприятие не является субъектом данных, и правка меняет юридическую формулировку.
   - Рекомендация: «… von Selbstständigen und den Menschen hinter kleinen Unternehmen».

8. Entry 70: «Die Daten des Dienstes verarbeitet Cloudflare in unserem Auftrag, E-Mails an uns unser E-Mail-Anbieter.»
   - Почему нет: глагол пропущен и «uns unser» сталкиваются, но вставка глагола решает, действует ли почтовый провайдер «in unserem Auftrag».
   - Рекомендация, если провайдер тоже обработчик по поручению: «Cloudflare verarbeitet die Daten des Dienstes und unser E-Mail-Anbieter die E-Mails an uns, beide in unserem Auftrag.»

9. Entry 30: «Standardvertragsklauseln» or the word of Art. 46 Abs. 2 lit. c DSGVO, «Standarddatenschutzklauseln».
   - Почему нет: оба слова употребительны, выбор термина закона — решение о юридическом тексте.
   - Рекомендация: оставить.

### 2.2 A matter of taste (4)

1. Entry 20: «an diese Adresse» → «an diese E-Mail-Adresse». Почему нет: «eine E-Mail an diese E-Mail-Adresse» — повтор, а «eine E-Mail an» уже говорит, какой адрес имеется в виду.
2. Entry 38: «wird nirgends festgehalten» → «wird nirgends erfasst». Почему нет: «festhalten» в значении «записать» обычно, и в этом предложении иначе его не прочитать.
3. Entry 47: «weiter abrufbar» → «weiterhin abrufbar». Почему нет: оба варианта правильны.
4. Entry 60: another order of the list («Ihre Nachricht und, wenn Sie ihn nennen, Ihren Namen»). Почему нет: исходный порядок правильный и читается.

Parts of applied proposals that were not taken over: in entry 108 the reader's «weisen in einem Hinweis darauf hin» (тавтология «Hinweis … hinweisen»; «sagen das in einem Hinweis» — простой язык сайта), in entry 114 «wenn Sie möchten» for «wenn Sie mögen» (оба правильны), in entry 34 the reader's «nach Angaben von Cloudflare speichert der Dienst» (взят более короткий оборот «nach eigenen Angaben»).

### 2.3 Not possible with the tools of the session (1)

No-break spaces in citations and numbers of the legal pages («§ 5», «Art. 6 Abs. 1 lit. f», «§ 25 Abs. 2 Nr. 2», «30 Tagen», «2:30 Uhr UTC»): Duden recommends them so that a citation does not break across two lines. The file tools of the session write a plain space for U+00A0, and `docs/content-drafts.md` is compared with the sources word for word. In `docs/backlog.md`. What it looks like today: at 390 px a citation can break across two lines (seen in entry 58: «§ 25 Abs. 2» at the end of a line, «Nr. 2 TDDDG» on the next); it stays readable.

### 2.4 Looked at by the agent and left as it is

- Entries 201 and 507, «Punkte, die Sie bitte manuell prüfen»: keeps the product's fixed phrase "bitte manuell prüfen".
- Entry 298, «Prüfbericht», and entry 633, «BFSG-Check»: words of the reference (the title block of the report, the label of the navigation).
- Entry 344, «Bitte selbst prüfen»: a decided heading. Entry 380, «Externe Dienste»: the wording of the copied list of the reference.
- Entry 529, «… sehen Sie, wie weit sie ist, und öffnen den Bericht, sobald er fertig ist.»: correct; reads as a description of what the page does.
- Entry 641, «iframes» in lower case: the name of an HTML element, no entry in Duden.
- Entries 31 and 70, «Netzverkehr»: unusual next to "Netzwerkverkehr" but clear and used the same way in both places.
- Entries 22 and 23, «Dienste für Analyse oder Werbung», «von anderen Anbietern»: the usual words of privacy texts; the rest of the site says «Statistik» and «fremde Dienste». Not changed on a legal page.
- Entry 603, «Stand: November 2026» of "So prüfen wir": a date is a fact, not a matter of proofreading. The number of services on that page changed on 03.12.2026 (C10c) and eight wordings changed today. A question for Fedor in the report.
- Entry 648 ("So prüfen wir") names only the browser's time of the day as the reason of a Schnellprüfung; the queue also starts it at the cap of full checks of the day and when Cloudflare refuses a browser. A simplification of a fact, not changed.

### 2.5 Outside part 1 (not touched, in `docs/backlog.md`)

- Part 2 writes «USt-IdNr» without the full stop in five texts of `web/lib/report-checks-texts.ts`; part 1 now writes «USt-IdNr.».
- Part 2 says «Cookie-Banner» twice (`web/lib/report-detail-texts.ts`) where it names features of a platform; these are not the "Einwilligungsbanner" of the scan and stay.

## 3. Final texts of the reference: observations, nothing changed

- Entry 588 (BFSG page): «Als Kleinstunternehmen gelten die Pflichten für Dienstleistungen nicht für Sie.» The opening «Als Kleinstunternehmen» has no subject it fits (it is "Sie", not "die Pflichten"). Usual in spoken German, a strict editor would write «Für Sie als Kleinstunternehmen gelten die Pflichten für Dienstleistungen nicht.» Not an error that misleads; for a later design change, if Fedor wants.
- Entry 474 (report): the heading of the Prüfmaße, see section 5.
- The second reader found no error in the final texts of the legal pages (entries 3, 5, 15, 94). No other clear error was found in the 229 final texts.

## 4. The two readers compared (legal pages)

- Before seeing the reader's list the agent had marked 10 places on the legal pages. The reader listed 30 corrections, one general note (no-break spaces) and 5 points that would change a meaning.
- Marked by both: 8 (entry 34 twice, 35 "Kopfzeilen", 63, 65, 107 twice, 110). All applied.
- Marked only by the agent: 2 (entry 20 "für Ihre Rechte", entry 35 the order of "es"). Both applied.
- Marked only by the reader: 22. Applied 13 (entry 31 twice, 34 "darauf", 35 the relative clause, 38 "Link", 50, 55, 58, 66, 81, 108, 109, 114), not applied 9 (section 2.1, numbers 1 to 4, and section 2.2).
- So of the 23 corrections on the legal pages, 13 are there only because of the second reader.
- What the reader saw and the agent did not: unclear references (a pronoun or a relative clause that can point to two nouns: entries 31, 35, 50, 55), one word for two things within a page ("Nachricht", "Adresse", "Prüfbildschirm"), a number written as a digit, the full stop inside a quotation. The agent wrote these texts in earlier sessions and knew what each sentence was meant to say, so it did not stumble where a new reader does.
- What the agent saw and the reader did not: two small points of style. Outside the legal pages nobody read a second time (the session allowed one second reader for the three legal pages).
- Where the two disagree: the reader treats «Befunde» → «Funde», «ausgelastet» → «aufgebraucht», «Unser berechtigtes Interesse» and «Die E-Mails an uns» as terminology or style; the agent holds that each changes what the page states, and did not apply them (section 2.1).

## 5. The question at the start of the package

The line: entry 474, «Soll nach Gesetz und Richtlinie, Ist auf Ihrer Startseite», the heading of the table "Prüfmaße" of every report (final copy of the reference). The question: does it tell a German reader that "Richtlinie" means recommendations and technical guidelines, or does it suggest that every target of the table is a legal duty?

Answer: it suggests a legal duty. Next to "Gesetz", a German reader takes the singular "Richtlinie" for a legal act (an EU directive, as in "DSGVO und ePrivacy-Richtlinie") or for a binding rule of an authority, not for a recommendation. The pair "Gesetz und Richtlinie" then reads as "the law in both its forms", and the row "Sicherheits-Header · 5 von 5" stands under it although no law names these headers (the drafts of the security headers say so on purpose).

Recommendation: «Soll nach Gesetz und Empfehlung, Ist auf Ihrer Startseite». "Empfehlung" says what the rows without a law are (recommendations and good practice), and it has the same number of characters as "Richtlinie", so the line keeps about the same width at 1440 and 390 px (not measured on the page: the line is not changed). A longer alternative: «Soll nach Gesetz oder gängiger Praxis, Ist auf Ihrer Startseite».

Not applied: the line is final copy of the reference, and `design/` is not changed. If Fedor takes the recommendation, the text changes in `web/lib/report-texts.ts` (`REPORT_TEXTS.measuresLead`) and the reference gets the decided wording in the visual check, as for the row "Erklärung zur Barrierefreiheit".

## 6. Second read of the Shopify and Jimdo sources of C10c

Step 1 of the session: one helper on Sonnet, independent of the first read of C10c, read the pages of the ten source entries of 03.12.2026 again and saved their raw text; the agent checked the key quotes in the saved files. Nothing in `docs/rules-sources.md` or in the rules data was changed: a difference is described here, not corrected (session message).

Result: 9 of 10 sources read (HTTP 200 each), 1 not readable. The fact that each of the 9 supports holds. No host has to go back to "unbekannter Dienst" by this read. Two entries quote their page inexactly.

Read, the fact holds:
- `shopify-legal-cookies-shop`: the sentence stands word for word («We use the following cookies across the Shop experience, including when visiting shop.app or shop.com for Shop Pay checkout, login with Shop, or the Shop website.»).
- `shopify-help-myshopify-domain`: the sentence stands word for word.
- `shopify-dev-liquid-file-url`: both example outputs as described (a file under `/cdn/shop/files/` and one under `/cdn/shop/t/4/assets/` of a myshopify.com host); the changelog of 09.05.2023 has the quoted sentence word for word; the old address of the page on CDNs now redirects to `https://shopify.dev/docs/storefronts/themes/best-practices/performance/platform`, where the quoted sentence stands word for word.
- `shopify-legal-privacy-processor-policy`: the privacy policy links the file `/static/Shopify-Processor-Policy.pdf` on `shopify-assets.shopifycdn.com`, and the cookie policy loads images from that host. A detail the entry does not give: the text of the link is "Shopify's Binding Corporate Rules", not "processor policy". Shopify's own pages also load their stylesheets from `/shopifycloud/…` of that host; no text says what the path is for, as the entry says.
- `shopify-app-store-forms`: the app "Shopify Forms", developer "Shopify"; the page names no host.
- `shopify-forms-login-page`: title, name and sentence as quoted; no operator, no privacy link.
- `jimdo-legal-website-addresses`: the article (updated 24.10.2024) lists the four addresses for Jimdo Creator and has the quoted sentences word for word; it names neither `storage.e.jimdo.com` nor `a.jimdo.com`, as the entry says.

Read, the fact holds, the quote is inexact (for Fedor; not corrected):
- `shopify-dev-shop-pay-csp`: the entry ends the quoted sentence after `shop.com`. The page's sentence goes on: «Configure your content security policy to allow cdn.shopifycloud.com, cdn.shopify.com, shop.app, shop.com, pay.shopify.com, *.shopifysvc.com, and *.stripe.com.» It names seven hosts, one of another company, so the list alone does not say whose host shop.app is. That shop.app is Shopify's host rests on the cookie policy (above), which holds. The second quote («needs to allow shop.com wherever it allows shop.app») stands word for word. The page says nothing about requests before a click, as the entry says.
- `shopify-help-pos-network`: the quoted sentence («To use Shopify POS with extensions, your network must allow access to the following domains:») does not stand on the page of the entry's URL. It stands on the second page the entry names (`…/pos-ui-extensions`), with the two hosts `cdn.shopify.com` and `extensions.shopifycdn.com`. The page of the URL introduces its own list of 20 entries with «In your firewall settings, add all ports for all hostnames on the following domains to your allow list:»; that list has `cdn.shopify.com`, `extensions.shopifycdn.com` and `shopifyapps.com`, next to domains of Stripe, hCaptcha, BBPOS, Bugsnag and Google. What the entry concludes (a list of a firewall, used only with the other sources) holds.

Not read:
- `jimdo-press-storage-images`: `www.presse.jimdo.com` and `www.careers.jimdo.com` answered the fetch tool with HTTP 403. Not reached another way (session message). `storage.e.jimdo.com` still rests on the one read of C10c. In `docs/backlog.md`.

## 7. The pages before and after

Tool: the example build of `main`'s texts and of the branch's texts, 23 pages at 1440 and 390 px with reduced motion; every text block with its box and number of lines, and the pixels (`local/c11/`, not committed).

- 46 pairs compared. In 24 no text changed: 0 pixels differ in each (home page, BFSG page, "Für Agenturen", the 404 page, the Impressum, the example scan screen and its almost empty state, the example report and its Schnellprüfung, three states of the lead form).
- In 22 a text changed: 72 text blocks in all, each of them a corrected text. No unchanged text got another size or number of lines.
- Text outside the window or cut after the corrections: 0. Pages that scroll sideways: 0. Requests to other hosts: 0.
- Heights: the Datenschutzerklärung grew by 48 px at 1440 and by 72 px at 390 (two and three lines), the Erklärung zur Barrierefreiheit by 24 and 48 px, "So prüfen wir" by 72 px at 390.
- The corrected blocks at 390 px were looked at one by one in the montages: no number or word breaks badly; "100.000 Zeichen" and "1.500 Links" stay whole.
- No corrected text stands on a page state that `npm run visual` compares with the reference (home page, example scan screen, example report, BFSG page), so the reference needs no new decided text.

To look at the pages: `npm run preview:examples`, then `http://127.0.0.1:3000/datenschutz`, `/barrierefreiheit`, `/methode`, `/beispiel/formular/ungueltig`, `/beispiel/anfrage/angaben-pruefen`, `/bericht/beispiel/land`, `/bericht/beispiel/fast-leer`, `/bericht/beispiel/gekuerzt`.

## 8. Fedor's answers (end of session C11, 03.12.2026)

Fedor read this file and answered in the message that ends session C11. Every text stays a draft (`docs/content-drafts.md`, "Session C11, end"); the decisions are in `docs/decisions.md`.

- Answer 1, two decided texts in place of final texts of the reference (sections 3 and 5): the line of the Prüfmaße «Soll nach Gesetz und Empfehlung, Ist auf Ihrer Startseite» (entry 474) and exit 4 of the BFSG page «Für Sie als Kleinstunternehmen gelten die Pflichten für Dienstleistungen nicht.» (entry 588). `design/` is unchanged; `npm run visual`, `motion` and `a11y` put both into the reference (`web/scripts/image-diff.ts`). The separate question of the package is gone.
- Answer 2, four of the ten points of section 2.1 applied; the other six stay:
  - entry 52: «Dieser Zähler steht nur im Arbeitsspeicher und wird nicht in der Datenbank gespeichert.» Checked in the code: the counter is the `VisitorLimiter` of the API Worker (`worker/src/api/visitor-limits.ts`), one object in the memory of the isolate (`const LIMITER = new VisitorLimiter()` in `worker/src/app.ts`); its key is kept nowhere else, not in D1, a log or an answer. The statement holds;
  - entries 55 and 78: «nach Ablauf ihrer Gültigkeit (fünf Minuten)». Checked in the code: a challenge expires `ttlSeconds` = 300 s after it was created (`ALTCHA_SETTINGS`, `worker/src/queue/altcha.ts`), a solution of an expired challenge is refused, and the identifier of an accepted solution is kept with that time and deleted with the next accepted solution after it. So the five minutes are the validity of the task, counted from its creation (when the browser fetches it), not from the solution;
  - entry 42: «… von Selbstständigen und von Personen, die im Impressum kleiner Unternehmen genannt sind.»;
  - entry 70: «Cloudflare verarbeitet die Daten des Dienstes in unserem Auftrag; E-Mails an uns verarbeitet unser E-Mail-Anbieter.» The e-mail provider is not called a processor on our behalf. Checked: no other place of the three legal pages calls it one («Die Programme und Daten des Dienstes liegen bei Cloudflare, E-Mails an uns bei unserem E-Mail-Anbieter.», «Unsere E-Mails liegen bei unserem E-Mail-Anbieter: …»); «in unserem Auftrag» stands elsewhere only for Cloudflare («Cloudflare verarbeitet die Daten in unserem Auftrag (Art. 28 DSGVO) …»).
- Answer 3: the quotes of `shopify-dev-shop-pay-csp` and `shopify-help-pos-network` in `docs/rules-sources.md` are corrected as section 6 describes; `storage.e.jimdo.com` stays in "Graubereich", a second source in `docs/backlog.md`.
- Also: "Stand: Dezember 2026" on "So prüfen wir" ("Für Agenturen" keeps November); «USt-IdNr.» with the full stop in the five texts of part 2 (`web/lib/report-checks-texts.ts`); decision 3 of C11 in `docs/decisions.md` keeps its rule with the reason corrected.

The pages before and after (`local/tools/pages-blocks-c11e.ts` and `pages-diff-c11.ts`; the example build of 82fbda5, the start of this part, against the branch after the answers; 20 pages at 1440 and 390 px with reduced motion, `local/c11e/`, not committed):

- 40 pairs compared. In 16 no text changed and 0 pixels differ (home page, Impressum, Erklärung zur Barrierefreiheit, "Für Agenturen", the 404 page, the lead form, the example scan screen, a report page without a report).
- In 24 a text changed: 36 text blocks in all, each of them a changed text (the line of the Prüfmaße on nine report pages, «USt-IdNr.» on two of them, exit 4, the date of "So prüfen wir", the five texts of the Datenschutzerklärung). No unchanged text got another size or number of lines.
- Text outside the window or cut: 0. Pages that scroll sideways: 0. Requests to other hosts: 0.
- Heights: the Datenschutzerklärung grew by 48 px at 1440 and by 72 px at 390 (entries 42 and 52 are longer); every other page kept its height.
- The changed blocks at 390 px were looked at in the cut images: no word breaks badly, «USt-IdNr.?» stays on one line.
