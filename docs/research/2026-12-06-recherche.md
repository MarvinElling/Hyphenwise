# Recherche vom 06.12.2026

Rohmaterial zum [Plan](../PLAN.md), auf Englisch gesammelt. Drei Rechercheure haben je einen
Blickwinkel bearbeitet, ein vierter hat die tragenden Aussagen gegengeprüft (Abschnitt 4).

**Vorrang haben die eigenen [Praxistests](../evidence/2026-12-06-google-docs-tests.md).** Sie
ersetzen diese Aussagen der Recherche:

- A3 und A13 (weiche Trennstriche in Docs ungeprüft): geprüft. Docs bricht in normalen Dokumenten an
  U+00AD um, zeichnet aber keinen Strich.
- A10 (Word-Hin-und-Rückweg ungeprüft): geprüft. Der Schalter für automatische Silbentrennung wird
  beim Import nicht beachtet und beim Export nicht geschrieben; U+00AD bleibt im Export erhalten.
- Offene Frage „Trennstellen nur beim Export“: Das PDF lässt sich im Add-on über
  `Document.getAs('application/pdf')` holen (Apps-Script-Referenz, gelesen am 06.12.2026).

Jede Aussage trägt eine Kennung (A = Docs, B = Kern und Muster, C = Plattform), eine Einschätzung
der Sicherheit und ihre Quellen.

## 1. Google Docs: native feature, soft hyphens, existing add-ons

### Summary

Google Docs still has no automatic hyphenation as of 6 Dec 2026, and no Marketplace add-on or GitHub project hyphenates text inside a Doc. The planned soft-hyphen approach has one unproven assumption that must be tested first.

- **Native feature:** absent. A public feature request (filed 28 Jan 2026) is still "New"; volunteer experts confirmed the absence on 26 Dec 2025; the Workspace Updates blog (Mar 2025 to 20 Nov 2026) and its search show no hyphenation post. Neither the Docs API nor Apps Script has a hyphenation field or exposes where lines break.
- **Soft hyphens (the main risk):** three community threads (2020, 2023, 2024) say Docs does not break words at U+00AD. None is a Google statement, and the only hands-on report predates the 2021 canvas renderer. Our own test proves the character survives, not that it renders. If it does not render, an add-on that inserts soft hyphens achieves nothing in the editor.
- **Ctrl+- claim:** contradicted. Google's shortcut list assigns Ctrl+- to "Zoom out". The conditional-hyphen claim comes from giga.de (Feb 2025), untested; I did not find it in the heise text I could fetch.
- **Existing tools:** 16 Marketplace queries found only "Paperback Ready", which hyphenates in a separate print PDF and leaves the Doc untouched. GitHub searches found nothing. The Chrome Web Store could not be searched directly.
- **Add-on limits:** Editor add-ons run on desktop only, must be Apps Script, get 6 minutes per run, and are unavailable for .docx files in Office editing mode.
- **Not verified:** DOCX round trip, find/replace, word count, spell check, mobile and export behaviour of soft hyphens. All are listed as tests.
- **Benchmark:** LibreOffice and ONLYOFFICE both use the hunspell "hyphen" library with TeX-derived patterns; Word and Pages do not document their engines.

### Findings

**A1** (high confidence, decisive) · Native feature

Google Docs has no automatic hyphenation as of 6 Dec 2026 (web, Android, iOS; no setting exists anywhere).

Evidence: Google Issue Tracker 479458081 (component Docs API, Feature Request, P2) was filed 28 Jan 2026 stating words are not hyphenated at line end; status still 'New', +18 votes, no Google status update when viewed 6 Dec 2026 (its 2 Dec 2026 modification is only a third-party promotional comment). Docs Editors Community thread 397602226 (26 Dec 2025, German question): a volunteer Diamond Product Expert answers that Docs does not support automatic hyphenation and moves the whole word to the next line; thread 391193211 (30 Nov 2025) says the same. Workspace Updates blog 'Google Docs' label pages cover 14 Mar 2025 to 20 Nov 2026 with no hyphenation post; the blog's own search for 'hyphenation' returns zero results and 'hyphen' returns only 2014 and 2016 posts on other topics (this is the only coverage for 2024). Docs Editors Help search for 'hyphenation' returns no hyphenation article. Tech press agrees: giga.de 03.02.2025 and heise 12.02.2024. Most recent positive confirmation of absence by a person: 26 Dec 2025 (about 11 months old); the open tracker issue is the freshest indirect signal.

Source dates: 2026-01-28 (tracker issue, still open 2026-12-06); 2025-12-26 (community); blog through 2026-11-20

Sources:

- <https://issuetracker.google.com/issues/479458081>
- <https://support.google.com/docs/thread/397602226/google-docs-silbentrennung?hl=en>
- <https://support.google.com/docs/thread/391193211/how-to-enable-hypenation?hl=en>
- <https://workspaceupdates.googleblog.com/search/label/Google%20Docs>
- <https://workspaceupdates.googleblog.com/search?q=hyphenation>
- <https://support.google.com/docs/search?q=hyphenation&hl=en>
- <https://www.giga.de/artikel/google-docs-silbentrennung-so-einfach-gehts--v5x75j6c5w>

**A2** (high confidence, decisive) · API surface

Neither the Docs API nor Apps Script has any hyphenation property, and neither exposes line layout, so an add-on cannot know where lines break and cannot switch on a hidden setting. Per-run language is not exposed either.

Evidence: Docs API documents resource: ParagraphStyle has 22 fields (alignment, lineSpacing, keepLinesTogether, keepWithNext, avoidWidowAndOrphan, pageBreakBefore, etc.), none for hyphenation; DocumentStyle and SectionStyle likewise; TextStyle has 11 fields (bold, italic, fontSize, weightedFontFamily, link, etc.) with no language field. No structural element for a soft hyphen exists (ParagraphElement types: textRun, autoText, pageBreak, columnBreak, footnoteReference, horizontalRule, equation, inlineObjectElement, person, richLink, dateElement, dropdown). Apps Script DocumentApp.Attribute enum has 38 values, none for hyphenation. The Apps Script Document class has no method for line positions or page numbers. It does have getLanguage()/setLanguage(), which return only the document-level File > Language code. Consequence: a hyphenator must mark every legal break point in every word (it cannot target only line ends) and must detect the language of mixed-language passages itself.

Source dates: fetched 2026-12-06 (pages carry no visible date)

Sources:

- <https://developers.google.com/workspace/docs/api/reference/rest/v1/documents>
- <https://developers.google.com/apps-script/reference/document/attribute>
- <https://developers.google.com/apps-script/reference/document/document>
- <https://developers.google.com/apps-script/reference/document/text>

**A3** (medium confidence, decisive) · Soft hyphen rendering

Available evidence says Google Docs does NOT break words at a soft hyphen (U+00AD). This is unconfirmed by Google and untested on the current renderer, so the core assumption of a soft-hyphen add-on is unproven.

Evidence: Thread 25614401 (14 Jan 2020): a user reports that a word with a soft hyphen does not break; 140 'same question' votes, no reply. This is the only hands-on report and predates canvas rendering (announced 11 May 2021). Thread 217119289 (22 May 2023): a volunteer Diamond Product Expert states Docs does not support soft hyphens and that no add-on does this either (21 votes); the question itself was about breaking at ordinary hyphens. Thread 284759545 (11 Jul 2024): asked for a hyphen that disappears when the word is no longer at line end, the same volunteer says that capability is not supported and points to Apps Script. Thread 58579620 (12-13 Jul 2020): Docs ignores U+200B for wrapping and does not wrap at em dashes, also in PDF export. No Google help page, blog post or API document mentions soft hyphens in either direction. The Jan 2023 non-printing-characters feature lists paragraph, line, section, page and column breaks, tabs and spaces only. Our own test shows U+00AD survives import and is returned by the API; it does not show that Docs renders a break with a visible hyphen.

Source dates: 2020-01-14, 2020-07-13, 2023-05-22, 2024-07-11 (community, volunteers and users, not Google staff)

Sources:

- <https://support.google.com/docs/thread/25614401/soft-hyphen-not-working?hl=en>
- <https://support.google.com/docs/thread/217119289/can-docs-use-soft-hyphens?hl=en>
- <https://support.google.com/docs/thread/284759545/hyphenation-at-end-of-line?hl=en>
- <https://support.google.com/docs/thread/58579620/configure-to-wrap-on-zero-width-spaces-em-dashes-and-hyphens?hl=en>
- <https://workspaceupdates.googleblog.com/2023/01/%20non-printing-characters-google-docs.html>
- <https://workspaceupdates.googleblog.com/2021/05/Google-Docs-Canvas-Based-Rendering-Update.html>

**A4** (high confidence, decisive) · Soft hyphen insertion

The established claim that Ctrl+- inserts a conditional hyphen in Google Docs is contradicted by Google's own shortcut list: Ctrl+- is 'Zoom out'. Docs has no documented shortcut for a soft hyphen; the only documented route is the special-characters picker by Unicode value.

Evidence: Google's 'Keyboard shortcuts for Google Docs' page (Computer tab, 552 table rows read in the browser): 'Zoom out Ctrl + -' and '⌘ + -'; no row mentions hyphen, soft, non-breaking or dash. The conditional-hyphen claim is in giga.de (03.02.2025): it says Strg + - inserts a conditional hyphen visible only at line end, with no indication it was tested. In the heise tip (12.02.2024) the claim was not found in the fetched text; its step gallery did not load ('0 Bilder'), so I cannot rule it out there. Heise's stated workaround is to download as .docx/.odt and hyphenate in Word or LibreOffice/OpenOffice. Google's 'Insert emojis & special characters' help: Insert > Symbols > Special characters, find by category, by entering the Unicode value, or by drawing (computer steps). Whether entering 00AD there yields a working soft hyphen is not documented. Other shortcut claims on low-quality sites (Ctrl+Shift+-) are unverified.

Source dates: Google help fetched 2026-12-06; giga 2025-02-03; heise 2024-02-12

Sources:

- <https://support.google.com/docs/answer/179738?hl=en&co=GENIE.Platform%3DDesktop>
- <https://www.giga.de/artikel/google-docs-silbentrennung-so-einfach-gehts--v5x75j6c5w>
- <https://www.heise.de/tipps-tricks/Google-Docs-Silbentrennung-aktivieren-geht-das-9624404.html>
- <https://support.google.com/docs/answer/3371015?hl=en>

**A5** (medium confidence, decisive) · Existing add-ons (Marketplace)

No Google Workspace Marketplace add-on hyphenates text inside a Google Doc. None is usable for German and English today.

Evidence: 16 Marketplace searches run on 6 Dec 2026: hyphenation (7 results, none relevant in the Doc), hyphenate (0), hyphenator (0), Silbentrennung (0), Worttrennung (0), Trennstrich (0), césure (0), syllable (0), soft hyphen (1, a line-break remover), hyphen (7, unrelated), justify (7, unrelated), typography (24, none), typesetting (5 visible), line break (44+ visible, list truncated), book formatting (18), KDP (18). The only listing that mentions hyphenation is 'Paperback Ready' (developer Dropzball, listing updated 21 Nov 2026, no reviews, an unlabelled '11' that is probably users): it builds a separate KDP paperback PDF with 'justified text with hyphenation' and explicitly does not change the Doc; languages and engine are not stated; free tier plus $29 one-time. 'Pressetter' (updated 25 Nov 2026, about 31 users, no reviews) sends the manuscript to its server and returns PDF/EPUB; its listing does not mention hyphenation; $29 or $99 one-time. Several cleaners (Unbreak, TextFill, Remove Line Breaks) do the opposite: they rejoin hyphenated words from PDF pastes. Caveat: WebFetch reads the server-rendered result list, which may be truncated for large result sets.

Source dates: 2026-12-06 (searches); listings updated 2026-11-21 and 2026-11-25

Sources:

- <https://workspace.google.com/marketplace/search/hyphenation>
- <https://workspace.google.com/marketplace/search/Silbentrennung>
- <https://workspace.google.com/marketplace/search/soft%20hyphen>
- <https://workspace.google.com/marketplace/search/typesetting>
- <https://workspace.google.com/marketplace/app/paperback_ready/616328692873>
- <https://paperbackready.dropzball.com>
- <https://workspace.google.com/marketplace/app/pressetter_book_formatter_printready_pdf/793659515028>

**A6** (medium confidence) · Existing scripts (GitHub and forums)

No open-source Apps Script or Google Docs hyphenation project was found on GitHub, and forum posts that claim DIY scripts publish no code.

Evidence: GitHub repository search API, 6 Dec 2026: 'google docs hyphenat' (19 hits, none for Docs), 'hyphenation apps script google docs' (1 unrelated), 'gdocs hyphen' (0), 'silbentrennung google docs' (0), 'silbentrennung' in name/description (7, none for Docs), '"google docs" hyphenation' in name/description (0), '"soft hyphen" google docs' (0), 'docs hyphenator addon' (0), 'hyphen topic:google-apps-script' (0), '"soft hyphens" "google docs"' in readme (58; 31 read, only text cleaners). Coverage limits: for the 233-hit and 253-hit readme queries only the first 18 results were read; code search returned 401; a language qualifier did not filter. The closest project is an MIT-licensed Docs add-on that cleans pasted text (pushed 1 Sep 2026, 2 stars): it removes soft hyphens by default as 'hidden characters', uses scopes documents.currentonly and script.container.ui, and notes that add-ons run on desktop only. Three Latenode forum threads (10 Mar to 20 Jun 2025) ask for English/German hyphenation in Docs; replies describe regex or library-based soft-hyphen scripts but give no code, no library names beyond 'Hyphen.js', and no report that the result renders in Docs.

Source dates: 2026-12-06 (GitHub); 2025-03 to 2025-06 (forum)

Sources:

- <https://api.github.com/search/repositories?q=google+docs+hyphenat+in:name,description,readme&per_page=30>
- <https://api.github.com/search/repositories?q=%22soft+hyphens%22+%22google+docs%22+in:name,description,readme&per_page=30>
- <https://api.github.com/search/repositories?q=silbentrennung+in:name,description&per_page=50>
- <https://raw.githubusercontent.com/KapapiDev/cleanpaste/HEAD/README.md>
- <https://community.latenode.com/t/hyphenation-feature-script-for-google-docs/6611>
- <https://community.latenode.com/t/implementing-automatic-hyphenation-in-google-docs/9236>
- <https://community.latenode.com/t/creating-an-add-on-for-word-hyphenation-in-google-documents/22273>

**A7** (medium confidence) · Chrome extensions

A browser extension cannot hyphenate Google Docs by injecting CSS or soft hyphens into the page, because Docs has rendered on a canvas since 2021; no Docs hyphenation extension was identified, but the Chrome Web Store could not be searched directly.

Evidence: Workspace Updates post of 11 May 2021 (updated 26 May 2021): Docs moves from HTML-based to canvas-based rendering; extensions that rely on the document's HTML structure may stop working; Google recommends building on the Workspace add-ons framework. Chrome Web Store search pages redirect to a consent page for WebFetch and cannot load in the Browser pane, so the store was not searched directly. A web search restricted to chromewebstore.google.com (results not opened) surfaced reading aids and PDF cleaners, none for hyphenating Docs.

Source dates: 2021-05-11 (updated 2021-05-26)

Sources:

- <https://workspaceupdates.googleblog.com/2021/05/Google-Docs-Canvas-Based-Rendering-Update.html>

**A8** (high confidence, decisive) · Add-on platform limits

A Docs hyphenation add-on would be desktop-only, Apps Script-only, limited to 6 minutes per run, and unavailable for .docx files opened in Office editing mode.

Evidence: Add-on types page: Editor add-ons 'only function in desktop clients, not Android or iOS' and must be implemented in Apps Script; UI is menus, dialogs and sidebars in HTML/CSS. Apps Script quotas: script runtime 6 min per execution (consumer and Workspace); 30 s applies to custom functions and to Google Workspace (card) add-on executions, not to an Editor add-on menu run; triggers total 90 min/day (consumer) or 6 h/day (Workspace); Properties 9 KB per value and 500 KB per store, so pattern data must ship in code, not in properties; URL Fetch 20,000/day (consumer) or 100,000/day (Workspace). Docs API limits: 300 read and 60 write requests per minute per user; 3,000 read and 600 write per minute per project. Drive help on Office editing: Apps Script and Google Workspace add-ons are not available when editing Office files without conversion. Text.replaceText uses RE2; findText does not fully support capture groups.

Source dates: fetched 2026-12-06 (pages carry no visible date)

Sources:

- <https://developers.google.com/workspace/add-ons/concepts/types>
- <https://developers.google.com/apps-script/guides/services/quotas>
- <https://developers.google.com/workspace/docs/api/limits>
- <https://support.google.com/drive/answer/9276408?hl=en>
- <https://developers.google.com/apps-script/reference/document/text>
- <https://developers.google.com/workspace/add-ons/editors/docs>

**A9** (medium confidence) · Docs API suggestions

Since 30 Sep 2026 the Docs API can submit text changes as suggestions, so a tool could propose insertions for review instead of editing directly.

Evidence: Workspace Updates post of 30 Sep 2026: programmatic comment and suggestion support in the Docs, Sheets and Slides APIs; tools can propose document revisions for user review; available to all Workspace customers and personal accounts; gradual rollout up to 15 days from 30 Sep 2026; no admin or end-user control. The post names no methods; it links to the 'Work with comments and suggestions' developer guide, which I did not open. The documents resource already carries suggestedInsertionIds and suggestedDeletionIds on text runs.

Source dates: 2026-09-30

Sources:

- <http://workspaceupdates.googleblog.com/2026/09/programmatic-comment-and-suggestion.html>
- <https://developers.google.com/workspace/docs/api/reference/rest/v1/documents>

**A10** (low confidence) · DOCX round trip

Whether Docs honours Word's automatic hyphenation setting on import or writes it on export is undocumented; nothing found suggests it does either.

Evidence: Google's 'Work with Office files' help lists only macros and embedded charts/videos as unsupported for Word files; the Office-editing help says some Office features are not displayed or editable but are preserved in the file, and others may be lost, with an in-document notice. Neither page mentions hyphenation, optional hyphens or soft hyphens. Thread 173739343 (3 Aug 2022): a user sees stray dashes that cannot be selected or deleted in a .docx edited directly in Docs; a volunteer attributes this to an unsupported Word feature. Whether these were Word optional hyphens is not established. Press workaround (heise 2024, giga 2025): download as .docx or .odt and enable hyphenation in Word or LibreOffice. Related: Microsoft documents a Word for the web issue where U+00AD and U+2011 were dropped when opening a .docx, status FIXED and rolling out (updated 8 Apr 2026).

Source dates: Google help fetched 2026-12-06; thread 2022-08-03; Microsoft known issue updated 2026-04-08

Sources:

- <https://support.google.com/docs/answer/6055139?hl=en>
- <https://support.google.com/drive/answer/9276408?hl=en>
- <https://support.google.com/docs/thread/173739343/stray-dashes?hl=en>
- <https://support.microsoft.com/en-gb/support/known-issues/hyphens-missing-from-hyphenated-words-in-word-for-the-web>

**A11** (high confidence) · Demand

Hyphenation is a long-standing, repeatedly requested gap in Docs, with German users prominent among the requesters.

Evidence: Community thread 49047721 (25 May 2020, 'Feature request: optional automatic hyphenation'): 430 'same question' votes. Thread 188845517 (16 Nov 2022): 298 votes. Thread 246794272 (4 Dec 2023): a paying business customer says they will cancel over the missing feature. Tracker issue 161456840 (17 Jul 2020, a German company wanting to move from Word to Docs) was closed the same day as Won't Fix (Infeasible) because it concerns the Docs UI, not the Docs API. The 2026 tracker issue 479458081 has +18. Volunteers consistently redirect requests to Help > Help Docs improve; no Google employee has commented on plans in any source found.

Source dates: 2020-05-25 to 2026-01-28

Sources:

- <https://support.google.com/docs/thread/49047721/feature-request-optional-automatic-hyphenation?hl=en>
- <https://support.google.com/docs/thread/188845517/auto-and-manual-hyphenation?hl=en>
- <https://support.google.com/docs/thread/246794272/hyphenation-give-up-on-google?hl=en>
- <https://issuetracker.google.com/issues/161456840>
- <https://issuetracker.google.com/issues/479458081>

**A12** (medium confidence) · Benchmark engines

LibreOffice Writer and ONLYOFFICE both hyphenate with the open-source hunspell 'hyphen' library and TeX-derived pattern dictionaries; Microsoft and Apple do not document their engines on the pages checked.

Evidence: hunspell/hyphen repository: hyphenation library based on libhnj/TeX hyphenation, 'Used by LibreOffice, Scribus and OpenOffice.org'; TeX patterns converted to hyph_xx.dic files; supports non-standard and compound hyphenation and LEFTHYPHENMIN/RIGHTHYPHENMIN; LGPL/MPL dual licence per README (COPYING has an LGPL/GPL/MPL tri-licence). ONLYOFFICE build script scripts/core_common/modules/hyphen.py clones https://github.com/hunspell/hyphen into core/Common/3dParty/hyphen; that folder's .gitignore lists *.dic, hyphen.js, hyphen.wasm and hyphen.data, which is consistent with a WebAssembly build (inferred, not stated). ONLYOFFICE added automatic hyphenation in Docs 7.5 (blog 18 Oct 2023): Layout > Hyphenation > Automatic, options for CAPS, hyphenation zone and consecutive-hyphen limit. LibreOffice help: Paragraph > Text Flow > Hyphenation > Automatically, needs the language's hyphenation rules, usually bundled with dictionaries; Ctrl+Hyphen inserts a manual hyphen. Word: Layout > Hyphenation > Automatic (Windows), Tools > Hyphenation (Mac); the 'applies to' list covers Word 2016 to 2024 and Microsoft 365 on Windows and Mac, not Word for the web; engine not named. Pages: Document > 'Hyphenate document', per-paragraph opt-out; engine and languages not named.

Source dates: ONLYOFFICE blog 2023-10-18; other pages fetched 2026-12-06

Sources:

- <https://github.com/hunspell/hyphen>
- <https://raw.githubusercontent.com/ONLYOFFICE/build_tools/master/scripts/core_common/modules/hyphen.py>
- <https://raw.githubusercontent.com/ONLYOFFICE/core/master/Common/3dParty/hyphen/.gitignore>
- <https://www.onlyoffice.com/blog/2023/10/onlyoffice-docs-7-5-released>
- <https://helpcenter.onlyoffice.com/docs/userguides/document_editor/Hyphenation.aspx>
- <https://help.libreoffice.org/latest/en-US/text/swriter/guide/using_hyphen.html>
- <https://support.microsoft.com/en-us/office/control-hyphenation-7d4d2a38-b0e2-4f04-873a-0a8d48ac3923>
- <https://support.apple.com/guide/pages/tanad45f9cce/mac>

**A13** (low confidence) · Soft hyphen side effects

How soft hyphens behave in Docs find and replace, spell check, word count, copy/paste, comments and suggestions, screen readers, the mobile apps and each export format is not documented anywhere I could find; all of it is unverified.

Evidence: No Google help page, blog post or API reference addresses these. Indirect signals only: a third-party Docs cleaner add-on treats soft hyphens as hidden characters and removes them by default, so other tools may strip a hyphenator's output; Microsoft's known issue shows a major editor dropped U+00AD on .docx open until a fix rolling out in 2026, so downstream apps are a real risk; a 2020 community thread says Docs ignored U+200B for wrapping in the editor and in PDF export. None of these is a test of Docs with U+00AD in 2026.

Source dates: 2020-07-13; 2026-04-08; 2026-09-01

Sources:

- <https://raw.githubusercontent.com/KapapiDev/cleanpaste/HEAD/README.md>
- <https://support.microsoft.com/en-gb/support/known-issues/hyphens-missing-from-hyphenated-words-in-word-for-the-web>
- <https://support.google.com/docs/thread/58579620/configure-to-wrap-on-zero-width-spaces-em-dashes-and-hyphens?hl=en>

### Tables

#### Add-on and script inventory (searched 6 Dec 2026)

| Name | URL | Developer | Last update | Installs / rating | Languages | Approach | Price | Permissions | Limitations / verdict |
|---|---|---|---|---|---|---|---|---|---|
| Paperback Ready | https://workspace.google.com/marketplace/app/paperback_ready/616328692873 | Dropzball | Listing updated 21 Nov 2026 | Unlabelled "11" (probably users); no reviews | Not stated | Builds a separate KDP paperback PDF with "justified text with hyphenation"; the Doc is not changed; engine and pattern data not disclosed; no soft hyphens in the Doc | Free check and first PDF; Pro $29 one-time | Manage docs it is installed in; per-file Drive access; third-party web content in sidebars; connect to an external service; email address; profile info | Not an in-document hyphenator; book PDFs only; language coverage unknown. Not a solution |
| Pressetter: Book Formatter & Print-Ready PDF | https://workspace.google.com/marketplace/app/pressetter_book_formatter_printready_pdf/793659515028 | Pressetter | Listing updated 25 Nov 2026 | About 31 (unlabelled); no reviews | Not stated | Sends the manuscript to its server, returns print PDF and EPUB to Drive; listing does not mention hyphenation | Free check and watermarked preview; $29 single book, $99 unlimited | Same six as above | Not an in-document hyphenator; hyphenation not claimed. Not a solution |
| Unbreak – Rejoin Paragraphs & Join Lines | https://workspace.google.com/marketplace/app/unbreak_%E2%80%94_rejoin_paragraphs_join_lines/881117561424 | Going Stellar SRL | Listing updated 1 Dec 2026 | About 12 (unlabelled); no reviews | Not stated | Opposite direction: rejoins words a PDF split with a hyphen | Not checked | Not checked | Removes hyphenation; not a hyphenator |
| TextFill: Find & Replace, Remove Line Breaks | https://workspace.google.com/marketplace/app/textfill_pasted_text_cleaner_remove_line/58267004576 | Individual developer | Listing updated 6 Dec 2026 | About 13 (unlabelled); no reviews | Not stated | Opposite direction: rejoins hyphenated words, normalises invisible spaces | Not checked | Not checked | Not a hyphenator |
| Remove Line Breaks for Google Docs | https://workspace.google.com/marketplace/app/remove_line_breaks_for_google_docs/427379306968 (seen in search results only) | utilbits | Not checked | Shown as "5.0413" (probably 5.0 rating, 413 users) | Not stated | Only hit for the query "soft hyphen"; removes line breaks from pasted text | Not checked | Not checked | Not a hyphenator |
| cleanpaste (open source) | https://github.com/KapapiDev/cleanpaste | GitHub project, MIT | Pushed 1 Sep 2026 | 2 stars | n/a | Docs add-on that cleans pasted text; removes soft hyphens by default as hidden characters | Free | documents.currentonly, script.container.ui | Works against a hyphenator; shows soft hyphens are treated as junk by cleaners |
| DIY scripts in forum posts | https://community.latenode.com/t/hyphenation-feature-script-for-google-docs/6611 | Anonymous forum users | Mar to Jun 2025 | n/a | English, German claimed | Regex or library-based soft-hyphen insertion described; no code, no links, no proof it renders | n/a | n/a | Unverifiable; pointer only |
| Chrome Web Store extensions | Not searchable with the tools available | n/a | n/a | n/a | n/a | None identified; page injection cannot change Docs layout since canvas rendering (2021) | n/a | n/a | Needs a manual store search |

**Verdict:** no existing add-on, script or extension gives usable German and English hyphenation inside Google Docs today.

Marketplace queries run: hyphenation, hyphenate, hyphenator, Silbentrennung, Worttrennung, Trennstrich, césure, syllable, soft hyphen, hyphen, justify, typography, typesetting, line break, book formatting, KDP.

#### Benchmark: automatic hyphenation in other editors

| Product | How it is switched on | Options documented | Engine / data source | Source |
|---|---|---|---|---|
| Word desktop (Windows, Mac) | Windows: Layout > Hyphenation > Automatic. Mac: Tools > Hyphenation > "Automatically hyphenate document" | Hyphenation zone (Mac), limit consecutive hyphens, manual mode, non-breaking hyphen (Ctrl+Shift+Hyphen), "Don't hyphenate" per paragraph | Not documented on the page | https://support.microsoft.com/en-us/office/control-hyphenation-7d4d2a38-b0e2-4f04-873a-0a8d48ac3923 |
| Word for the web | Not covered by Microsoft's hyphenation article (its "applies to" list has desktop versions only); availability unverified | n/a | Undocumented. Known issue: U+00AD and U+2011 were dropped on opening a .docx; marked FIXED, rolling out (updated 8 Apr 2026) | https://support.microsoft.com/en-gb/support/known-issues/hyphens-missing-from-hyphenated-words-in-word-for-the-web |
| LibreOffice Writer | Paragraph or paragraph style > Text Flow > Hyphenation > Automatically | Manual hyphen with Ctrl+Hyphen; Tools > Language > Hyphenation for interactive mode | hunspell "hyphen" library (libhnj, TeX patterns converted to hyph_xx.dic); rules ship with per-language dictionary extensions; LGPL/MPL | https://help.libreoffice.org/latest/en-US/text/swriter/guide/using_hyphen.html and https://github.com/hunspell/hyphen |
| Apple Pages | Document button > "Hyphenate document"; per paragraph via Format > More > "Hyphenate paragraph" | On/off only | Not documented; languages not listed | https://support.apple.com/guide/pages/tanad45f9cce/mac |
| ONLYOFFICE Docs (since 7.5, 18 Oct 2023) | Layout > Hyphenation > Automatic | Hyphenate words in CAPS, hyphenation zone, limit consecutive hyphens | hunspell "hyphen" library, cloned by the build script; build artefacts suggest a WebAssembly build with .dic files (inferred) | https://www.onlyoffice.com/blog/2023/10/onlyoffice-docs-7-5-released and https://raw.githubusercontent.com/ONLYOFFICE/build_tools/master/scripts/core_common/modules/hyphen.py |
| Google Docs | Not available | n/a | n/a | https://issuetracker.google.com/issues/479458081 |

### Open questions

- TEST FIRST, before any architecture decision: does the current Docs editor break a word at U+00AD and draw a hyphen there? Put U+00AD inside a long word (for example a German compound) in a narrow table cell or two-column layout, justified, and check: break with visible hyphen at line end, nothing visible mid-line. Repeat in pages and pageless mode, in the Android and iOS apps, and in the PDF export. Community reports from 2020, 2023 and 2024 say it does not work; none is from Google or tests the current renderer.
- If Docs does not honour U+00AD, which fallback is acceptable: hyphenating only at export (own PDF renderer, or a DOCX export with Word's auto-hyphenation flag switched on), or hard hyphens plus line breaks (fragile on every edit)? This was not researched.
- Unverified, needs hands-on tests with U+00AD in a Doc: find and replace (does a search for the plain word still match?), spell check (is the word flagged?), word count, copy/paste into Word, Gmail and plain-text editors, comments and suggestion mode, screen readers, and exports to PDF, DOCX, ODT, HTML and plain text.
- Unverified: can a user enter 00AD in Insert > Symbols > Special characters and get a soft hyphen, and does Apps Script insertText with U+00AD persist the character the same way the HTML import did?
- Unverified DOCX round trip: does Docs keep or drop Word's document-level auto-hyphenation setting on import and on export, and how does it map Word's optional hyphen element in each direction? Test with a .docx that has automatic hyphenation on and a few optional hyphens.
- Chrome Web Store was not searched directly (consent redirect in WebFetch, blocked in the Browser pane). A manual search for hyphenation, Silbentrennung and soft hyphen in a normal browser is still needed to close the inventory.
- Marketplace result lists read through WebFetch may be truncated for broad queries; a manual check of the queries listed in the tables would make the 'none exists' verdict final.
- Can Apps Script mark every break point in a long document (100+ pages) within the 6-minute run limit, or does it need chunking or the Docs API batchUpdate path (60 write requests per minute per user)? Not measured.
- Does the heise tip's step gallery mention Ctrl+-? The gallery did not load; the claim was found only in giga.de (03.02.2025).
- Undocumented on the pages checked: whether Word for the web offers automatic hyphenation, and which engines and pattern data Word desktop and Apple Pages use.
- The 'Work with comments and suggestions' developer guide for the Docs API (linked from the 30 Sep 2026 post) was not opened; method names and limits for creating suggestions are unverified.

## 2. Engines and pattern data

### Summary

Pattern-based hyphenation (Liang, 1983) is still the state of the art in 2026; current research improves pattern generation rather than replacing it. I found no neural hyphenator with a published model size that ships in a browser or office suite; older CRF results beat TeX on recall but need a 0.99 threshold to match its false-positive rate.

The data exists and is mostly permissive. tex-hyphen (CTAN 2026-02-21) has 88 pattern files. German comes from the Trennmuster project: MIT, version 2024-02-28, built from a word list of about 505,000 entries that is still maintained (last commit 2026-11-04). Of the 29 requested languages, cs is GPL-only (an MIT replacement exists), sv/ru/ca/tr are LPPL-only, hu is MPL/GPL/LGPL, ro states no licence and fi has distribution-only wording.

My own 40-line Liang implementation over the stock German file reproduced the documented conservative results (Wachstu-be, Ur-instinkt, Staubecken unbroken, Druckerzeug-nis). The same run showed that stock Dutch and Catalan patterns emit breaks that a plain soft hyphen renders wrongly (re-ëel, paral·-lel), so per-language filters are needed.

No existing library fits cleanly. Hyphenopoly needs WebAssembly, TextDecoder and ES modules and ships its own 2023 German set; the `hyphen` npm package is synchronous pure JS but has 746 KB German files and fixed 2/2 margins; hypher (JS) and Hyphenator.js are dead; LibreOffice/pyphen German rests on 2001-era patterns; Chromium's data is a 2023 snapshot. Verdict: write a small Liang core over our own compiled, version-pinned pattern files. Gzip sizes are about 120 KB for German and 17 KB for US English.

Not verified: Apps Script behaviour in practice (docs only), Norwegian and Greek spelling changes, and whether the November 2026 tex-hyphen branch reached CTAN.

### Findings

**B1** (medium confidence) · Algorithms, state of the art 2026

Liang's pattern algorithm remains the standard; 2025-2026 research improves pattern generation (patgen parameter search, benchmarks) rather than replacing it. I found no neural hyphenator with a published model size that is shipped in a browser or office suite.

Evidence: Liang's thesis: about 4,500 patterns in a 25 KB packed trie find 89% of hyphens in a pocket dictionary with essentially no error. Hyph-bench (RASLAN 2025) calls pattern-based hyphenation the de facto standard in TeX and browsers and provides 18 word-list datasets. arXiv 2609.07638 (submitted 2026-09-07) treats patgen parameters as Bayesian optimisation over 17 datasets / 14 languages: precision-weighted F(1/7) improved on 16 of 17, tries smaller on all 17, median trie-size ratio 0.407. Dutch deep-learning syllabification (arXiv 2605.28834, 2026-04-10) reports 99.65% word accuracy, +0.14 points over the prior best; no model size given. A 99.34% transformer figure for Czech appeared only in a search snippet and is unverified.

Source dates: 1983; 2025; 2026-09-07; 2026-04-10

Sources:

- <https://tug.org/docs/liang/liang-thesis.pdf>
- <https://nlp.fi.muni.cz/raslan/2025/paper16.pdf>
- <https://arxiv.org/abs/2609.07638>
- <https://arxiv.org/abs/2605.28834>

**B2** (medium confidence) · Compound-aware methods

Compound-aware approaches exist in three forms: morphological decomposition (SiSiSi, TU Wien), two-level patterns (libhyphen), and weighted break points derived from the German word list (LuaLaTeX package autotype). None is available as a ready JavaScript library.

Evidence: SiSiSi paper (Kodydek, c. 2000): recursive decomposition into about 6,000 'atoms', all possible decompositions are computed so critical cases are detected; the 'only breaks common to all decompositions' principle was seen only in a search summary. libhyphen README.compound: two pattern sets separated by NEXTLEVEL (first for compound boundaries, applied recursively; second inside word parts), plus COMPOUNDLEFTHYPHENMIN / COMPOUNDRIGHTHYPHENMIN and NOHYPHEN for hyphen, apostrophe, en dash. CTAN autotype 0.6 (2026-04-27, LPPL 1.3 / MIT / other-free): German only, prefers breaks at word boundaries (weighted hyphenation) and supports irregular 1901 breaks. The word list marks = (compound joint), < (prefix), > (suffix), - (within morpheme), with doubled marks for weighting.

Source dates: c. 2000; 2026-04-27

Sources:

- <https://www.ac.tuwien.ac.at/files/pub/kodydek-00a.pdf>
- <https://raw.githubusercontent.com/hunspell/hyphen/master/README.compound>
- <https://ctan.org/json/2.0/pkg/autotype>
- <https://repo.or.cz/wortliste.git/blob_plain/HEAD:/dokumente/README.wortliste>

**B3** (high confidence) · Pattern data: tex-hyphen / hyph-utf8 inventory and updates

tex-hyphen master holds 88 pattern files (not 88 languages); the latest verified CTAN release is 2026-02-21. Pattern-data changes are infrequent: most releases are packaging.

Evidence: GitHub directory listing: 88 hyph-*.tex files, 3,524,977 bytes raw. Four (ar, fa, he, vi, about 600 bytes each) are 'no hyphenation' placeholders; nb and nn only load hyph-no plus a few exceptions. Hyph-bench (2025) states hyph-utf8 supports 90 languages; hyphenation.org's table (page dated 2023-07-03) is older. CTAN JSON: version date 2026-02-21, licence field MIT (per-file licences differ). Changelog: no release between 2021-03-21 and 2024-12-31; 12 releases in 2025, of which data changes were rm (2024-12-31), sq fix and pt major update (2025-01), German to 2024-02-28 (2025-02-20), he/vi placeholders; 2026-02-21 added Kazakh and relicensed Slovak to MIT. A branch CTAN-2026.11.09 with commits of 2026-11-09 exists, but its changelog is unchanged and CTAN still shows 2026-02-21.

Source dates: 2026-02-21 (CTAN); repo pushed 2026-11-09

Sources:

- <https://api.github.com/repos/hyphenation/tex-hyphen/contents/hyph-utf8/tex/generic/hyph-utf8/patterns/tex?ref=master>
- <https://raw.githubusercontent.com/hyphenation/tex-hyphen/master/hyph-utf8/doc/generic/hyph-utf8/CHANGES>
- <https://ctan.org/json/2.0/pkg/hyph-utf8>
- <https://www.hyphenation.org/>
- <https://nlp.fi.muni.cz/raslan/2025/paper16.pdf>

**B4** (high confidence, decisive) · Pattern licences

21 of the 29 requested languages are MIT, BSD-like or all-permissive and can be bundled in an MIT/Apache project with notices kept. Eight carry conditions or are unclear: cs (GPL 2+ only), sv and ru (LPPL 1.2+ only), ca and tr (LPPL 1.0+ only), hu (MPL 1.1 / GPL 2 / LGPL 2.1), ro (no licence stated), fi (wording allows distribution only).

Evidence: Read from each file header in tex-hyphen master (see licence table). MIT replacement for Czech exists: Czechoslovak patterns by Sojka, version 2021-07-21, MIT, used by typst/hypher. LPPL 1.3c clause 6 (the only LPPL version I opened): a modified component must identify itself as modified, document changes, imply no support by the original authors, and ship or point to the unmodified original; clause 10 allows another licence that honours these. Precedent: typst/hypher (MIT OR Apache-2.0) ships sv, ru, ca, tr, hu pattern files and its NOTICE file contains LPPL and MPL texts; I did not check its copies of those headers. Chromium's licence list for its pattern data contains no LPPL and no GPL, and its 52 files lack pl, fi, tr, ro, ca. Knuth's original hyphen.tex may be modified only under another file name; hyph-en-us.tex (Kuiken) has an all-permissive notice.

Source dates: headers as of tex-hyphen master, 2026-12-06

Sources:

- <https://raw.githubusercontent.com/hyphenation/tex-hyphen/master/hyph-utf8/tex/generic/hyph-utf8/patterns/tex/hyph-cs.tex>
- <https://raw.githubusercontent.com/hyphenation/tex-hyphen/master/hyph-utf8/tex/generic/hyph-utf8/patterns/tex/hyph-hu.tex>
- <https://raw.githubusercontent.com/hyphenation/tex-hyphen/master/hyph-utf8/tex/generic/hyph-utf8/patterns/tex/hyph-ro.tex>
- <https://www.latex-project.org/lppl/lppl-1-3c/>
- <https://raw.githubusercontent.com/typst/hypher/main/NOTICE>
- <https://raw.githubusercontent.com/typst/hypher/main/patterns/hyph-cs-sojka.tex>
- <https://chromium.googlesource.com/chromium/src/+/refs/heads/main/third_party/hyphenation-patterns/README.chromium>
- <https://mirrors.ctan.org/macros/plain/base/hyphen.tex>

**B5** (high confidence, decisive) · German: Trennmuster project

The German patterns in tex-hyphen come from the Trennmuster project (dehyph-exptl v1.0, 2024-02-28, data MIT), generated from a maintained word list of about 505,000 entries. The word list is 2.75 years ahead of the released patterns, and the project warns that new pattern versions can change line breaks.

Evidence: hyph-de-1996.tex header: version 2024-02-28, MIT, source = a specific wortliste commit; 36,709 patterns (my parse). dehyph-exptl README: version 1.0, 2024-02-28, LPPL for documentation, MIT for data. Word list file: 17.5 MB; I counted 505,355 entries at HEAD on 2026-12-06 (Hyph-bench lists its de/wortliste dataset with 604,970 lines); LICENSE.data is MIT; last commit 2026-11-04; 16 release tags v0.11 to v1.0. The documentation says the patterns rest on roughly 500,000 frequent words, should give very good quality for non-specialist vocabulary, and are 'experimental': they may be replaced by break-incompatible versions. Stated conventions: misleading breaks are suppressed where recorded (An-alpha-bet, Tal-entwäs-se-rung); ambiguous words only break at points common to all readings; the old 2001 reformed patterns were hand-adapted, not generated. repo.or.cz began serving an anti-bot challenge during my session, so I stopped fetching from it.

Source dates: 2024-02-28 (patterns); 2026-11-04 (word list)

Sources:

- <https://raw.githubusercontent.com/hyphenation/tex-hyphen/master/hyph-utf8/tex/generic/hyph-utf8/patterns/tex/hyph-de-1996.tex>
- <https://repo.or.cz/wortliste.git>
- <https://repo.or.cz/wortliste.git/blob_plain/HEAD:/dehyph-exptl/README>
- <https://repo.or.cz/wortliste.git/blob_plain/HEAD:/dehyph-exptl/dehyph-exptl.tex>
- <https://repo.or.cz/wortliste.git/blob_plain/HEAD:/LICENSE.data>
- <https://repo.or.cz/wortliste.git/blob_plain/HEAD:/wortliste>
- <https://ctan.org/pkg/dehyph-exptl>

**B6** (high confidence, decisive) · Own test: small Liang core on current German and English patterns

A Liang implementation of about 40 lines over the stock hyph-de-1996.tex reproduces the breaks documented by the Trennmuster project for the classic German problem words, which validates both the 'small own core' approach and the conservative behaviour of the current patterns.

Evidence: Own run on 2026-12-06 (inline Python, no library, min 2/2): Wachstube -> Wachstu-be; Urinstinkt -> Ur-instinkt; Staubecken -> no break; Druckerzeugnis -> Druckerzeug-nis; Musikerleben -> Mu-sikerle-ben; Talentwässerung -> Tal-entwäs-se-rung; Analphabet -> An-alpha-bet. Five of these match the expected column in the dehyph-exptl documentation. Further outputs without a reference: Blu-men-topf-er-de, Stief-en-kel, Text-erken-nung, Spar-gelder, Arz-nei-mit-tel-über-wa-chung, Her-stel-lungs-er-laub-nis, Qua-li-täts-si-che-rungs-sys-tem, Rein-raum-klas-si-fi-zie-rung. The word-list entries are consistent with this (e.g. Wachstube is stored with two alternative readings; I did not read the definition of all markers). English with min 2/3: en-us leaves project/record/present unbroken and gives dic-tio-nary and bl-o-gos-phere (a known bad break also cited by Hyphenopoly's docs); en-gb gives pro-ject, re-cord, dic-tion-ary. The en-us header itself lists a known bug (de-mo-c-rat).

Source dates: own measurement 2026-12-06

Sources:

- <https://raw.githubusercontent.com/hyphenation/tex-hyphen/master/hyph-utf8/tex/generic/hyph-utf8/patterns/tex/hyph-de-1996.tex>
- <https://repo.or.cz/wortliste.git/blob_plain/HEAD:/dehyph-exptl/dehyph-exptl.tex>
- <https://raw.githubusercontent.com/hyphenation/tex-hyphen/master/hyph-utf8/tex/generic/hyph-utf8/patterns/tex/hyph-en-us.tex>
- <https://raw.githubusercontent.com/mnater/Hyphenopoly/master/docs/Coping-with-hyphenation-errors.md>

**B7** (medium confidence) · Measured quality: wrong versus missed breaks

Published numbers show patterns are tuned for very few wrong breaks at the cost of missed ones; on words outside the training list quality drops, most visibly for German.

Evidence: Liang: 89% of hyphens found, essentially no error. en-gb header: about 90% of the 114,925-word Oxford list hyphenated, no breaks outside the list. Trogkanis and Elkan (ACL 2010), English CELEX, original hyphen.tex without Kuiken's additions, scored against CELEX conventions: 75,093 correct, 1,343 wrong, 36,135 missed breaks; 1.99% of words get a wrong break, 46.09% have any error; by my arithmetic that is 67.5% recall and 98.2% precision. ukhyphen.tex against the same reference: 17.92% of words with a wrong break (convention mismatch). Dutch nehyph96: 1.86% words with a wrong break, 7.06% any error. Their CRF: 0.41% serious letter-level error versus 0.24% for TeX, dropping to 0.04% only at probability threshold 0.99. Czechoslovak patterns (TUG 2021) on their training list: 99.99% good, 0.00% bad, 0.01% missed with 8,231 patterns in 45 kB. Hyph-bench 10-fold cross-validation, F(1/7) on unseen words: de/wortliste 0.90 with the project's own profile and 0.9775 with another; the paper attributes the low value to datasets with hyphenmins other than 1; es 0.9998, nl 0.997, pl 0.990, ru 0.92.

Source dates: 1983; 2010; 2021; 2025

Sources:

- <https://tug.org/docs/liang/liang-thesis.pdf>
- <https://raw.githubusercontent.com/hyphenation/tex-hyphen/master/hyph-utf8/tex/generic/hyph-utf8/patterns/tex/hyph-en-gb.tex>
- <https://aclanthology.org/P10-1038.pdf>
- <https://www.fi.muni.cz/usr/sojka/papers/sojka-sojka-tug-2021.pdf>
- <https://nlp.fi.muni.cz/raslan/2025/paper16.pdf>

**B8** (medium confidence) · Why wrong breaks weigh more when soft hyphens are stored

The field treats a wrong break as worse than a missed one, and storing U+00AD in the document raises the cost further because the result is permanent, travels with copied text, and is frozen at one pattern version.

Evidence: Sources: the CRF paper separates 'serious' errors (false positives) from overall errors; the Masaryk papers score with a precision-weighted F(1/7); Hyphenopoly's README says patterns aim to find some points, not all, because a missed point is better than a false one. CSS Text 4 says hyphenation should be a rendering effect with no effect on document content, selection or search; inserted soft hyphens break that assumption. The Trennmuster documentation warns that pattern updates are break-incompatible. UAX #14 notes there is no character code that distinguishes a dictionary-inserted hyphen from a user-supplied one. The consequence (track what was inserted, make removal and re-application possible, record the pattern version) is my inference.

Source dates: 2010 to 2026

Sources:

- <https://aclanthology.org/P10-1038.pdf>
- <https://arxiv.org/abs/2609.07638>
- <https://cdn.jsdelivr.net/npm/hyphenopoly@6.1.0/README.md>
- <https://www.w3.org/TR/css-text-4/>
- <https://www.unicode.org/reports/tr14/>
- <https://repo.or.cz/wortliste.git/blob_plain/HEAD:/dehyph-exptl/dehyph-exptl.tex>

**B9** (medium confidence, decisive) · Libraries to build on: verdict

None of the existing libraries is a clean base. Recommended: a small own Liang core in plain synchronous JavaScript over our own compiled pattern files, pinned to a tex-hyphen commit. The verdict against the `hyphen` npm package is conditional: it rests on reading its source, not on running it.

Evidence: Hyphenopoly 6.1.0 (2026-01-01, MIT, repo active 2026-11-21): 75 .wasm names (incl. en-test; nb/nn/no near-identical); node module has async and sync modes but uses WebAssembly, TextDecoder and ES modules; its German file is the author's own pattern set (licence string dated 2023, last German update in 5.2.1 of 2023-10-19), not dehyph-exptl 2024-02-28. hyphen 1.14.1 (2026-01-16, ISC): pure JS with hyphenateSync, 81 pattern files, but de-1996.js is 746 KB, the package 9.2 MB, and the core zeroes a fixed 2 positions at each word edge with no per-language hyphenmins (en-us, en-gb, pt, cs, sk specify right 3); options are only exceptions, hyphenChar, minWordLength 5. hypher (JS) 0.2.5 from 2016-12-19, language packs from 2013, repo untouched since 2018. Hyphenator.js is archived. typst/hypher 0.1.8 (2026-09-17) and the Rust hyphenation crate 0.8.4 (2021-08-19) would need a WebAssembly build. pyphen 0.19.0 (2026-11-30) and libhyphen 2.8.10 (2026-10-28) are GPL/LGPL/MPL and use LibreOffice dictionaries. See library table.

Source dates: registry data as of 2026-12-06

Sources:

- <https://registry.npmjs.org/hyphenopoly>
- <https://raw.githubusercontent.com/mnater/Hyphenopoly/master/docs/Module.md>
- <https://cdn.jsdelivr.net/npm/hyphenopoly@6.1.0/hyphenopoly.module.js>
- <https://raw.githubusercontent.com/mnater/Hyphenopoly/master/CHANGELOG.md>
- <https://registry.npmjs.org/hyphen>
- <https://cdn.jsdelivr.net/npm/hyphen@1.14.1/hyphen.js>
- <https://data.jsdelivr.com/v1/packages/npm/hyphen@1.14.1?structure=flat>
- <https://registry.npmjs.org/hypher>
- <https://api.github.com/repos/mnater/Hyphenator>
- <https://crates.io/api/v1/crates/hypher>
- <https://crates.io/api/v1/crates/hyphenation>
- <https://pypi.org/pypi/pyphen/json>
- <https://raw.githubusercontent.com/hunspell/hyphen/master/NEWS>

**B10** (medium confidence, decisive) · Runtime: Google Apps Script V8 and the sidebar iframe

A plain synchronous JavaScript engine fits both runtimes. WebAssembly is documented as present in Apps Script, but ES modules, timers, TextDecoder and fetch are not, so wasm-based libraries need bundling, a polyfill and embedded binary data. I did not run anything in Apps Script.

Evidence: Google's V8 runtime guide: no ES modules (use libraries or bundle into one file), no asynchronous timers, the environment is fundamentally synchronous, and "The WebAssembly API is the only built-in feature that operates in a non-blocking manner". Third-party test (2024-02-29): WebAssembly.Module, Instance, instantiate, compile available; the streaming variants, TextEncoder/TextDecoder, atob/btoa, fetch, URL and setTimeout are not. HtmlService guide: sidebars and dialogs run in a sandboxed iframe with allow-scripts, i.e. client-side browser JavaScript; the page does not list which browser APIs work. Parse time for 36,709 German patterns per Apps Script execution was not measured.

Source dates: Google pages undated; third-party post 2024-02-29

Sources:

- <https://developers.google.com/apps-script/guides/v8-runtime>
- <https://justin.poehnelt.com/posts/apps-script-runtime-limitations-wintercg/>
- <https://developers.google.com/apps-script/guides/html/restrictions>

**B11** (medium confidence, decisive) · Limits of soft hyphens

U+00AD cannot express a spelling change at the break. Reformed German needs none. Stock patterns for 1901 German, Hungarian and (in my samples) Swedish simply omit those points, but stock Dutch and Catalan patterns emit breaks that a plain soft hyphen renders wrongly, so a per-language filter is required before inserting.

Evidence: UAX #14 revision 57 (2026-09-01), section 5.4: a soft hyphen only marks a preferred break; the renderer may have to change spelling (pre-reform German ck to k-k, Dutch diaeresis dropped, Swedish consonant restored); section 5.3: Polish and Portuguese repeat an explicit hyphen at the start of the next line. libhyphen README.nonstandard lists Catalan (l·l to l-l), Dutch (omaatje to oma-tje), pre-reform German (Schiffahrt to Schiff-fahrt), Hungarian (asszonnyal to asz-szony-nyal), Swedish (tillata to till-lata). CSS Text 4 adds Dutch cafeetje to café-tje and Hungarian Összeg to Ösz-szeg. Own run on stock tex-hyphen files: de-1901 gives no break in Zucker, Drucker, backen, Schiffahrt, Stilleben; hu gives no break in asszonnyal, összeg, hosszú; sv gives tillå-ta and tuggum-mi (change points omitted). But nl gives re-ëel and zee-ëend (Dutch drops the diaeresis at such a break per UAX #14) and ca gives paral·-lel and col·-le-gi (break after the middle dot). Uncertain and needing a native check: hu brid-dzsel, sv nat-tåg. Norwegian and Greek were not verified.

Source dates: 2026-09-01 (UAX #14); own test 2026-12-06

Sources:

- <https://www.unicode.org/reports/tr14/>
- <https://raw.githubusercontent.com/hunspell/hyphen/master/README.nonstandard>
- <https://www.w3.org/TR/css-text-4/>
- <https://repo.or.cz/wortliste.git/blob_plain/HEAD:/dehyph-exptl/dehyph-exptl.tex>
- <https://raw.githubusercontent.com/hyphenation/tex-hyphen/master/hyph-utf8/tex/generic/hyph-utf8/patterns/tex/hyph-nl.tex>
- <https://raw.githubusercontent.com/hyphenation/tex-hyphen/master/hyph-utf8/tex/generic/hyph-utf8/patterns/tex/hyph-ca.tex>

**B12** (medium confidence) · Typographic rules a hyphenator should apply

Minimum characters before and after a break are language-specific and stored in the pattern headers; further rules (minimum word length, existing hyphens, proper names, code and abbreviations, unknown letters, normalisation) are conventions implemented by existing tools rather than fixed by a standard.

Evidence: Pattern headers (typesetting left/right): de 2/2, en-us 2/3, en-gb 2/3, fr 2/2, es 2/2, it 2/2, nl 2/2, pt 2/3, pl 2/2, cs 2/3, sk 2/3, sv 2/2, el 1/1; the German documentation warns that going below 2 produces wrong breaks. CSS Text 4 draft (2026-08-14): hyphenate-limit-chars, suggested default 5 characters per word and 2 before and after. CSS Text 3 (CR draft 2026-08-14): a browser may exclude proper nouns via capitalisation heuristics, which must differ by language (English versus German). Hyphenopoly defaults: minWordLength 6, mixed-case words hyphenated unless switched off, words with an existing hyphen handled by a 'compound' option, no hyphenation inside code, pre, abbr, kbd and similar elements, words with letters outside the pattern alphabet left untouched, optional normalisation to precomposed characters, words already containing a soft hyphen skipped. libhyphen: NOHYPHEN for hyphen, apostrophe and en dash plus separate compound minimums. Numbers and URLs: no primary rule found beyond these exclusions.

Source dates: 2026-08-14 (CSS drafts)

Sources:

- <https://raw.githubusercontent.com/hyphenation/tex-hyphen/master/hyph-utf8/tex/generic/hyph-utf8/patterns/tex/hyph-en-us.tex>
- <https://www.w3.org/TR/css-text-4/>
- <https://www.w3.org/TR/css-text-3/>
- <https://raw.githubusercontent.com/mnater/Hyphenopoly/master/docs/Setup.md>
- <https://raw.githubusercontent.com/hunspell/hyphen/master/README.compound>

**B13** (high confidence, decisive) · Compact data sizes and loading

Pattern data is small for most languages and dominated by a few (Hungarian, German, Norwegian, Latin classic). German is about 272 KB of raw patterns, 120 KB gzip; US English 31 KB raw, 17 KB gzip. All languages together fit in roughly 1.1 to 1.5 MB in a packed binary form. Per-language lazy loading is the established strategy.

Evidence: Own measurement of tex-hyphen files, patterns only: de-1996 36,709 patterns, 271,679 B, gzip 120,295 B, brotli 103,864 B; en-us 4,938 patterns, 31,488 B, gzip 16,785 B; en-gb 8,527, 54,768 B, gzip 27,776 B; fr 1,145, 8,953 B, gzip 3,641 B; it 355, 1,637 B, gzip 836 B; nl 12,724, 83,148 B, gzip 40,053 B; hu 62,851, 528,089 B, gzip 198,054 B. Hyphenopoly 6.1.0 .wasm (engine plus patterns, uncompressed): de 85,717 B (its own 2023 German set, not like-for-like), en-us 21,027 B, en-gb 33,163 B, fr 7,703 B, hu 251,011 B, all 75 files 1,542,959 B; its README gives en-us as about 15 KB compressed. typst/hypher README: 48 languages add about 1.1 MiB; German 201 KiB, English 27 KiB, Hungarian 346 KiB, French 6.9 KiB, with zero load time. hyphen npm: de-1996.js 746,424 B, all 81 files 9.2 MB. Strategies seen: fetch only the required language file (Hyphenopoly loader), embed at build time (typst), ship everything (pyphen, 6.3 MB of dictionaries).

Source dates: own measurement 2026-12-06

Sources:

- <https://raw.githubusercontent.com/hyphenation/tex-hyphen/master/hyph-utf8/tex/generic/hyph-utf8/patterns/tex/hyph-de-1996.tex>
- <https://data.jsdelivr.com/v1/packages/npm/hyphenopoly@6.1.0?structure=flat>
- <https://cdn.jsdelivr.net/npm/hyphenopoly@6.1.0/README.md>
- <https://raw.githubusercontent.com/typst/hypher/main/README.md>
- <https://data.jsdelivr.com/v1/packages/npm/hyphen@1.14.1?structure=flat>
- <https://api.github.com/repos/Kozea/Pyphen/contents/pyphen/dictionaries>

**B14** (medium confidence, decisive) · Staleness of existing implementations

Widely used implementations run on old German data, so a pinned pipeline from tex-hyphen would be fresher than what LibreOffice, pyphen or Chromium ship.

Evidence: LibreOffice hyph_de_DE (also used by pyphen, 1.09 MB): version 2017-01-12, based on dehyphn.tex revision 31 (the hand-adapted 2001 reformed patterns) plus the COMPOUND feature and a 69,000-word list; LGPL adaptation of LPPL patterns. Chromium's third_party/hyphenation-patterns: snapshot of Android's pattern repository dated 2023-01-24, update mechanism listed as 'Static', 52 binary files; the README says the data originates from the TeX patterns, modified by Android engineers. The Android repository's recent commits (2024-05 to 2025-01) are build-file changes. The blink-dev Intent to Ship of 2020-10-14 enabled automatic hyphenation on Windows, Linux and ChromeOS using the Android dictionaries; Android and Mac had it earlier. The Chrome version, delivery mechanism and the macOS path were not verified. Apple exposes CFStringGetHyphenationLocationBeforeIndex (macOS 10.7+, iOS 4.2+), data not available for all locales; its pattern source is undocumented.

Source dates: 2017-01-12; 2023-01-24; 2020-10-14

Sources:

- <https://raw.githubusercontent.com/LibreOffice/dictionaries/master/de/README_hyph_de.txt>
- <https://raw.githubusercontent.com/Kozea/Pyphen/main/README.rst>
- <https://chromium.googlesource.com/chromium/src/+/refs/heads/main/third_party/hyphenation-patterns/README.chromium>
- <https://chromium.googlesource.com/chromium/src/+/refs/heads/main/third_party/hyphenation-patterns/hyb/?format=JSON>
- <https://android.googlesource.com/platform/external/hyphenation-patterns/+log/refs/heads/main?format=JSON&n=5>
- <https://groups.google.com/a/chromium.org/g/blink-dev/c/sIRXYKA4jGE>
- <https://developer.apple.com/tutorials/data/documentation/corefoundation/cfstringgethyphenationlocationbeforeindex(_:_:_:_:_:_:).json>

**B15** (high confidence) · English patterns and exception lists

en-us is Liang's original patterns plus Kuiken's 1990 additions and cannot be regenerated or easily improved; en-gb was generated from a proprietary Oxford word list that may not be redistributed. Corrections therefore have to come from an exception list.

Evidence: hyph-en-us.tex: Kuiken's ushyphmax (initial release 1990-03-01, copyright notice added 2005-05-30) merged with Knuth's hyphen.tex; based on the TUGboat hyphenation exception log (vol. 10, 1989) and further unpublished corrections; 4,938 patterns and 14 exceptions by my parse; header lists a known bug. hyph-en-gb.tex: created by Wujastyk and Toal with patgen from 114,925 words supplied by Oxford University Press; the word list is OUP copyright, the patterns are MIT; 8,527 patterns, 8 exceptions. CTAN package hyphenex (date 2021-01-10, licence 'other-free') carries the US exception log in machine-readable form. libhyphen 2.8.10 (2026-10-28) rebuilt its hyph_en_US from ushyphmax with local corrections for 'nihilism' and 'democrat'.

Source dates: 1990/2005; 1992/1996; 2021-01-10; 2026-10-28

Sources:

- <https://raw.githubusercontent.com/hyphenation/tex-hyphen/master/hyph-utf8/tex/generic/hyph-utf8/patterns/tex/hyph-en-us.tex>
- <https://raw.githubusercontent.com/hyphenation/tex-hyphen/master/hyph-utf8/tex/generic/hyph-utf8/patterns/tex/hyph-en-gb.tex>
- <https://ctan.org/json/2.0/pkg/hyphenex>
- <https://raw.githubusercontent.com/hunspell/hyphen/master/NEWS>

### Tables

#### Table 1: Licences of tex-hyphen pattern files (headers read from master on 2026-12-06)

| Tag | Version in file | Licence in header | Min left/right | Bundle in an MIT/Apache project? |
|---|---|---|---|---|
| de-1996 | 2024-02-28 | MIT | 2/2 | Yes |
| de-1901 | 2024-02-28 | MIT | 2/2 | Yes |
| de-ch-1901 | 2024-02-28 | MIT | 2/2 | Yes |
| en-us | 2005-05-30 (patterns 1990) | All-permissive notice (keep copyright and notice) | 2/3 | Yes; Knuth's original hyphen.tex may only be modified under another file name |
| en-gb | 1.0a, 2005 (patterns 1992/1996) | MIT | 2/3 | Yes; source word list is OUP copyright and not redistributable |
| fr | V2.13, 2016-05-12 | MIT | 2/2 | Yes |
| es | 5.0, 2019-09-24 | MIT/X11 | 2/2 | Yes |
| it | 4.9, 2014-04-22 | LPPL 1.3 or MIT | 2/2 | Yes (choose MIT) |
| nl | 1.1, Nov 1996 | MIT (since 2021-10-15) | 2/2 | Yes |
| pt | 1.4, 2024-07-13 | BSD 3-clause | 2/3 | Yes (attribution, no endorsement) |
| pl | 3.0a, 1995-05-17 | MIT, or public domain under Knuth's macro-file condition | 2/2 | Yes (choose MIT) |
| cs | v3, 1995 | GPL 2 or later | 2/3 | No (copyleft). MIT alternative: Czechoslovak patterns by Sojka, 2021-07-21 |
| sk | 2.0, 1992-04-24 | MIT (since 2026-02-18) | 2/3 | Yes |
| sv | 1994-03-03 | LPPL 1.2 or later | 2/2 | Conditions (LPPL) |
| da | 2011-01-11 | LPPL 1.3 or MIT | 2/2 | Yes (choose MIT) |
| nb | 2007-02-10 | All-permissive notice; loads hyph-no plus exceptions | 2/2 | Yes |
| nn | 2007-02-10 | All-permissive notice; loads hyph-no plus exceptions | 2/2 | Yes |
| no | 2012-05-18 | All-permissive notice | 2/2 | Yes |
| fi | 2.2 (1989) | One line: may be freely distributed | 2/2 | Unclear for modified or compiled forms |
| hu | 2011-08-15 | MPL 1.1, GPL 2.0 or LGPL 2.1 | 2/2 | Conditions (weak copyleft; keep the data file under MPL/LGPL) |
| tr | 2008/2011 | LPPL 1.0 or later | 2/2 | Conditions (LPPL); file is script-generated from rules |
| ru | 2003-03-10 | LPPL 1.2 or later | 2/2 | Conditions (LPPL) |
| uk | 2001-05-10 | MIT or LPPL | 2/2 | Yes (choose MIT) |
| el-monoton | 5.0 (2008-2011) | LPPL or MIT | 1/1 | Yes (choose MIT) |
| el-polyton | 5.0 (2008-2011) | LPPL or MIT | 1/1 | Yes (choose MIT) |
| hr | 1996, licence added 2011/2015 | LPPL 1.0 or later, or a permissive data-file licence (modified files must say so) | 2/2 | Yes (second licence) |
| sl | 2.3 | LPPL 1.0 or later, or MIT | 2/2 | Yes (choose MIT) |
| ro | 1.1, 1996 | None stated | 2/2 | No, until clarified with the author or maintainers |
| bg | 2017-10-21 | Custom, close to BSD 3-clause | 2/2 | Yes |
| ca | 1.11, 2003-07-15 | LPPL 1.0 or later | 2/2 | Conditions (LPPL) |
| la | 3.201, 2016-08-28 | MIT or LPPL | 2/2 | Yes (choose MIT) |

LPPL conditions as read in version 1.3c (the only version opened): a modified component must identify itself as modified, document its changes, imply no support from the original authors, and include or point to the unmodified original; another licence is allowed if it honours these. typst/hypher (MIT OR Apache-2.0) ships sv, ru, ca, tr and hu with a NOTICE file as precedent.

#### Table 2: Library comparison

| Library | Latest release | Code licence | Pattern sets | German data | Size | API | Apps Script (server) | Browser iframe | State |
|---|---|---|---|---|---|---|---|---|---|
| Hyphenopoly (JS + wasm) | 6.1.0, 2026-01-01 | MIT | 75 .wasm names (incl. en-test; nb/nn/no near-identical) | Own set, licence string 2023; plus de-x-syllable | Loader 11.8 KB, main 35.7 KB (9.3 KB min), module 20.8 KB; de.wasm 85.7 KB, en-us 21.0 KB; all wasm 1.54 MB | DOM polyfill; node module async or sync; exceptions, leftmin/rightmin, minWordLength 6, mixedCase, compound | Only after bundling: needs WebAssembly (documented present), TextDecoder polyfill, no ES modules, wasm embedded as data. Untested | Yes (its purpose) | Active (push 2026-11-21) |
| hyphen (npm) | 1.14.1, 2026-01-16 | ISC | 81 files from CTAN | de-1996, de-1901, de-ch-1901; version not stated | Core 12.9 KB; de-1996.js 746 KB; en-us.js 101 KB; package 9.2 MB | hyphenate (async), hyphenateSync; HTML-aware; exceptions, hyphenChar, minWordLength 5; fixed 2/2 edge margin, no per-language minimums (source reading) | Likely after bundling (pure JS, UMD, sync). Untested | Yes | Maintained (push 2026-04-24) |
| hypher (JS) | 0.2.5, 2016-12-19 | BSD-3-Clause | Separate hyphenation.* packs, 0.2.1 from 2013 | Old | Small | Sync hyphenate / hyphenateText, minLength 4 | Would run, data stale | Yes | Dormant since 2018 |
| Hyphenator.js | n/a | n/a | n/a | n/a | n/a | DOM script | No | Legacy | Archived (last push 2021-08-23) |
| typst/hypher (Rust) | 0.1.8, 2026-09-17 | MIT OR Apache-2.0 | 48 languages | de-1996 2024-02-28 | About 1.1 MiB all; German 201 KiB, English 27 KiB, Hungarian 346 KiB | hyphenate(word, Lang); no_std, no load step | Only via own wasm build. Untested | Via wasm | Active (push 2026-11-19) |
| hyphenation (Rust crate) | 0.8.4, 2021-08-19 | Apache-2.0 / MIT | hyph-utf8 at an old pinned commit; LibreOffice for extended mode | Old | Crate 3.4 MB | Standard and extended (spelling-change) hyphenation | Only via wasm build | Via wasm | Stale (push 2024-01) |
| pyphen (Python) | 0.19.0, 2026-11-30 | GPL 2.0+ / LGPL 2.1+ / MPL 1.1 | 51 .dic files from LibreOffice | LibreOffice hyph_de (2017, based on 2001 patterns) | Dictionaries 6.3 MB | Python only | No | No | Active |
| libhyphen (C) | 2.8.10, 2026-10-28 | GPL 2.0 / LGPL 2.1 / MPL 1.1 | LibreOffice dictionaries | Same as above | n/a | C API; spelling-change and compound-level patterns | Only via Emscripten build | Via wasm | Active (commits 2026-11-24) |
| Android Minikin / Chromium data | Snapshot dated 2023-01-24 | Mixed (no LPPL, no GPL listed) | 52 .hyb files; lacks pl, fi, tr, ro, ca | de-1901, de-1996, de-ch-1901 (version not checked) | Binary .hyb | Internal to the browser | No | Only as CSS hyphens:auto | Static snapshot |
| Apple CoreFoundation | macOS 10.7+, iOS 4.2+ | Proprietary | Per locale, not all | Unknown | n/a | CFStringGetHyphenationLocationBeforeIndex | No | No | Platform only |
| Own Liang core + compiled tex-hyphen files | n/a | Ours (MIT/Apache possible) | Up to 84 real pattern files, minus licence exclusions | de-1996 2024-02-28, or regenerated from the word list | Core about 40-100 lines; data as in Table 3 | Sync, no DOM | Yes in principle (plain JS). Parse time unmeasured | Yes | n/a |

#### Table 3: Data sizes (bytes)

| Language | Patterns | Raw patterns only | gzip -9 | brotli 11 | Hyphenopoly .wasm | typst/hypher |
|---|---|---|---|---|---|---|
| de-1996 | 36,709 | 271,679 | 120,295 | 103,864 | 85,717 (different, own 2023 set) | 201 KiB |
| en-us | 4,938 | 31,488 | 16,785 | 14,617 | 21,027 | 27 KiB |
| en-gb | 8,527 | 54,768 | 27,776 | 23,574 | 33,163 | n/a |
| fr | 1,145 | 8,953 | 3,641 | 3,149 | 7,703 | 6.9 KiB |
| es | 4,694 | 39,988 | 12,737 | 8,532 | 20,911 | 14 KiB |
| it | 355 | 1,637 | 836 | 674 | 2,707 | 1.6 KiB |
| nl | 12,724 | 83,148 | 40,053 | 34,381 | 46,806 | 63 KiB |
| pl | 4,053 | 30,338 | 10,956 | 6,964 | 16,520 | 16 KiB |
| hu | 62,851 | 528,089 | 198,054 | 162,128 | 251,011 | 346 KiB |
| ru | 7,021 | 63,270 | 22,267 | 14,326 | 28,760 | 33 KiB |

Raw, gzip and brotli columns are my own measurement on tex-hyphen master. Totals: tex-hyphen 88 files 3.52 MB raw including comments; Hyphenopoly 75 .wasm 1.54 MB; typst/hypher 48 languages about 1.1 MiB; hyphen npm 81 files 9.2 MB.

#### Table 4: Stock patterns on words that need a spelling change at the break (own run, min 2/2)

| Language | Word | Output | Correct break needs | Safe with a plain soft hyphen? |
|---|---|---|---|---|
| de-1901 | Zucker, Drucker, backen | no break | Zuk-ker (ck to k-k) | Yes (point omitted) |
| de-1901 | Schiffahrt, Stilleben, Bettuch | no break | Schiff-fahrt (third consonant) | Yes (point omitted) |
| de-1996 | Zuckerbäcker | Zu-cker-bä-cker | no spelling change | Yes |
| hu | asszonnyal, összeg, hosszú | no break | asz-szony-nyal, ösz-szeg | Yes (points omitted) |
| hu | briddzsel | brid-dzsel | probably bridzs-dzsel | Unverified, needs a native check |
| nl | omaatje, opaatje | no break | oma-tje | Yes (point omitted) |
| nl | reëel, zeeëend | re-ëel, zee-ëend | re-eel, zee-eend (diaeresis dropped) | No: filter breaks before a diaeresis vowel |
| sv | tillåta, tuggummi | tillå-ta, tuggum-mi | till-låta, tugg-gummi | Yes for these points |
| sv | nattåg | nat-tåg | possibly natt-tåg | Unverified, needs a native check |
| ca | paral·lel, col·legi | pa-ral·-lel, col·-le-gi | paral-lel (dot replaced by hyphen) | No: filter breaks next to the middle dot |

### Open questions

- Was the tex-hyphen branch CTAN-2026.11.09 (commits of 2026-11-09) uploaded to CTAN? CTAN still showed 2026-02-21 on 2026-12-06 and the changelog is unchanged.
- How do the current German patterns perform on words outside the word list (new compounds, technical vocabulary)? Published cross-validation gives F(1/7) between 0.90 and 0.98 depending on the patgen profile; a count of wrong versus missed breaks on a held-out sample of the MIT word list is still missing.
- Should German patterns be taken as released (2024-02-28) or regenerated from the current word list (commits to 2026-11-04), possibly in a stricter style that keeps only compound and morpheme boundaries? The meaning of all word-list markers needs to be read first; repo.or.cz now serves an anti-bot challenge.
- Does a plain-JS core that parses 36,709 German patterns stay fast enough per Apps Script execution, or should the engine run in the sidebar iframe? Nothing was run in Apps Script.
- Is WebAssembly usable in Apps Script in practice (synchronous Module/Instance, embedded bytes)? Only Google's guide and one third-party post from 2024 were read.
- Licence decisions: may LPPL-only files (sv, ru, ca, tr) be shipped in compiled form with a notice, as typst does? Only LPPL 1.3c was read; the headers name 1.0 and 1.2 'or later'. Romanian has no stated licence; Finnish allows distribution only by its wording.
- Which further languages emit breaks that need a spelling change? Dutch (diaeresis) and Catalan (middle dot) were confirmed by my run; Hungarian 'brid-dzsel' and Swedish 'nat-tåg' need a native check; Norwegian and Greek were not examined.
- How do Hyphenopoly's own German patterns (2023) compare with dehyph-exptl 2024-02-28 on the same words? Not tested.
- Does the `hyphen` npm package really ignore per-language minimums? This rests on reading hyphen.js 1.14.1, not on running it.
- No published model size or shipped implementation was found for neural hyphenation; the Masaryk transformer thesis (2025) was not opened.

## 3. Add-on platform and update path

### Summary

Platform check as of 2026-12-06, against developers.google.com pages last updated between April and December 2026.

The only vehicle that gives a menu, a free HTML sidebar and write access to the open document under a non-sensitive scope is an Apps Script Editor add-on (desktop only). Card-based Workspace add-ons are capped at 30 seconds per callback. An external web app, command-line tool or Chrome extension must go through the Docs REST API.

Docs has no edit, change or selection trigger: only onOpen, onInstall, an installable open trigger and time-driven triggers (at most hourly in add-ons). Hyphenation is therefore on demand, not live.

The central trade-off is the write path. DocumentApp works with `documents.currentonly` plus `script.container.ui`, but has no revision guard. REST `batchUpdate` is atomic, uses UTF-16 indices, offers WriteControl and suggestion mode (GA 2026-09-30) and counts one batch as one request. It does not accept the currentonly scope and needs the sensitive `documents` scope, hence OAuth verification with a demo video. It is also capped at 60 writes per minute per user and 600 per project.

Neither API exposes a per-paragraph or per-run language. Only `Document.getLanguage()` exists, and it may be null or wrong, so the hyphenator needs its own language selection.

Updates are simple: create a new immutable version, change the version number in the Marketplace SDK and save. Users do not reinstall. Rollback by setting the number back is inferred, not documented. Private or unlisted listing needs a Workspace account; public listing needs Google review (typically several days), no listing fee.

Apps Script V8 has no ES modules, TextDecoder, fetch or timers, so the engine core should be one dependency-free JS bundle.

Not testable under the research-only rule: insertion speed, undo, version history, comment anchors and suggestion-mode behaviour.

### Findings

**C1** (high confidence, decisive) · Vehicles

An Apps Script Editor add-on is the only vehicle that combines a Docs menu, a freely designed HTML sidebar and DocumentApp access to the open document; it is desktop only and must be written in Apps Script.

Evidence: The add-on types page says Editor add-ons use menus, dialogs and sidebars built with HTML and CSS (HTML service), must be implemented in Apps Script, and work only in desktop clients, not Android or iOS. Workspace add-ons use Card service widgets instead and can run on any runtime. The same page positions Editor add-ons for individual or internal automation inside one editor.

Source dates: 2026-10-09 (page last updated)

Sources:

- <https://developers.google.com/workspace/add-ons/concepts/types>

**C2** (high confidence) · Vehicles

A card-based Google Workspace add-on can also act on the open Doc, but only through the Docs REST API with a per-file drive.file grant, and each callback is limited to 30 seconds.

Evidence: Quotas page: 'Google Workspace add-on runtime' is 30 sec per execution; the actions page says Card service callbacks are limited to 30 seconds. The editor pages describe the flow: manifest includes the drive.file scope and an onFileScopeGrantedTrigger, and a button returns requestFileScopeForActiveDocument() so the user grants access to the current file. Workspace add-ons cannot use generic simple or installable triggers. They may be hosted on any HTTP runtime (Cloud Run recommended).

Source dates: 2026-09-03 to 2026-10-09 (pages last updated)

Sources:

- <https://developers.google.com/apps-script/guides/services/quotas>
- <https://developers.google.com/workspace/add-ons/concepts/actions>
- <https://developers.google.com/workspace/add-ons/editors/gsao/editor-actions>
- <https://developers.google.com/workspace/add-ons/editors/gsao/building-editor-interfaces>
- <https://developers.google.com/workspace/add-ons/guides/alternate-runtimes>
- <https://developers.google.com/workspace/add-ons/concepts/editor-triggers>

**C3** (high confidence) · Vehicles

An external web app or command-line tool must use the Docs REST API, which accepts only documents (sensitive), drive (restricted) or drive.file (non-sensitive, per file) for writes.

Evidence: documents.batchUpdate lists exactly three accepted scopes: documents, drive, drive.file. The Docs API auth page classifies documents and documents.readonly as Sensitive, drive.file as recommended non-sensitive, drive and drive.readonly as Restricted. drive.file covers only files the app created or that the user opened with the app or shared through the Google Picker. For personal or small use without verification: OAuth 'Testing' status allows up to 100 listed test users and authorizations expire 7 days after consent.

Source dates: 2026-10-09 (batchUpdate), 2026-09-03 (auth pages)

Sources:

- <https://developers.google.com/workspace/docs/api/reference/rest/v1/documents/batchUpdate>
- <https://developers.google.com/workspace/docs/api/auth>
- <https://developers.google.com/workspace/drive/api/guides/api-specific-auth>
- <https://support.google.com/cloud/answer/15549945?hl=en>

**C4** (medium confidence) · Vehicles

A Chrome extension cannot hyphenate by touching the page: Docs renders to canvas since 2021, and Google points integrators to the add-on framework.

Evidence: Workspace Updates post of 2021-05-11 (updated 2021-05-26): Docs moves from HTML-based to canvas-based rendering over several months; extensions that rely on the document's page structure may stop working; Google recommends the Workspace Add-ons framework for integrations. Inference (not in the source): an extension would therefore have to call the Docs REST API itself and inherit the sensitive documents scope plus Chrome Web Store review, with no advantage over an add-on.

Source dates: 2021-05-11

Sources:

- <https://workspaceupdates.googleblog.com/2021/05/Google-Docs-Canvas-Based-Rendering-Update.html>

**C5** (high confidence, decisive) · Triggers

Google Docs has no edit, change or selection trigger; hyphenation can only run on demand, on open, or on an hourly timer, not live while typing.

Evidence: Simple triggers: onOpen and onInstall apply to Docs; onEdit and onSelectionChange are Sheets only. Editor add-on trigger table: installable triggers for Docs are Open and Time-driven only (Edit and Change are Sheets, Form-submit is Forms/Sheets). Script edits and API requests never fire triggers. Simple triggers stop after 30 seconds and cannot use services needing authorization; they do not run in view or comment mode. In add-ons, time-driven triggers run at most once per hour, one trigger of each type per user per document, and only for the file where the add-on is used. Quotas: 20 triggers per user per script; total trigger runtime 90 min/day (consumer) or 6 h/day (Workspace).

Source dates: 2026-09-03 and 2026-10-09 (pages last updated)

Sources:

- <https://developers.google.com/apps-script/guides/triggers>
- <https://developers.google.com/apps-script/guides/triggers/installable>
- <https://developers.google.com/workspace/add-ons/concepts/editor-triggers>
- <https://developers.google.com/apps-script/guides/services/quotas>

**C6** (medium confidence) · Triggers

Near-live behaviour is only possible through workarounds: polling from an open sidebar (unofficial) or an external backend subscribed to Drive file events.

Evidence: A community gist ('Pseudo OnEdit Trigger for Google Document', last active 2026-10-06) polls the document body from a sidebar about once per second; it works only while the sidebar is open. This is not a documented Google pattern, and every poll is a server execution. Separately, the Workspace Events API lists Drive file events including google.workspace.drive.file.v3.contentChanged; using it needs an own backend, Pub/Sub and Drive scopes. onOpen in a published add-on runs in AuthMode.NONE or LIMITED, so automatic work on open needs an installable open trigger. Assessment: on-demand 'hyphenate now' plus optional 're-run' is the realistic design.

Source dates: 2026-10-06 (gist), 2026-09-03 (Events API pages)

Sources:

- <https://gist.github.com/tanaikech/f27d427f07b20ca9fedec21e643c4a3e>
- <https://developers.google.com/workspace/events>
- <https://developers.google.com/workspace/events/guides/events-drive>
- <https://developers.google.com/workspace/add-ons/concepts/editor-auth-lifecycle>

**C7** (high confidence, decisive) · Text editing

The architecture hinges on the write path: DocumentApp (narrow scope, no revision guard) versus Docs REST batchUpdate (atomic, guarded, suggestion mode, but sensitive scope and write quota).

Evidence: DocumentApp: Text.insertText(offset, text) is documented only as inserting at a character offset; nothing is said about formatting. It works with documents.currentonly. Pending updates are flushed at saveAndClose() or automatically at the end of the run. REST: InsertTextRequest says inserted text generally takes the style of neighbouring text, in most cases the text immediately before the index; the index is zero-based in UTF-16 code units; text must lie inside an existing paragraph. It strips U+0000-U+0008, U+000C-U+001F and the private use area U+E000-U+F8FF; U+00AD is not in that list. All requests in a batch are validated first and applied atomically; one batch counts as one request against quota; Google advises ordering requests by descending index. No cap on requests per batch is documented. WriteControl offers requiredRevisionId (fail if the doc changed) or targetRevisionId (merge with collaborator edits), and writeMode SUGGEST applies edits as suggestions.

Source dates: 2026-04-13 (Apps Script reference), 2026-10-09 (REST reference), 2026-09-03 (guides)

Sources:

- <https://developers.google.com/apps-script/reference/document/text>
- <https://developers.google.com/apps-script/reference/document/document>
- <https://developers.google.com/workspace/docs/api/reference/rest/v1/documents/request>
- <https://developers.google.com/workspace/docs/api/reference/rest/v1/documents/batchUpdate>
- <https://developers.google.com/workspace/docs/api/how-tos/batch>
- <https://developers.google.com/workspace/docs/api/how-tos/best-practices>

**C8** (medium confidence) · Text editing

Soft hyphens can be removed again without stored state, because U+00AD is a single distinct character that both APIs can replace globally.

Evidence: REST: ReplaceAllTextRequest replaces every match of containsText (optional matchCase and searchByRegex) with replaceText; when tabsCriteria is omitted it applies to all tabs. Whether it also covers headers, footers and footnotes is not stated in the reference text I read. DocumentApp: replaceText(searchPattern, replacement) uses RE2 and matches each text block independently; it must be called per tab (Document.getTabs, Tab.asDocumentTab) and per section (body, header, footer, footnotes). Inference: 'remove all' = replace U+00AD with the empty string; this also removes soft hyphens the user typed by hand, so the UI should say so.

Source dates: 2026-10-09 (REST), 2026-04-13 (Text), 2026-10-27 (tabs guide)

Sources:

- <https://developers.google.com/workspace/docs/api/reference/rest/v1/documents/request>
- <https://developers.google.com/apps-script/reference/document/text>
- <https://developers.google.com/apps-script/guides/docs/tabs>

**C9** (high confidence) · Text editing

Full coverage means walking every tab and every segment and touching only plain text runs; several element types must be skipped or cannot be reached.

Evidence: Tabs: Document-level methods (getBody, getHeader, getFootnotes, getNamedRanges, getBookmarks) act only on the active tab or the first tab; all tabs need Document.getTabs plus Tab.getChildTabs recursion. REST: Location.tabId defaults to the first tab, segmentId selects header, footer or footnote (empty = body), and documents.get needs includeTabsContent=true. Element tree: Body, HeaderSection, FooterSection and Footnotes hold Paragraph, ListItem, Table; Text sits beside Equation, InlineDrawing, InlineImage, Footnote, PageBreak and UnsupportedElement (page numbers). ElementType also lists DATE, PERSON, RICH_LINK, TABLE_OF_CONTENTS. REST paragraph elements: only textRun carries editable text; autoText, equation, person, richLink, dateElement, dropdown, footnoteReference are separate elements. Text inside drawings is not exposed. TableOfContents can only be manipulated in place.

Source dates: 2026-09-03 to 2026-10-27 (pages last updated)

Sources:

- <https://developers.google.com/apps-script/guides/docs>
- <https://developers.google.com/apps-script/guides/docs/tabs>
- <https://developers.google.com/apps-script/reference/document/element-type>
- <https://developers.google.com/workspace/docs/api/reference/rest/v1/documents>
- <https://developers.google.com/workspace/docs/api/reference/rest/v1/documents/request>

**C10** (high confidence) · Text editing

The REST API now documents how suggestions, comments and named ranges interact with index-based edits; DocumentApp documents none of this.

Evidence: Release notes entry of 2026-09-30: comments and suggestions are generally available in the Docs API (developer preview from 2026-07-07), including reading comment threads and anchors via commentsViewMode, writing edits as suggestions via writeControl.writeMode = SUGGEST, and accept/reject/delete suggestion requests. Suggestions guide: indexes differ depending on the suggestions view; only SUGGESTIONS_INLINE returns indexes that are valid for a following batchUpdate. Named ranges guide: named range indexes are updated automatically as content is added or removed. DeleteContentRange fails with 400 when it would split a surrogate pair or remove a segment's last newline. Not documented anywhere I found: effect of script edits on undo, version history, comment anchors, bookmarks, links and smart chips, and how DocumentApp behaves while the user is in suggesting mode.

Source dates: 2026-09-30 (release note and suggestions guide)

Sources:

- <https://developers.google.com/workspace/docs/release-notes>
- <https://developers.google.com/workspace/docs/api/how-tos/suggestions>
- <https://developers.google.com/workspace/docs/api/how-tos/named-ranges>
- <https://developers.google.com/workspace/docs/api/reference/rest/v1/documents/request>

**C11** (medium confidence, decisive) · Limits

One Apps Script run may take 6 minutes on both consumer and Workspace accounts; only card-based Workspace add-on callbacks, custom functions and simple triggers are held to 30 seconds.

Evidence: Quotas table: Script runtime 6 min per execution (consumer and Workspace alike); Custom function runtime 30 sec; 'Google Workspace add-on runtime' 30 sec; simultaneous executions 30 per user and 1,000 per script. Simple triggers: 30 seconds (triggers guide). That an Editor add-on's menu item or google.script.run call falls under the 6-minute row is my reading of the row labels plus the Card service sentence; no page states it outright. google.script.run allows 10 concurrent server calls from one page.

Source dates: 2026-09-03 (pages last updated)

Sources:

- <https://developers.google.com/apps-script/guides/services/quotas>
- <https://developers.google.com/apps-script/guides/triggers>
- <https://developers.google.com/apps-script/guides/html/communication>

**C12** (high confidence) · Limits

The Docs API allows 60 write requests per minute per user and 600 per minute per project; the project figure is shared by every user of a public add-on that uses the advanced service.

Evidence: Docs API limits: read 3,000/min per project and 300/min per user per project; write 600/min per project and 60/min per user per project; excess returns HTTP 429; truncated exponential backoff is recommended (maximum backoff typically 32 or 64 s); a quota increase can be requested in the Cloud console without guarantee. A batchUpdate with many sub-requests counts once. Inference: with a few large batches per run the per-user limit is harmless, but 600/min per project caps how many users can run at the same moment.

Source dates: 2026-09-03 (batch guide); limits page date not captured

Sources:

- <https://developers.google.com/workspace/docs/api/limits>
- <https://developers.google.com/workspace/docs/api/how-tos/batch>

**C13** (high confidence) · Limits

Storage and fetch limits make CacheService and PropertiesService unsuitable as the home of pattern data; a document itself is capped at 1.02 million characters.

Evidence: CacheService: 100 KB per value, key up to 250 characters, default expiry 600 s, maximum 21,600 s (6 h), cap 1,000 items. PropertiesService: 9 KB per value, 500 KB per store, 50,000 read/writes per day (consumer) or 500,000 (Workspace). UrlFetch: 20,000 calls/day (consumer) or 100,000 (Workspace), 50 MB response, URL length 2 KB. Versions: 200 per script; versions not used by an active deployment can be deleted. Google Docs: up to 1.02 million characters per document. Whether inserted U+00AD characters count toward that cap is not documented. Script project size: no official limit found; a 2019 community experiment measured about 10 MB (10,485,115 bytes).

Source dates: 2026-04-13 (cache), 2026-09-03 (quotas, versions), 2019-04-26 (forum post)

Sources:

- <https://developers.google.com/apps-script/reference/cache/cache>
- <https://developers.google.com/apps-script/guides/services/quotas>
- <https://developers.google.com/apps-script/guides/versions>
- <https://support.google.com/drive/answer/37603?hl=en>
- <https://groups.google.com/g/google-apps-script-community/c/Qfx3zFXCfn4>

**C14** (high confidence, decisive) · Language

A script can read and set only one document-level language; neither Apps Script nor the Docs API exposes a language per paragraph or per text run, and there is no language-detection call.

Evidence: Document.getLanguage() returns the code shown under File > Language or null, and the reference warns it may not be the document's actual language; setLanguage(code) and getSupportedLanguageCodes() exist; all three work with documents.currentonly. DocumentApp.Attribute has no language attribute (list runs from BACKGROUND_COLOR to WIDTH). In the Docs API documents resource, TextStyle has bold, italic, underline, strikethrough, smallCaps, colors, fontSize, weightedFontFamily, baselineOffset and link only; the word 'language' occurs only for the locale of date chips. LanguageApp offers translate() only; an empty source language is auto-detected but the detected code is not returned (5,000 translate calls/day consumer, 20,000 Workspace). Practical consequence (inference): default from getLanguage(), let the user override per document in the sidebar, and handle mixed-language documents with an own lightweight detector or a per-selection language choice.

Source dates: 2026-04-13 (Apps Script reference), 2026-10-09 (REST reference)

Sources:

- <https://developers.google.com/apps-script/reference/document/document>
- <https://developers.google.com/apps-script/reference/document/attribute>
- <https://developers.google.com/workspace/docs/api/reference/rest/v1/documents>
- <https://developers.google.com/apps-script/reference/language/language-app>
- <https://developers.google.com/apps-script/guides/services/quotas>

**C15** (high confidence, decisive) · Permissions

documents.currentonly does not work with the Docs advanced service or direct REST calls; an Editor add-on that wants batchUpdate must request the full documents scope.

Evidence: The Editor add-on scopes page states twice that the currentonly scope is available only within Apps Script built-in services, not in Advanced Services or direct calls to Workspace APIs. documents.batchUpdate accepts documents, drive or drive.file only. The @OnlyCurrentDoc annotation narrows auto-detected editor scopes to currentonly. The per-file drive.file grant for the open document is documented only for card-based Workspace add-ons, not for Editor add-ons. Minimal manifest for a DocumentApp-only add-on with sidebar: documents.currentonly plus script.container.ui (the latter is the scope shown in Google's own Sheets example on that page).

Source dates: 2026-10-09 (pages last updated)

Sources:

- <https://developers.google.com/workspace/add-ons/concepts/editor-scopes>
- <https://developers.google.com/workspace/docs/api/reference/rest/v1/documents/batchUpdate>
- <https://developers.google.com/workspace/add-ons/editors/gsao/editor-actions>

**C16** (medium confidence, decisive) · Permissions

documents.currentonly is classed non-sensitive, documents is sensitive; staying on DocumentApp avoids the sensitive-scope review, but OAuth verification is still part of public listing.

Evidence: Google's Workspace VS Code extension source marks the four currentonly scopes NON_SENSITIVE and lists documents and documents.readonly under sensitive scopes (file last changed 2026-01-06). script.container.ui and script.external_request appear in neither the sensitive nor the restricted list there, so they are unclassified in that source. Docs API auth page: documents Sensitive, drive.file non-sensitive, drive Restricted; restricted scopes with server-side data need a security assessment. Verification requirements: sensitive and restricted scopes need a demo video of the OAuth flow, a written scope justification, a homepage and privacy policy on a verified domain; restricted scopes add an annual assessment. Unverified apps show a warning screen and are capped at 100 new users in total. Apps Script page: no verification when owner and users share one Workspace domain; most requests are answered within 24 to 72 hours. Marketplace review criterion: the app has passed OAuth verification and uses the narrowest scopes.

Source dates: 2026-01-06 (scopes.ts), 2026-09-03 (Google pages)

Sources:

- <https://raw.githubusercontent.com/googleworkspace/vscode-extension/main/packages/vscode-extension/src/scopes.ts>
- <https://developers.google.com/workspace/docs/api/auth>
- <https://support.google.com/cloud/answer/13464321?hl=en>
- <https://support.google.com/cloud/answer/7454865?hl=en>
- <https://developers.google.com/apps-script/guides/client-verification>
- <https://developers.google.com/workspace/marketplace/about-app-review>

**C17** (high confidence) · Publishing

Public Marketplace listing needs Google review (typically several days) and has no listing fee; private or unlisted listing is immediate but only possible from a Google Workspace account and only for that organization.

Evidence: How-to-publish: public apps are reviewed by Google; private apps are available to the organization immediately; the public/private choice cannot be changed after saving. SDK configuration: a consumer (gmail.com) account can only publish publicly; 'Unlisted' hides the listing from browse and search so users need the direct URL; install setting is 'Individual + Admin' or 'Admin only'. Review page: review typically takes several days. Overview: Google charges no listing fee. Prerequisites: standard Google Cloud project, Marketplace SDK configuration with script ID and version number, store listing with terms of service URL, privacy policy URL, support URL, icons and at least one screenshot. Editor add-on criteria include V8 runtime, menu via onInstall/onOpen, an 'apply to selection only' option if the add-on changes the whole document, confirmation before sensitive actions, UI no wider than 300 px, app name 50 characters or fewer and unique, and functionality not equivalent to what Google products already include.

Source dates: 2026-09-03 to 2026-10-09 (pages last updated)

Sources:

- <https://developers.google.com/workspace/marketplace/how-to-publish>
- <https://developers.google.com/workspace/marketplace/enable-configure-sdk>
- <https://developers.google.com/workspace/marketplace/about-app-review>
- <https://developers.google.com/workspace/marketplace/overview>
- <https://developers.google.com/workspace/marketplace/create-listing>
- <https://developers.google.com/workspace/add-ons/how-tos/publish-add-on-overview>

**C18** (medium confidence) · Publishing

Without the Marketplace there are two distribution routes: sharing the script project for test deployments, or a template document with a bound script; the template route has no central update path.

Evidence: Publish overview: unpublished ('developer') add-ons can be installed for testing and shared by sharing the project. Test deployments: pick a version or latest code plus a test document; the test document URL can be shared with its editors; installable triggers cannot be tested this way. Bound scripts guide: whoever copies the container document becomes owner of the copy and of the copied script. Inference: each copied template carries a frozen script copy, so later fixes do not reach existing copies. Libraries could centralise code, but users need at least view access to the library project and the Marketplace criteria warn against heavy library use for performance.

Source dates: 2026-10-09 to 2026-12-01 (pages last updated)

Sources:

- <https://developers.google.com/workspace/add-ons/how-tos/publish-add-on-overview>
- <https://developers.google.com/workspace/add-ons/how-tos/testing-editor-addons>
- <https://developers.google.com/apps-script/guides/bound>
- <https://developers.google.com/apps-script/guides/libraries>
- <https://developers.google.com/workspace/marketplace/about-app-review>

**C19** (medium confidence, decisive) · Update mechanics

A new add-on version reaches installed users without reinstalling: create a new Apps Script version, change the version number in the Marketplace SDK App Configuration and save.

Evidence: Update page: after changing and testing code, create a new version; for an Editor add-on update the version number on the App Configuration page and select Save, which publishes the new version; users need not reinstall, but must authorize any added scopes, and added scopes need the SDK and consent screen updated plus a new verification request. Versions are immutable snapshots (up to 200 per script). Listing page: manual review is triggered by adding an integration type, adding host products, or editing App Details of the store listing; a version bump is not on that list (so 'no review for code updates' is inferred). Rollback by entering the previous version number is likewise inferred from the mechanism, not documented; a previous version cannot be auto-restored into the editor, only copied by hand. Drafts can be tested by up to 100 draft tester addresses. Unpublishing cuts off existing users. Add-on triggers stop if the developer submits a broken version.

Source dates: 2026-10-09 (update page), 2026-09-15 (listing and deployments)

Sources:

- <https://developers.google.com/workspace/add-ons/how-tos/update-published-add-on>
- <https://developers.google.com/workspace/marketplace/manage-app-listing>
- <https://developers.google.com/apps-script/guides/versions>
- <https://developers.google.com/apps-script/concepts/deployments>
- <https://developers.google.com/workspace/add-ons/concepts/editor-triggers>

**C20** (medium confidence) · Update mechanics

clasp can automate push and version creation from CI, but it is not an official Google product, its default OAuth client ends on 2027-03-01, and the Marketplace version bump remains a manual console step as far as I could find.

Evidence: clasp README: not an officially supported Google product; Apache-2.0. GitHub release v3.5.0 dated 2026-12-03; npm 'latest' is 3.4.1 dated 2026-08-28. Commands: push (always overwrites the whole remote project), create-version, create-deployment, update-deployment. CI: --adc reads application default credentials; the service account section is headed experimental/not working, and service accounts cannot own scripts. The default OAuth client will be disabled on 2027-03-01, so an own Cloud project and client ID are needed. Since 3.x clasp no longer transpiles TypeScript; a bundler such as Rollup is expected. I found no documented API for changing the Editor add-on version number in the Marketplace SDK (one search, not exhaustive).

Source dates: 2026-12-03 (GitHub release), 2026-08-28 (npm)

Sources:

- <https://github.com/google/clasp>
- <https://raw.githubusercontent.com/google/clasp/master/README.md>
- <https://api.github.com/repos/google/clasp/releases?per_page=3>
- <https://registry.npmjs.org/@google/clasp>
- <https://developers.google.com/workspace/add-ons/how-tos/update-published-add-on>

**C21** (medium confidence) · Update mechanics

Bundling pattern data inside the script project is the lowest-friction option; fetching it at run time costs an extra scope and a manifest allowlist, and data updates then ship as normal add-on versions.

Evidence: Server-side fetch: UrlFetchApp requires the script.external_request scope, and the manifest allowlist (urlFetchWhitelist, https prefixes with a path) is required for versioned deployments. Client-side: the HTML service iframe sandbox enables allow-scripts, allow-same-origin, allow-forms, allow-popups, allow-downloads and allow-modals; the only documented network rule is that scripts, stylesheets and XHR must use HTTPS; no content security policy is documented. Inference, untested: the sidebar could fetch patterns from a CORS-enabled HTTPS host without script.external_request, but that adds a third-party host to disclose in the listing. Bundling: V8 executes all script files in one global scope, so large data literals in .gs files are a cost on every run (inference); Google's documented include pattern, HtmlService.createHtmlOutputFromFile(name).getContent(), can read a per-language file on demand. Caches are too small or short-lived for this (100 KB per value and 6 h maximum; 9 KB per property).

Source dates: 2026-09-03 to 2026-10-09 (pages last updated)

Sources:

- <https://developers.google.com/apps-script/reference/url-fetch/url-fetch-app>
- <https://developers.google.com/apps-script/manifest/allowlist-url>
- <https://developers.google.com/apps-script/guides/html/restrictions>
- <https://developers.google.com/apps-script/guides/v8-runtime>
- <https://developers.google.com/apps-script/guides/html/best-practices>
- <https://developers.google.com/apps-script/reference/html/html-output>
- <https://developers.google.com/apps-script/reference/cache/cache>

**C22** (medium confidence) · Engine location

The engine core should be one dependency-free JavaScript bundle: Apps Script V8 has modern syntax and a WebAssembly API, but no ES modules, no TextDecoder, no fetch and no timers.

Evidence: V8 runtime page: modern ECMAScript syntax is supported (no edition is named); ES modules (import/export) are not supported, so code must be bundled into script files or used as an Apps Script library; private class fields and static field declarations cause errors; unavailable APIs include setTimeout/setInterval, TextEncoder/TextDecoder, fetch, Blob, URL, atob/btoa, crypto, performance; promises work but there is no macrotask loop. The page names the WebAssembly API (WebAssembly.instantiate) as the one built-in non-blocking feature. Client side, the sidebar is an ordinary sandboxed browser iframe; google.script.run passes primitives, plain objects and arrays, with 10 concurrent calls. Inference for a 100-page document: pattern lookup is cheap next to reading and writing the document, so server-side execution in one run is simplest; client-side execution adds two round trips for the text but allows a progress display and splitting work over several calls to stay below 6 minutes.

Source dates: 2026-09-03 (pages last updated)

Sources:

- <https://developers.google.com/apps-script/guides/v8-runtime>
- <https://developers.google.com/apps-script/guides/html/restrictions>
- <https://developers.google.com/apps-script/guides/html/communication>
- <https://developers.google.com/apps-script/guides/services/quotas>

**C23** (medium confidence) · Vehicles

Since November 2026 there is also an official Google Docs MCP server through which AI agents can read and update documents and suggestions; it is a further access path, not a hyphenation feature.

Evidence: Docs API release notes: Docs MCP server in developer preview on 2026-07-13, generally available on 2026-11-24 (rollout up to 10 days); OAuth clients must be marked as AI-agent clients since 2026-11-11. The limits page mentions a daily cap of 5,000 requests per project for the MCP server on the standard tier (read through a page summary, not re-checked in raw text). The same release notes show no native hyphenation-related API change, and one web search found no 2026 announcement of automatic hyphenation in Docs.

Source dates: 2026-11-24 (release note entry)

Sources:

- <https://developers.google.com/workspace/docs/release-notes>
- <https://developers.google.com/workspace/docs/api/limits>

### Tables

#### Table 1: Vehicle comparison

| Vehicle | UI | How it reaches the text | Narrowest working scopes | Runtime cap | Review / verification | Mobile | Fit for hyphenation |
|---|---|---|---|---|---|---|---|
| Editor add-on (Apps Script) | Menu + HTML sidebar/dialog | DocumentApp on the open doc | `documents.currentonly` (non-sensitive) + `script.container.ui` | 6 min per run (inferred from quota row labels) | Marketplace review if public; OAuth verification still required for listing, but no sensitive-scope review | Desktop only | Best fit: on-demand "hyphenate / remove", narrow consent |
| Editor add-on + Docs advanced service | Same | REST `batchUpdate` | `documents` (sensitive); currentonly not accepted | 6 min per run; 60 writes/min/user, 600/min/project | Sensitive-scope verification: demo video, justification, verified domain | Desktop only | Atomic writes, revision guard, suggestion mode; heavier consent |
| Workspace add-on (cards) | Card widgets in side panel | REST only, per-file `drive.file` grant | `drive.file` (non-sensitive) | 30 s per callback | Marketplace review if public | Cards work on mobile in Gmail; Docs behaviour not checked | Too short for large docs unless work is moved to an own backend |
| External web app | Own site | REST | `drive.file` (file picked via Picker) or `documents` | Own server; API quotas | OAuth verification for `documents`; 100-user cap while unverified | Yes (own UI) | User must leave Docs; no in-editor entry point |
| Chrome extension | Browser UI | Cannot read canvas; REST only (inferred) | `documents` | API quotas | OAuth verification + Chrome Web Store review | No | No advantage over add-on; Google advises add-ons |
| Command-line tool | Terminal | REST, or offline on exported files | `documents` or `drive.file`; "Testing" status: 100 users, 7-day tokens | API quotas | None for own use in Testing status | n/a | Good for batch use, CI tests of the engine; not for end users |

#### Table 2: Limits with numbers

| Limit | Consumer account | Workspace account | Source |
|---|---|---|---|
| Script runtime per execution | 6 min | 6 min | Apps Script quotas (2026-09-03) |
| Workspace add-on (card) runtime | 30 s | 30 s | Apps Script quotas |
| Custom function runtime | 30 s | 30 s | Apps Script quotas |
| Simple trigger (onOpen) runtime | 30 s | 30 s | Triggers guide |
| Simultaneous executions | 30 per user; 1,000 per script | same | Apps Script quotas |
| Triggers per user per script | 20 | 20 | Apps Script quotas |
| Total trigger runtime | 90 min/day | 6 h/day | Apps Script quotas |
| Add-on time-driven trigger frequency | max once per hour | same | Editor add-on triggers |
| Add-on triggers per type | 1 per user per document | same | Editor add-on triggers |
| UrlFetch calls | 20,000/day | 100,000/day | Apps Script quotas |
| UrlFetch response / POST size | 50 MB per call | 50 MB per call | Apps Script quotas |
| UrlFetch URL length | 2 KB | 2 KB | Apps Script quotas |
| Properties read/write | 50,000/day | 500,000/day | Apps Script quotas |
| Property value size / store size | 9 KB / 500 KB | 9 KB / 500 KB | Apps Script quotas |
| CacheService value / key | 100 KB / 250 characters | same | Cache reference (2026-04-13) |
| CacheService expiry | default 600 s, max 21,600 s (6 h) | same | Cache reference |
| CacheService item cap | 1,000 items | same | Cache reference |
| Translate calls (LanguageApp) | 5,000/day | 20,000/day | Apps Script quotas |
| Script versions | 200 per script | 200 per script | Apps Script quotas |
| Script project size | not documented (about 10 MB in a 2019 community test) | same | Community forum, low confidence |
| google.script.run concurrency | 10 concurrent calls | same | HTML service communication guide |
| Docs API read requests | 3,000/min per project; 300/min per user | same | Docs API limits |
| Docs API write requests | 600/min per project; 60/min per user | same | Docs API limits |
| Requests per `batchUpdate` | no documented cap; one batch = one request | same | Docs API batch guide |
| Document size | 1.02 million characters | same | Drive help |
| Unverified app user cap | 100 new users in total | same | Google Cloud help |
| OAuth "Testing" status | 100 test users; grants expire after 7 days | same | Google Cloud help |
| Draft testers for a listing | 100 addresses | same | Marketplace listing guide |

#### Table 3: Scope classification

| Scope | Class | Usable for | Source |
|---|---|---|---|
| `documents.currentonly` | Non-sensitive | DocumentApp only; not advanced service or REST | Editor add-on scopes page; Workspace VS Code extension source |
| `script.container.ui` | Not classified in the source read | Sidebar and dialogs | Same |
| `script.external_request` | Not classified in the source read | UrlFetchApp (also needs manifest allowlist) | UrlFetchApp reference |
| `documents` | Sensitive | DocumentApp, advanced service, REST | Docs API auth page |
| `drive.file` | Non-sensitive | REST on files opened with the app; per-file grant in card add-ons | Docs API auth page |
| `drive` | Restricted (security assessment) | Everything | Docs API auth page |

#### Table 4: Triggers available for Google Docs

| Trigger | Docs? | Notes |
|---|---|---|
| onOpen (simple) | Yes | 30 s; no authorized services; AuthMode NONE or LIMITED in published add-ons |
| onInstall (simple) | Yes | Usually just calls onOpen |
| onEdit / onSelectionChange | No (Sheets only) | No Docs equivalent |
| Installable open | Yes | May use authorized services |
| Installable edit / change | No (Sheets only) | |
| Time-driven | Yes | In add-ons at most once per hour |

### Open questions

- Insertion speed (blocks the DocumentApp-versus-batchUpdate choice): on a 100-page test document (about 50,000 words, German), time (a) DocumentApp Text.insertText of U+00AD per break point in descending offset order per Text element, for 10,000 / 50,000 / 100,000 insertions, and (b) REST batchUpdate with 1,000 / 5,000 / 20,000 InsertTextRequests per batch. Record seconds, failures, and the batch size at which the request is rejected, since no cap on sub-requests or payload size is documented.
- Does DocumentApp Text.insertText keep the formatting of the preceding character and accept U+00AD unchanged? Documented only for the REST request; our earlier test covered HTML import and documents.get, not DocumentApp writes.
- Undo and version history: does one add-on run become one undo step for the user, or none? How does a run with tens of thousands of insertions appear in version history?
- Suggesting mode: when the user is in suggesting mode, do DocumentApp edits apply directly? Does getText() include pending suggested insertions, and what happens when U+00AD is inserted inside a suggestion?
- Anchors: test matrix with a comment, bookmark, link, named range, footnote reference, smart chip (person, date, file) and an equation, each on a word that receives a soft hyphen. Compare before/after (comment anchors are readable via commentsViewMode since 2026-09-30).
- Does ReplaceAllTextRequest also cover headers, footers and footnotes, or only tab bodies? The reference text does not say.
- Is the 6-minute limit really what applies to an Editor add-on menu item and google.script.run call? Verify with a function that sleeps 60 seconds and then writes to the document.
- How are script.container.ui and script.external_request classified on the OAuth consent screen (non-sensitive expected)? Check in the Cloud console; the source read lists them in neither the sensitive nor the restricted group.
- Do inserted U+00AD characters count toward the 1.02 million character limit and the word count? How do they affect spell check, Ctrl+F search, the outline and table of contents, screen readers, copy-paste and export to DOCX/PDF?
- Is there any API to change the Editor add-on version number in the Marketplace SDK, so releases can be fully automated? Does a pure version bump ever trigger review, and does setting the number back roll users back immediately? None of this is documented.
- Maximum argument and return size for google.script.run, and whether WebAssembly and Web Workers run inside the sidebar iframe (relevant only if the engine runs client-side).
- Does a published add-on's server code re-evaluate every script file on each call, and what does a large bundled pattern table cost in start-up time? Measure with one language versus all languages bundled.
- Native feature check: one search on 2026-12-06 found no announcement of automatic hyphenation in Google Docs for 2026; this was not checked exhaustively against the Docs Editors Help.
- Actual script project size limit: undocumented; the only figure is a 2019 community experiment (about 10 MB).

## 4. Cross-check of the decisive claims

Hinweis: Die Liste „missing“ am Ende dieses Abschnitts nennt, was die Recherche offen ließ. Der
[Plan](../PLAN.md) greift diese Punkte auf. Der Name „Hyphenwise“ wurde am 06.12.2026 auf npm, PyPI,
crates.io und GitHub geprüft (frei); Markenregister und Marketplace sind ungeprüft. Einige Quellen
ließen sich bei der Gegenprüfung nicht öffnen; „nicht widerlegt“ heißt deshalb nicht „alles belegt“.

A fourth agent tried to refute each decisive claim against primary sources it opened itself.

| Claim | Verdict | Correction |
|---|---|---|
| A1 | confirmed | – |
| A2 | partly | The API facts hold: on 2026-12-06 the Docs API documents reference contains 0 occurrences of 'hyphen', 'soft' or 'line break', and 'language' appears only for the DateElement locale; the Apps Script Attribute, Document, Text and Paragraph pages contain 0 occurrences of 'hyphen' and no line or page position method. The stated consequence does not hold. The project's own test record of 2026-12-06 shows that a PDF export reveals where lines end, so a tool can target line ends indirectly. The same record shows Docs breaks at U+00AD without drawing a hyphen, so 'mark every legal break point with U+00AD' gives wrong typesetting inside Docs. |
| A3 | partly | The forum evidence is as described (thread 25614401 of 14 Jan 2020: 140 votes, no reply; 217119289 of 22 May 2023: volunteer says no soft-hyphen support and no add-on, 21 votes; 284759545 of 11 Jul 2024; 58579620 of 12-13 Jul 2020). But 'does not break' and 'untested on the current renderer' are overtaken by the project's own test of 2026-12-06 (PDF export only): in documents created through the API or imported from Word, Docs DOES break at U+00AD but draws NO hyphen at the line end ('Arzneimittelherstellungsver / ordnung', Arial and Times New Roman). In a document created by HTML import it breaks only at spaces, also for real hyphens; cause unknown. So a soft-hyphen-only add-on is not merely unproven: it produces words broken without a hyphen. I saw the page images; they match the record. The on-screen editor view was not tested. |
| A4 | confirmed | – |
| A5 | partly | Core finding reproduced on 2026-12-06 in a browser for 4 of the 16 searches: 'hyphenation' gives 7 results, none hyphenating inside a Doc (Paperback Ready shows '11', described as building a KDP PDF); 'Silbentrennung' 0; 'hyphenate' 0; 'soft hyphen' 1 (Remove Line Breaks, 413 users). Not re-verified: the other 12 searches, and the detail pages of Paperback Ready and Pressetter (update dates, prices, 'does not change the Doc'). Outside the Marketplace nothing was checked: the Chrome Web Store could not be loaded, and a forum post of April 2025 mentions an unpublished private Apps Script that inserts soft hyphens. |
| A8 | confirmed | – |
| B4 | partly | The eight exceptions are confirmed from the file headers: cs GPL 2+, sv and ru LPPL 1.2+, ca and tr LPPL 1.0+, hu MPL 1.1 / GPL 2.0 / LGPL 2.1, ro '[None]', fi 'Patterns may be freely distributed'. The '21 of 29' count could not be checked because the list of 29 was not given. If the list contains them, these are also not permissive: is and sh-latn (LPPL only), sr-cyrl and id (GPL only), ga (GPL 2+), lv (LGPL 2.1 / GPL 2+). Permissive or dual with MIT, as I read them: de-1996, de-1901, de-ch-1901, en-gb, fr, es, nl, pl, sk, lt, et, la, af (MIT), it, da, sl, el-monoton, uk, cy (LPPL or MIT), hr (LPPL or a permissive text), pt (BSD-3), en-us, nb, nn (all-permissive notice), bg (BSD-like), gl (Unlicense), eu (permissive text). Chromium's licence line has no LPPL and no GPL, but it does list LGPL-2.1, MPL-1.1, MPL-2.0 and CC-BY-3.0. Its 52 files do lack pl, fi, tr, ro, ca. The MIT Czechoslovak patterns (Sojka, 2021-07-21) and LPPL 1.3c clause 10 are confirmed; the hyphen.tex file was not opened. |
| B5 | partly | Confirmed: hyph-de-1996.tex header says version 2024-02-28, MIT, source = a wortliste commit; my own parse gives 36,709 patterns; CTAN lists dehyph-exptl 1.0 of 2024-02-28 with LPPL (documentation) and MIT (data). Not verifiable: everything read from repo.or.cz (505,355 entries, last commit 2026-11-04, 16 tags, LICENSE.data, the documentation's statements on 'experimental' and break-incompatible versions), because the site served an anti-bot challenge and I did not go around it. If the two dates are right, the gap is about 2.7 years, not 2.75. |
| B6 | partly | The outputs are reproduced exactly with an independent in-memory Liang implementation on 2026-12-06: Wachstu-be, Ur-instinkt, Staubecken (no break), Druckerzeug-nis, Mu-sikerle-ben, Tal-entwäs-se-rung, An-alpha-bet, Blu-men-topf-er-de, Arz-nei-mit-tel-über-wa-chung; en-us leaves project/record/present unbroken and gives dic-tio-nary, bl-o-gos-phere, de-mo-c-rat; en-gb gives pro-ject, re-cord, dic-tion-ary. Not verified: that five outputs match the 'expected' column of the Trennmuster documentation (source blocked). Seven hand-picked words show the core works; they are not a measured error rate, so 'validates' is too strong for correctness in general. |
| B9 | confirmed | – |
| B10 | confirmed | – |
| B11 | partly | Reproduced on stock files: de-1901 gives no break in Zucker, Drucker, backen, Schiffahrt, Stilleben; hu none in asszonnyal, összeg, hosszú; sv gives tillå-ta, tuggum-mi; nl gives re-ëel, zee-ëend; ca gives pa-ral·-lel (not 'paral·-lel': there is one more break after 'pa') and col·-le-gi. UAX #14 revision 57 (2026-09-01) confirms the spelling-change cases; its Dutch example is geërfde to ge-erfde. One addition changes the weight of this claim: per the project's test of 2026-12-06 Docs draws no hyphen at U+00AD at all, so inside Docs every hyphen, and any spelling change, has to be written by the tool as real text. The U+00AD limitation only matters for an export path (DOCX to LibreOffice or Word). |
| B13 | confirmed | – |
| B14 | partly | The claim is stronger than stated for Chromium: its copy of the German patterns names the source 'dehyphn-x-2017-03-31.pat' (copyright 2013-2017), so Chromium and Android hyphenate German with data from 2017-03-31, seven years older than tex-hyphen's 2024-02-28. Also confirmed: README.chromium dated 2023-01-24, update mechanism 'Static', 52 .hyb files; LibreOffice hyph_de_DE version 2017-01-12 based on dehyphn.tex revision 31 plus a 69,000-word list, LGPL; the blink-dev Intent to Ship of 2020-10-14 (Android and Mac since M55, then Windows/Linux/ChromeOS with the Android dictionaries). Not opened: the Android repository log, the pyphen README (that pyphen uses the LibreOffice German file), and the Apple documentation. |
| C1 | confirmed | – |
| C5 | partly | The trigger facts are confirmed: onEdit and onSelectionChange are spreadsheet-only; for Docs the add-on trigger table lists Open, Install and Time-driven only; add-on time-driven triggers run at most once per hour; one trigger of each type per user per document; simple triggers stop after 30 seconds. The conclusion 'only on demand, on open or hourly' is too strong. An open sidebar is ordinary browser JavaScript and can call the server repeatedly through google.script.run (10 concurrent calls allowed), so near-live re-runs while the sidebar is open are possible. That is my inference from the documented mechanism; no Google page describes it for this purpose, and the daily runtime quotas apply. |
| C7 | partly | The facts about both write paths are confirmed: InsertTextRequest strips U+0000-U+0008, U+000C-U+001F and U+E000-U+F8FF (U+00AD not listed), index is zero-based in UTF-16 code units, style follows the text before the index; a batch is validated first, applied atomically and counts as one request; Google advises descending index order; WriteControl has requiredRevisionId and targetRevisionId. API support for suggestions and comments is recent: the Workspace Updates listing shows it announced on 2026-09-30 (I read the title only). The framing is incomplete: after the project's test the architecture hinges just as much on a third step, measuring line ends from a PDF export and writing real hyphens there. The scope needed for that export is not documented (see missing). |
| C11 | partly | The table rows are confirmed for both account types: script runtime 6 min per execution, custom function 30 sec, 'Google Workspace add-on runtime' 30 sec, 30 simultaneous executions per user and 1,000 per script, simple triggers 30 seconds, 10 concurrent google.script.run calls. Two additions: the 30-second add-on row carries a footnote whose text I could not retrieve, and the page now also states a 2-minute timeout for add-ons that extend Workspace Studio (Gemini Alpha program). That an Editor add-on menu or sidebar call gets the 6 minutes remains a reading of the row labels; no page states it, so it should be measured once. |
| C14 | confirmed | – |
| C15 | confirmed | – |
| C16 | confirmed | – |
| C19 | confirmed | – |

Sources opened for the cross-check:

- <https://issuetracker.google.com/issues/479458081>
- <https://support.google.com/docs/thread/397602226/google-docs-silbentrennung?hl=en>
- <https://support.google.com/docs/thread/391193211/how-to-enable-hypenation?hl=en>
- <https://workspaceupdates.googleblog.com/search?q=hyphenation>
- <https://workspaceupdates.googleblog.com/search/label/Google%20Docs>
- <https://www.giga.de/artikel/google-docs-silbentrennung-so-einfach-gehts--v5x75j6c5w>
- <https://www.heise.de/tipps-tricks/Google-Docs-Silbentrennung-aktivieren-geht-das-9624404.html>
- <local test record: ../evidence/2026-12-06-google-docs-tests.md>
- <https://developers.google.com/workspace/docs/api/reference/rest/v1/documents>
- <https://developers.google.com/apps-script/reference/document/attribute>
- <https://developers.google.com/apps-script/reference/document/document>
- <https://developers.google.com/apps-script/reference/document/text>
- <https://developers.google.com/apps-script/reference/document/paragraph>
- <https://support.google.com/docs/thread/25614401/soft-hyphen-not-working?hl=en>
- <https://support.google.com/docs/thread/217119289/can-docs-use-soft-hyphens?hl=en>
- <https://support.google.com/docs/thread/284759545/hyphenation-at-end-of-line?hl=en>
- <https://support.google.com/docs/thread/58579620/configure-to-wrap-on-zero-width-spaces-em-dashes-and-hyphens?hl=en>
- <https://workspaceupdates.googleblog.com/2021/05/Google-Docs-Canvas-Based-Rendering-Update.html>
- <local image: ../evidence/2026-12-06-docs-pdf-export-seite1.png>
- <local image: ../evidence/2026-12-06-docs-pdf-export-seite2.png>
- <https://support.google.com/docs/answer/179738?hl=en&co=GENIE.Platform%3DDesktop>
- <https://workspace.google.com/marketplace/search/hyphenation>
- <https://workspace.google.com/marketplace/search/Silbentrennung>
- <https://workspace.google.com/marketplace/search/hyphenate>
- <https://workspace.google.com/marketplace/search/soft%20hyphen>
- <https://community.latenode.com/t/implementing-automatic-hyphenation-in-google-docs/9236>
- <https://developers.google.com/workspace/add-ons/concepts/types>
- <https://developers.google.com/apps-script/guides/services/quotas>
- <https://developers.google.com/workspace/docs/api/limits>
- <https://support.google.com/drive/answer/9276408?hl=en>
- <https://raw.githubusercontent.com/hyphenation/tex-hyphen/master/hyph-utf8/tex/generic/hyph-utf8/patterns/tex/hyph-cs.tex>
- <https://raw.githubusercontent.com/hyphenation/tex-hyphen/master/hyph-utf8/tex/generic/hyph-utf8/patterns/tex/hyph-hu.tex>
- <https://raw.githubusercontent.com/hyphenation/tex-hyphen/master/hyph-utf8/tex/generic/hyph-utf8/patterns/tex/hyph-ro.tex>
- <https://raw.githubusercontent.com/hyphenation/tex-hyphen/master/hyph-utf8/tex/generic/hyph-utf8/patterns/tex/hyph-fi.tex>
- <https://raw.githubusercontent.com/hyphenation/tex-hyphen/master/hyph-utf8/tex/generic/hyph-utf8/patterns/tex/hyph-sv.tex>
- <https://raw.githubusercontent.com/hyphenation/tex-hyphen/master/hyph-utf8/tex/generic/hyph-utf8/patterns/tex/hyph-it.tex>
- <https://www.latex-project.org/lppl/lppl-1-3c/>
- <https://raw.githubusercontent.com/typst/hypher/main/NOTICE>
- <https://raw.githubusercontent.com/typst/hypher/main/patterns/hyph-cs-sojka.tex>
- <https://chromium.googlesource.com/chromium/src/+/refs/heads/main/third_party/hyphenation-patterns/README.chromium>
- <https://chromium.googlesource.com/chromium/src/+/refs/heads/main/third_party/hyphenation-patterns/hyb/?format=JSON>
- <https://raw.githubusercontent.com/hyphenation/tex-hyphen/master/hyph-utf8/tex/generic/hyph-utf8/patterns/tex/hyph-de-1996.tex>
- <https://ctan.org/json/2.0/pkg/dehyph-exptl>
- <https://mirrors.ctan.org/language/hyphenation/dehyph-exptl/README>
- <https://raw.githubusercontent.com/hyphenation/tex-hyphen/master/hyph-utf8/tex/generic/hyph-utf8/patterns/tex/hyph-en-us.tex>
- <https://raw.githubusercontent.com/hyphenation/tex-hyphen/master/hyph-utf8/tex/generic/hyph-utf8/patterns/tex/hyph-en-gb.tex>
- <https://registry.npmjs.org/hyphenopoly>
- <https://registry.npmjs.org/hyphen>
- <https://registry.npmjs.org/hypher>
- <https://cdn.jsdelivr.net/npm/hyphen@1.14.1/hyphen.js>
- <https://data.jsdelivr.com/v1/packages/npm/hyphen@1.14.1?structure=flat>
- <https://raw.githubusercontent.com/mnater/Hyphenopoly/master/CHANGELOG.md>
- <https://api.github.com/repos/mnater/Hyphenator>
- <https://api.github.com/repos/mnater/Hyphenopoly>
- <https://api.github.com/repos/bramstein/hypher>
- <https://crates.io/api/v1/crates/hypher>
- <https://crates.io/api/v1/crates/hyphenation>
- <https://pypi.org/pypi/pyphen/json>
- <https://developers.google.com/apps-script/guides/v8-runtime>
- <https://developers.google.com/apps-script/guides/v8-runtime.md.txt>
- <https://justin.poehnelt.com/posts/apps-script-runtime-limitations-wintercg/>
- <https://developers.google.com/apps-script/guides/html/restrictions>
- <https://www.unicode.org/reports/tr14/>
- <https://raw.githubusercontent.com/hunspell/hyphen/master/README.nonstandard>
- <https://www.w3.org/TR/css-text-4/>
- <https://raw.githubusercontent.com/hyphenation/tex-hyphen/master/hyph-utf8/tex/generic/hyph-utf8/patterns/tex/hyph-nl.tex>
- <https://raw.githubusercontent.com/hyphenation/tex-hyphen/master/hyph-utf8/tex/generic/hyph-utf8/patterns/tex/hyph-ca.tex>
- <https://raw.githubusercontent.com/hyphenation/tex-hyphen/master/hyph-utf8/tex/generic/hyph-utf8/patterns/tex/hyph-de-1901.tex>
- <https://data.jsdelivr.com/v1/packages/npm/hyphenopoly@6.1.0?structure=flat>
- <https://raw.githubusercontent.com/typst/hypher/main/README.md>
- <https://raw.githubusercontent.com/LibreOffice/dictionaries/master/de/README_hyph_de.txt>
- <https://chromium.googlesource.com/chromium/src/+/refs/heads/main/third_party/hyphenation-patterns/src/de/hyph-de-1996.lic.txt>
- <https://groups.google.com/a/chromium.org/g/blink-dev/c/sIRXYKA4jGE>
- <https://developers.google.com/apps-script/guides/triggers>
- <https://developers.google.com/workspace/add-ons/concepts/editor-triggers>
- <https://developers.google.com/apps-script/guides/html/communication>
- <https://developers.google.com/workspace/docs/api/reference/rest/v1/documents/request>
- <https://developers.google.com/workspace/docs/api/reference/rest/v1/documents/batchUpdate>
- <https://developers.google.com/workspace/docs/api/how-tos/batch>
- <https://developers.google.com/workspace/docs/api/how-tos/best-practices>
- <https://developers.google.com/workspace/add-ons/concepts/editor-scopes>
- <https://raw.githubusercontent.com/googleworkspace/vscode-extension/main/packages/vscode-extension/src/scopes.ts>
- <https://developers.google.com/workspace/docs/api/auth>
- <https://support.google.com/cloud/answer/7454865?hl=en>
- <https://developers.google.com/apps-script/guides/client-verification>
- <https://developers.google.com/workspace/marketplace/about-app-review>
- <https://developers.google.com/workspace/add-ons/how-tos/update-published-add-on>
- <https://developers.google.com/apps-script/guides/versions>
- <https://developers.google.com/workspace/marketplace/manage-app-listing>

### Gaps named by the cross-check

- DECISIVE, not in any claim: the project's own test record of 2026-12-06 (../evidence/2026-12-06-google-docs-tests.md) shows Docs breaks at U+00AD but draws no hyphen, so the only correct result inside Docs is real hyphens placed exactly at measured line ends. The three researchers' claims still assume a soft-hyphen add-on. The plan must be built on the test, not on claims A2/A3.
- Scope for the PDF export is undocumented: the Apps Script Document page lists getAs('application/pdf') and getBlob() but shows no authorization section for either. Nobody checked whether they work under documents.currentonly. If they need a Drive or the full documents scope, the 'narrow scope, no sensitive-scope review' route (C15/C16) falls away.
- Feasibility of the line-end measurement inside an add-on is untested: the test used pdftotext on a desktop. Apps Script has no PDF text extractor; options are a PDF parser in the sidebar's browser JavaScript, or an external service (document text would leave Google, a privacy and scope issue). Also open: mapping PDF lines back to document indices in tables, footnotes, columns, headers and multiple tabs, and whether several export-and-rewrite passes fit in 6 minutes on a long document.
- Untested cases in the project's test: documents typed in the editor (the normal case), the on-screen editor view (only PDF export was seen), Android and iOS apps, and Microsoft Word opening the export. No source at all covers hyphenation behaviour on mobile.
- Unexplained: documents created by HTML import break only at spaces, even at real hyphens. Cause unknown, and there is no known way to detect such a document other than a trial export. It is unknown how common such documents are (paste, import, converted files).
- Durability of real hyphens: any later edit, font, margin or page change, or a collaborator's edit moves the line ends and leaves hyphens in mid-line (row 7 and paragraph F of the test show this). Missing: how the tool marks its own hyphens so it can remove and redo them (named ranges, a marker character, a stored list), what undo looks like, and the effect on search, spell check, word count, copy-paste, translation and screen readers.
- Alternative not evaluated: keep the Doc clean, insert U+00AD only, and deliver the hyphenated result through DOCX/ODT/PDF export. The test record says the DOCX export keeps all 92 U+00AD and LibreOffice then shows correct hyphens; Word itself was not tested, and the export carries no language or hyphenation switch.
- Where the engine runs is undecided and unmeasured: server-side V8 (no ES modules, timers, TextDecoder, atob; patterns must be parsed on every run) or the sidebar iframe (real browser, could cache). No parse time for 36,709 German patterns in Apps Script was measured, and no Apps Script project or file size limit was found for shipping 1.1 to 1.5 MB of pattern data.
- No measured quality of the engine: correctness rests on about 20 hand-picked words. Missing is an error rate against a reference (for German the Trennmuster word list, about 500,000 entries per the researcher), per language, plus a plan for user exceptions and for compound words in specialist vocabulary.
- Licence question nobody answered: whether compiling LPPL or GPL pattern files into an own packed format counts as a modified or derived work, and what must then ship with it (LPPL clause 6 notices, GPL source offer). Also unanswered: Romanian has no licence at all, and Finnish allows distribution only.
- Sources that could not be read: repo.or.cz (anti-bot challenge), so the German word-list size, its last commit date and the documentation's warning about break-incompatible pattern versions are unverified; the Chrome Web Store (would not load), so browser extensions that hyphenate Docs are unchecked; the Stack Overflow question (bot check; via the public API it has 0 answers).
- Risk nobody named: Google may ship native hyphenation. The feature request 479458081 is open with 18 votes and no Google statement; Workspace Updates shows steady Docs work in 2026 (captions and cross-references on 2026-11-18, Word review without conversion on 2026-11-16). There is no plan for what the tool does on that day (the reusable engine would survive, the Docs layer would not).
- New platform facts not in any claim: the Docs API limits page now lists a Docs MCP server (5,000 requests per day per project on the Standard Tier); the batchUpdate reference now has comment and suggestion requests (announced 2026-09-30); the quotas page lists a 2-minute timeout for add-ons extending Workspace Studio. Whether suggestion mode is usable for hyphen insertion (reviewable, rejectable) was not examined.
- Correction to the 'already established' list: the Ctrl+- conditional-hyphen claim is not in the heise tip of 12.02.2024 (it recommends export to Word or LibreOffice); it comes from giga.de of 03.02.2025, and Google's shortcut list assigns Ctrl+- to 'Zoom out'. The special-characters help page (entering 00AD by Unicode value) was not reopened.
- Name: no collision check was done for any product name (Marketplace, npm, trademark registers, domains). The second working folder is already called 'Hyphenwise'; that name is unchecked.
- Language detection for mixed-language documents has no evaluated solution: the API gives one document-level language only, and no detector was sized or tested. Per-language hyphen minimums (for example right 3 for English) and the stance on pre-reform German, Swiss German and en-GB versus en-US also need a decision.
