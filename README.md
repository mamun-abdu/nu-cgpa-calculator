# NU CGPA Calculator

A GPA and CGPA calculator for National University, Bangladesh students, for every department I could check. You pick your programme, department and year, and the official courses and credits load on their own. Then you add your grades and watch your GPA and CGPA update.

It grew out of my Statistics-only calculator ([nu-stats-cgpa-calculator](https://github.com/mamun-abdu/nu-stats-cgpa-calculator)). This one does the same job for every department.

![Physics 1st year on a phone](screenshots/02-mobile-physics-y1.png)

## What it does

- **Honours (4 years), Masters, and Preliminary to Masters.**
- **Official course lists for 31 Honours departments** on the 2013-14 syllabus (sessions 2013-14 to 2023-24), plus CSE's own 2017-18 syllabus for sessions 2017-18 onward.
- **The new syllabus (2024-25 onward)** for the 1st and 2nd year tables that match NU's official totals: 31 departments so far. NU hasn't published 3rd and 4th year yet, so those are manual entry.
- **Masters for 31 departments and Preliminary to Masters for 30**, including the "General or Thesis group" choice where a department has one.
- **Optional papers and "choose one" allied subjects** work the way the syllabus says. If your year is "any two of these three", you tap your two, and the credits still come out right.
- **Grades or marks.** Grades are the default, since that's what your marksheet shows. You can turn on marks in Extras. A mark is turned into a grade using that paper's own full marks (so 40 out of 50 counts as 80%, an A+).
- **Know your GPA but not every grade?** Type the year's GPA in the result table and it still counts toward your CGPA.
- **Target CGPA helper** (in Extras): tells you the GPA you need in the credits you have left.
- **Dark mode, works on phones, prints a clean result sheet.**
- **Saves in your browser.** Nothing gets uploaded anywhere. No account, no tracking.

If a department or year isn't in the official data yet, it says **Manual entry** and gives you empty rows to fill in from your marksheet. I didn't guess course codes or credits. If I couldn't confirm them from NU's own files, I left them out.

## How the maths works

It does what NU's [own worked example](https://results.nu.ac.bd/Hon_consolidated_result_rule.pdf) does:

- grade point × credits = earned points for each course
- **year GPA** = earned points ÷ credits for that year
- **CGPA** = all earned points ÷ all credits. It is *not* the average of the four yearly GPAs. Those two can differ, because the years have different credits.

| Marks | Grade | Point |
|---|---|---|
| 80 and above | A+ | 4.00 |
| 75–79 | A | 3.75 |
| 70–74 | A- | 3.50 |
| 65–69 | B+ | 3.25 |
| 60–64 | B | 3.00 |
| 55–59 | B- | 2.75 |
| 50–54 | C+ | 2.50 |
| 45–49 | C | 2.25 |
| 40–44 | D | 2.00 |
| below 40 | F | 0.00 |

A couple of NU rules show up as notes in the app. NU doesn't give a CGPA while you have an F. You need at least 2.00 for the degree, and 3.75 or more in Honours is a first with distinction.

## Where the course data comes from

Every course list is copied from the syllabus files on nu.ac.bd, and every year is checked against the official "Total" row in that file. The build script refuses to write a year that doesn't add up. [SOURCES.md](SOURCES.md) lists each file, which departments are verified, and the few places where the table needed interpreting (merged cells, "any two" headings).

Your official marksheet is always final. This is a personal project, not an NU tool.

## Run it

It's a static site with no build step and no dependencies.

```bash
npm start          # serves the folder at http://localhost:8080
npm test           # unit tests for the maths and the course data (Node 18+)
```

You can also just open `index.html` in a browser.

To rebuild the course data from the official files (needs Python 3, python-docx, LibreOffice and poppler):

```bash
bash research/tools/fetch.sh     # downloads the NU syllabus files into research/
npm run build:data               # writes js/syllabus.js and checks every total
```

## Project layout

```
index.html            the whole app (one page)
css/style.css         styles, light and dark, print
js/calc.js            GPA/CGPA maths, no DOM, tested in Node
js/syllabus.js        generated course data, do not edit by hand
js/app.js             the UI
test/                 node:test unit tests
research/tools/       scripts that read NU's files and build syllabus.js
screenshots/          screenshots used in this README
```

## Adding a department or a new year

When NU publishes a new syllabus PDF (3rd year of the new syllabus, for example), add the file to `research/tools/parse_2024.py`, map it in `FILE2024` inside `build_data.py`, and run `npm run build:data`. If the parser can't read the table cleanly, write the year out by hand in `build_data.py` like the existing overrides. The total check will tell you if anything is off.

Corrections are very welcome. If your marksheet shows a different course or credit than the app, open an issue with the code and a photo or link of the syllabus page.

## Licence

MIT
