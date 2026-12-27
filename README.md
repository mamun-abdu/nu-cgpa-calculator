# NU CGPA Calculator

Offline-first GPA and CGPA calculator for **National University, Bangladesh**, covering 32 official departments across Honours (2013–14 to 2023–24 and 2024–25+ syllabi), CSE 2017–18+, Masters, Preliminary to Masters, and Custom / Degree Pass.

**Live app:** https://mamun-abdu.github.io/nu-cgpa-calculator/

<p align="center">
  <img src="screenshots/08-desktop-dark-statistics-y4.png" width="460" alt="NU CGPA Calculator showing Statistics Honours 4th Year courses in dark mode">
</p>

## What it covers

- **32 official departments & session mapping:** Pick Programme, Department, and Session (`2013–14` through `2025–26`) to load the matching official syllabus and credit weights.
- **Year GPA & Cumulative CGPA:** Compute GPA from course grades or enter known yearly GPAs directly for credit-weighted cumulative CGPA.
- **Paste official NU results:** Paste a marksheet table from `results.nu.ac.bd` to fill grades by course code locally in the browser.
- **Target CGPA & printable transcript:** Work out the GPA needed for a target CGPA (3.00, 3.25, 3.50, 3.75, or custom) and print or save an A4 PDF summary.
- **Offline PWA:** Runs entirely in the browser with no account, no backend, and no data leaving your device.

Course lists and credit totals are checked against NU syllabus files; see [SOURCES.md](SOURCES.md) for references.

## Development & tests

```bash
npm test       # unit, syllabus-total, session-mapping, and result-parser tests
npm run verify # CSP, PWA manifest/SW, fonts, and asset checks
```

## License

MIT. See [LICENSE](LICENSE).
