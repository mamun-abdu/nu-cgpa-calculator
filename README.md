# NU CGPA Calculator

A GPA and CGPA calculator for National University, Bangladesh students. It runs in the browser, works offline once opened, and keeps your grades on your own device.

**Open it:** https://nucgpa.pages.dev/ (mirror: https://mamun-abdu.github.io/nu-cgpa-calculator/)

<p align="center">
  <img src="screenshots/desktop.png" width="620" alt="Desktop view with Economics Honours courses, year GPA and cumulative CGPA">
  <img src="screenshots/mobile.png" width="190" alt="Mobile view showing 1st Year GPA, grade dropdowns and one-tap Export">
</p>

## Programmes

- **Honours:** 32 departments, with the 2013–14 and 2024–25 syllabi. 1st year of the 2024–25 syllabus uses the 7-digit codes NU issued on 30 November 2026.
- **Masters** and **Preliminary to Masters** (revised 2021 edition).
- **Degree (Pass):** B.A., B.S.S., B.B.S. and B.Sc., using the credit layout from NU's 2013–14 regulation.
- **Professional:** CSE and ECE with their full course lists, plus editable templates for BBA, B.Ed, MBA and LL.B.

## What you can do

- Pick a grade for each course. On a phone the picker moves on to the next course by itself. Term GPA updates live on the score card, and cumulative CGPA appears once two or more terms are graded.
- Use **Paste Result** to open the official result site, copy your whole page and paste it in. It finds the course codes and grades and opens the right year.
- Use **Quick** if you already know your yearly or semester GPAs.
- See what GPA you need on your remaining credits to reach a target.
- Try out improvement exams and see how much they would move your CGPA.
- Export a PNG result card or print/PDF summary in one tap, for one year or semester or across your full degree. Add your name, roll number or college if you want, or share it straight to another app.
- Open the official syllabus for the year you are viewing. The full source list is under About.
- Install it on your home screen like an app, from the small install button in the header or from the menu.
- Switch between English and Bangla, read the grading rules, or back up your grades from the menu.

Official syllabi are fixed, the same as on your marksheet. Only the templates let you add courses or change credits.

Course lists and credit totals come from NU's own syllabus files. [SOURCES.md](SOURCES.md) lists each one and what couldn't be verified.

This is an unofficial tool. Your NU marksheet is the final word.

**Related:** [StatLab](https://mamun-abdu.github.io/statlab/) ([repository](https://github.com/mamun-abdu/statlab)), an interactive statistics lab for students.

## Running it locally

```bash
npm start      # http://localhost:8080
npm test
npm run verify
```

## License

MIT. See [LICENSE](LICENSE).
