# Changelog

## 4.6.2

- Department and programme names now appear in Bangla in Bangla mode. Course titles remain in English.
- The app name is shown as NU CGPA in both languages.
- The score card bar now shows the score out of 4.00, with Bangla digits in Bangla mode.
- Displayed course titles no longer have double spaces or stray spaces before hyphens.
- Reduced the bundled font files from 215 KB to 139 KB.
- Bumped offline service worker cache to nu-cgpa-v4.6.2.

## 4.6.1

- Sample grades are offered only while a term is empty, and can be undone. Before, they replaced grades already entered.
- "Fill from my grades" on the Quick tab no longer clears your rows when there are no course grades. Clearing Quick rows can be undone.
- The planner now says a target has been achieved when no credits remain, and marks the selected target.
- Keyboard focus stays in place after switching tabs, years or modes. On desktop, Tab reaches the main content before the score card.
- Screen readers hear the final GPA once instead of every step of the count-up, and grade buttons announce the chosen grade.
- Buttons, chips and toggles are at least 44px tall.
- The course list no longer jumps when the score card collapses on scroll.
- The service worker leaves other sites' caches on the same domain alone.
- Tidied English and Bangla wording and spacing.
- Bumped offline service worker cache to nu-cgpa-v4.6.1.

## 4.6.0

- Calmer layout: fewer boxes around the header, department picker and year tabs, with clearer headings and numerals in English and Bangla.
- The score card has more depth, tilts slightly under the pointer or a tap, and counts up to the new GPA. On desktop the cumulative CGPA leads. All motion is off when reduced motion is set.
- Replaced the install banner with a small install button in the header. The menu entry and the iPhone steps are unchanged.
- The first-visit guide shows one step at a time on phones, and departments sit in two columns on wider screens.
- The official result link now lives inside Paste Result.
- Redrew the logo and updated the icons, the share image and the mark on exported cards.
- Bumped offline service worker cache to nu-cgpa-v4.6.0.

## 4.5.0

- Updated 1st-year course codes in the 2024–25 Honours syllabus to NU's 7-digit list of 30 November 2026 (30 departments). Grades already saved move to the new codes.
- Added nine 2024–25 course lists: 1st year Bangla, Islamic History and Culture, Islamic Studies; 2nd year Anthropology, Arabic, Library and Information Science, Sanskrit, Botany, Home Economics.
- Preliminary to Masters now follows the revised syllabus NU published in March 2021. Business subjects total 36 credits.
- Each year links to its official syllabus, and About lists every source.
- Added an Open official result button with a hint on copying the page into Paste Result.
- On phones, grades are picked from a bottom sheet that advances to the next course. Sheets can be dragged closed, the header shrinks on scroll, and tabs slide in.
- Added an install prompt (with steps for iPhone and iPad), a short three-step guide for first visits, clearer empty states and a new logo.
- Results show the working behind the GPA and the credits earned. Exports accept optional student details and support sharing where the browser allows it.
- Fixed manual-entry years starting with too few rows.
- Bumped offline service worker cache to nu-cgpa-v4.5.0.

## 4.3.1

- First visit: the programme, department and syllabus picker opens inline with a short hint, then stays collapsed after Done, a department choice, or the first grade.
- Added a Paste Result button (পেস্ট করুন) beside Reset above the course list. It opens the existing full-page paste sheet.
- Added a one-tap বাংলা / EN button beside Menu, kept in sync with the language choice in the menu.
- Bumped offline service worker cache to nu-cgpa-v4.3.1.

## 4.3.0

- Single-term accuracy: when only one year or semester has grades, the app shows only that term's GPA and hides Cumulative CGPA until two or more terms are graded.
- Added a one-tap Export button right in the mobile live GPA bar on the Grades tab, jumping straight to Result for the current term.
- Refined tab names (Grades, Quick, Planner, Result / গ্রেড, কুইক, প্ল্যানার, রেজাল্ট) and tightened English and Bangla wording across headings, rules, and planner messages.
- Improved cross-device responsiveness: safe-area insets for notches and gesture bars, 16px mobile inputs to prevent iOS Safari auto-zoom, touch-action polish, and a dedicated tablet layout (768px–1023px) with topbar tabs and inline export actions.
- Bumped offline service worker cache to nu-cgpa-v4.3.0.

## 4.2.0

- Redesigned the palette to a clean cool-alabaster and white layout with deep editorial ink-navy and cobalt accents, plus a calm midnight-slate dark mode.
- Replaced Hind Siliguri with locally bundled SolaimanLipi (body/UI) and Tiro Bangla (headings) in woff2 for authentic Bangladeshi editorial Bangla typography offline.
- Upgraded single-year and single-semester Result previews, 2× retina PNG Result Cards, and Print/PDF sheets to list every graded course with code, name, credits, colour-coded letter grade, and grade point alongside the term GPA and cumulative CGPA.
- Bumped offline service worker cache to v4.2.0 and updated PWA icon and theme colours.

## 4.1.0

- Four tabs now. Rules, About, language, theme and backups moved into a menu.
- Each course has one colour-coded grade dropdown instead of a row of ten buttons.
- Official syllabi are fixed lists and take grades only. Custom courses stay on the editable templates.
- The selected year's GPA and the cumulative CGPA sit side by side.
- The Result tab can show and export a single year or semester.
- Paste result reads a whole copied results.nu.ac.bd page and jumps to the matching year.
- Two syllabus choices replace the long session list.
- Bangla uses full Hind Siliguri weights.
- Reset button with undo.
- Result card and print view carry the site address and a disclaimer.

## 4.0.0

- New app layout: bottom tabs on phones, a top bar and a fixed CGPA panel on desktop.
- Grades are picked with one tap instead of a dropdown.
- Added Degree (Pass) and professional programmes (BBA, CSE, ECE, B.Ed, MBA, LL.B).
- Quick CGPA is now its own tab and accepts GPAs or letter grades.
- The target planner takes any CGPA and credit values you type.
- The improvement simulator follows NU's rules: F, D and C only, F capped at B+, two courses a year.
- Custom courses can be added to any year or semester.
- Rules tab now covers promotion, improvement and degree requirements.
- Fixed Preliminary to Masters showing manual entry instead of its course list.
- New result card and a print summary that lists every graded course.

## 3.1.0

- Bangla and English interface, retake simulator, shareable result card.
