# NU CGPA Calculator

Clean, official-syllabus GPA and CGPA calculator for **National University, Bangladesh** students — Honours (2013–14 to 2023–24 & 2024–25+ new syllabus), Masters, and Preliminary to Masters across **32 departments**, plus **Quick Year-by-Year GPA** and **Custom Courses** for any department.

**Live site:** https://mamun-abdu.github.io/nu-cgpa-calculator/

## Key Features
- **Uncluttered year-by-year tabs**: One academic year on screen at a time, with live sticky CGPA, NU letter grade, Honours Class (**First / Second / Third Class**), and SVG credit progress ring.
- **Old & New Syllabus support**: Switch cleanly between **2013–14 to 2023–24 (Old Syllabus)**, **2024–25+ (New Syllabus)**, **CSE 2017–18+**, **Masters Final**, and **Preliminary to Masters**.
- **Works for every department**: 32 official NU departments verified against NU's syllabus PDFs (see [SOURCES.md](SOURCES.md)), plus **Quick Year-by-Year GPA** and **Custom Courses (Any Department)**.
- **Grade or Marks entry**: Enter letter grades or raw marks (automatically scaled to each paper's exact full marks — 50, 75, or 100, with Bangla digit support).
- **Target CGPA Solver**: Calculates the exact average GPA needed across remaining credits for First Class (3.00), 3.25, 3.50, 3.75, or any custom target.
- **Print Transcript & JSON Backup**: Clean `@media print` academic summary and local JSON export/import. 100% client-side — your grades never leave your browser.

## Development & Verification
```bash
npm test      # 38 unit & official syllabus total-credit tests
npm run verify # Strict CSP, zero inline scripts, security headers & asset checks
npm start     # Local static server on http://localhost:8080
```

## License
MIT
