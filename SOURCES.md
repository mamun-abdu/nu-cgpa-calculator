# Sources

Everything the calculator knows about courses, credits and grading comes from files published by National University, Bangladesh. This page lists those files, what was taken from each, and where we had to make a judgement call.

Checked on 27 November 2026 (Asia/Dhaka).

## Grading and CGPA rules

| What | Source |
|---|---|
| Letter grades and grade points (80% and above = A+ = 4.00, down to below 40% = F = 0.00) | [Hon_consolidated_result_rule.pdf](https://results.nu.ac.bd/Hon_consolidated_result_rule.pdf) on results.nu.ac.bd, and section 12 of the [Honours regulation (revised 2009-10)](https://www.nu.ac.bd/uploads/2017/09/Bachelor-of-Honours-DegreeRevised-Regulation-2009-10.pdf), which says NU follows the UGC uniform grading system |
| GPA = earned points ÷ credits for the year; CGPA = all earned points ÷ all credits | Same two files. The results PDF has a full worked example (93 ÷ 28 = 3.32 ... 464.5 ÷ 128 = 3.63). That example is one of the unit tests. |
| A grade below D earns no credit (F) and no CGPA is shown while an F is outstanding | Results PDF footnote and regulation section 14 |
| Minimum CGPA 2.00 for the degree; 3.75 to 4.00 is awarded "with distinction" | Honours regulation, section 18 |
| Masters and Preliminary to Masters are one-year programmes, each with its own CGPA; MA/MSS/MBA = 32 credits, MSc = 36 credits | [Masters programme regulation](https://www.nu.ac.bd/uploads/2018/01/1The-Masters-Program-Regulation_pub_date_05042016.pdf): course structure tables and section 14 (CGPA) |

The regulations are typed in a legacy Bangla font (Bijoy/SutonnyMJ), so a copy-paste of them looks garbled. The numbers and English terms in them are clear.

## Honours, 2013-14 syllabus (sessions 2013-14 to 2023-24)

NU's [Honours syllabus page](https://www.nu.ac.bd/syllabus-honours.php) lists the 2013-14 syllabus as four all-subject ZIP files of Word documents, one per year. Each department's course table ("Year wise papers and marks distribution") was read from these:

- 1st year: https://www.nu.ac.bd/uploads/Honours%20Syllabus%202013-2014/1st%20Year%20Honours%20Syllabus%202013-2014.zip
- 2nd year: https://www.nu.ac.bd/uploads/Honours%20Syllabus%202013-2014/2nd%20Year%20Honours%20Syllabus%202013-2014.zip
- 3rd year: https://www.nu.ac.bd/uploads/Honours%20Syllabus%202013-2014/3rd%20Year%20Honours%20Syllabus%202013-2014.zip
- 4th year: https://www.nu.ac.bd/uploads/Honours%20Syllabus%202013-2014/4th%20Year%20Honours%20Syllabus%202013-2014.zip

**Verified (all four years): 31 departments.** Accounting, Anthropology, Arabic, Bangla, Biochemistry and Molecular Biology, Botany, Chemistry, Computer Science and Engineering, Economics, English, Environmental Science, Finance and Banking, Geography and Environment, History, Home Economics, Islamic History and Culture, Islamic Studies, Library and Information Science, Management, Marketing, Mathematics, Philosophy, Physics, Political Science, Psychology, Sanskrit, Social Work, Sociology, Soil Science, Statistics, Zoology.

**Manual entry:** Pali (not in the 2013-14 ZIPs).

"Verified" means: every course code, title, marks and credits value is copied from the official table, and the year's credits (and marks, where printed) add up exactly to the table's own "Total" row. The build script refuses any year that doesn't add up. You can rerun it with `npm run build:data`.

That one syllabus covers every session up to 2023-24 because NU's page lists no other Honours syllabus between 2013-14 and 2024-25. An earlier deep check for Statistics confirmed this. For other departments it rests on the same page listing; an unpublished circular could still have changed something.

## Honours, new syllabus (sessions 2024-25 onward)

NU has published 1st-year syllabi (dated 12 Nov 2025) and 2nd-year syllabi (Oct 2026) for most departments. 3rd and 4th year are not out yet, so those years are manual entry for everyone.

A table was added only when it matched the official total exactly. Most were read by the parser. Eleven had merged "or" cells or "any two sets" headings, so they were typed out by hand from the PDF and total-checked the same way (`HAND2024` in `research/tools/build_data.py`). The rest stay as manual entry for now. 26 departments, 40 department-years:

| Department | 1st year | 2nd year |
|---|---|---|
| Accounting | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/BBA_Honours/Accounting_First_Year_Pub_Date_12112025.pdf) | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/honours-second-year-2024%E2%80%932025/Second-Year-Syllabus_Accounting_Session-2024%E2%80%932025.pdf) |
| Anthropology | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/BSS_Honours/Anthropology_First_Year_Pub_Date_12112025.pdf) | manual |
| Arabic | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/BA_Honours/Arabic_First_Year_Pub_Date_12112025.pdf) | manual |
| Bangla | manual | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/honours-second-year-2024%E2%80%932025/Second-Year-Syllabus_Bangla_Session-2024%E2%80%932025.docx) |
| Biochemistry and Molecular Biology | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/BSc_Honours/Biochemistry_and_Molecular_Biology_First_Year_Pub_Date_12112025.pdf) | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/honours-second-year-2024%E2%80%932025/Second-Year-Syllabus_Biochemistry_Session-2024%E2%80%932025.pdf) |
| Botany | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/BSc_Honours/Botany_First_Year_Pub_Date_12112025.pdf) | manual |
| Economics | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/BSS_Honours/Economics_First_Year_Pub_Date_12112025.pdf) | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/honours-second-year-2024%E2%80%932025/Second-Year-Syllabus_Economics_Session-2024%E2%80%932025.pdf) |
| English | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/BA_Honours/English_First_Year_Pub_Date_12112025.pdf) | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/honours-second-year-2024%E2%80%932025/Second-Year-Syllabus_English_Session-2024%E2%80%932025.pdf) |
| Environmental Science | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/BSc_Honours/Environment_Science_First_Year_Pub_Date_12112025.pdf) | manual |
| Finance and Banking | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/BBA_Honours/Finance_and_Banking_First_Year_Pub_Date_12112025.pdf) | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/honours-second-year-2024%E2%80%932025/Second-Year-Syllabus_Finance-and-Banking_Session-2024%E2%80%932025.pdf) |
| History | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/BA_Honours/History_First_Year_Pub_Date_12112025.pdf) | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/honours-second-year-2024%E2%80%932025/Second-Year-Syllabus_History_Session-2024%E2%80%932025.pdf) |
| Home Economics | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/BSc_Honours/Home_Economics_First_Year_Pub_Date_12112025.pdf) | manual |
| Islamic History and Culture | manual | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/honours-second-year-2024%E2%80%932025/honours-second-year-2024%E2%80%932025-Islamic-History-and-Culture.pdf) |
| Islamic Studies | manual | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/honours-second-year-2024%E2%80%932025/honours-second-year-2024%E2%80%932025-Islamic-studies.pdf) |
| Library and Information Science | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/BA_Honours/Library_Science_First_Year_Pub_Date_12112025.pdf) | manual |
| Management | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/BBA_Honours/Management_First_Year_Pub_Date_12112025.pdf) | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/honours-second-year-2024%E2%80%932025/Second-Year-Syllabus_Management_Session-2024%E2%80%932025.pdf) |
| Marketing | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/BBA_Honours/Marketing_First_Year_Pub_Date_12112025.pdf) | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/honours-second-year-2024%E2%80%932025/Second-Year-Syllabus_Marketing_Session-2024%E2%80%932025.pdf) |
| Pali | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/BA_Honours/Pali_First_Year_Pub_Date_12112025.pdf) | manual |
| Philosophy | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/BA_Honours/Philosophy_First_Year_Pub_Date_12112025.pdf) | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/honours-second-year-2024%E2%80%932025/Second-Year-Syllabus_Philosophy_Session-2024%E2%80%932025.pdf) |
| Physics | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/BSc_Honours/Physics_First_Year_Pub_Date_12112025.pdf) | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/honours-second-year-2024%E2%80%932025/Second-Year-Syllabus_Physics_Session-2024%E2%80%932025.pdf) |
| Political Science | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/BSS_Honours/Political_Science_First_Year_Pub_Date_12112025.pdf) | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/honours-second-year-2024%E2%80%932025/honours-second-year-2024%E2%80%932025-Political_Science.pdf) |
| Sanskrit | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/BA_Honours/Sanskrit_First_Year_Pub_Date_12112025.pdf) | manual |
| Sociology | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/BSS_Honours/NU_HONOURS_1ST_YEAR_SOCIOLOGY_SYLLABUS_FINAL_24.11.25.pdf) | manual |
| Soil Science | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/BSc_Honours/Soil_Science_First_Year_Pub_Date_12112025.pdf) | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/honours-second-year-2024%E2%80%932025/Second-Year-Syllabus_Soil_Science_Session-2024%E2%80%932025.pdf) |
| Statistics | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/BSc_Honours/Statistics_First_Year_Pub_Date_12112025.pdf) | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/honours-second-year-2024%E2%80%932025/Second-Year-Syllabus_Statistics_Session-2024%E2%80%932025.pdf) |
| Zoology | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/BSc_Honours/Zoology_First_Year_Pub_Date_12112025.pdf) | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/honours-second-year-2024%E2%80%932025/Second-Year-Syllabus_Zoology_Session-2024%E2%80%932025.pdf) |

Every other department/year in the new syllabus: **manual entry** (the table had "any two of these sets", Group A/B routes, or layout the parser couldn't read safely). No new-syllabus data at all yet for Social Work (1st-year PDF failed to download), Chemistry, Mathematics, Geography and Environment, Psychology, or Computer Science and Engineering.

## Masters (Final), 2013-14 syllabus

Source: https://www.nu.ac.bd/uploads/2018/01/2-Masters-Final-2013-14pub_date_14122015.zip (linked from https://www.nu.ac.bd/syllabus-masters.php). These tables give credits only, no marks.

**Verified: 28 departments.** Accounting, Anthropology, Arabic, Bangla, Biochemistry and Molecular Biology, Computer Science and Engineering, Economics, English, Environmental Science, Finance and Banking, History, Home Economics, Islamic History and Culture, Islamic Studies, Library and Information Science, Management, Marketing, Mathematics, Pali, Philosophy, Physics, Political Science, Psychology, Sanskrit, Social Work, Sociology, Soil Science, Statistics.

**Manual entry:** Botany, Chemistry, Geography and Environment, Zoology. Their tables list practical, thesis and viva rows that add up to more than the official 36 credits, and the files don't say clearly which ones replace which. We did not guess.

**Preliminary to Masters:** manual entry for every department. We did not find an official course list on NU's Masters syllabus page.

## Judgement calls (where the official table needed reading, not just copying)

These are all cases where the table uses merged cells or a heading like "any two". In every case the reading below is the only one that gives the official total.

1. **"A or B or C" allied papers** (most 1st/2nd-year BA and BSS departments): shown as "choose one". Codes are matched to titles in the order they're printed (for example 212009 Introducing Sociology, 212111 Introduction to Social Work, 211909 Introduction to Political Theory). The department part of each code agrees with this order.
2. **Science allied pairs** (Physics, Mathematics, Zoology, Biochemistry and others): a theory paper and its practical are kept together as one choice.
3. **Geography and Environment, 1st and 2nd year:** the table lists Group A (science pairs, "any two") and Group B (social-science papers, "any three"). Both give 12 credits, and the year total needs exactly 12, so the student takes one group. Shown as a choice between the two routes.
4. **Mathematics 4th year:** "Any two of the following" sits above five rows. Only the three theory papers (243713, 243715, 243717) can be the optional ones, because Math Lab and Viva are needed to reach 40 credits.
5. **Zoology 1st and 2nd year:** "Any two of" Botany and "Chemistry or Biochemistry". So Botany is fixed and you choose Chemistry or Biochemistry.
6. **Psychology 1st and 2nd year:** "Any three subjects from the following", where some subjects are themselves "A or B". Shown as pick three, then choose within each.
7. **Islamic History and Culture 2nd year:** the credit cell for 221603 is blank. 4 is the only value that gives the official 24 credits.
8. **History 2nd year (2013-14):** the table prints credits only, so marks are left blank.
9. **Social Work 2nd year:** codes 222111 and 222113 sit beside one merged cell "Introduction to Sociology or Bangladesh Economy". Matched in printed order.
10. **Masters Physics and Biochemistry:** Practical + its viva "or" Thesis + its viva. Shown as one choice; either way the year is 36 credits.
11. **2nd-year English (2013-14 syllabus)** is non-credit: shown, but not in the GPA. In the new syllabus, Functional English is a normal 4-credit course.
12. **New syllabus "any two sets" (Physics 1st/2nd year, Environmental Science 1st year):** each set is a theory paper plus its lab, and you pick two. Two sets give exactly the 12 allied credits the total needs.
13. **Bangla titles in a legacy font:** two new-syllabus PDFs print one Bangla title in the Bijoy font (211009 in English, 211011 in Sanskrit). They're shown as "Bangla Language and Literature (বাংলা ভাষা ও সাহিত্য)" and "History of Bangla Language and Functional Bangla (বাংলা ভাষার ইতিহাস ও ব্যবহারিক বাংলা)", decoded from that font.
14. **Spelling:** shared courses keep one spelling (for example 211501 "History of the Emergence of Independent Bangladesh"). Department-specific titles stay as printed, including NU's own spellings like "Advance Sampling Technique".

## Things we could not verify

- Improvement, retake and promotion rules for each session. The regulation covers them, but the calculator doesn't model them. It simply uses whatever grade you type.
- Whether any department changed courses between 2013-14 and 2023-24 through a circular that isn't on the syllabus page.
- New-syllabus years 3 and 4 (not published), and the new-syllabus tables listed as manual above.
- Masters Preliminary course lists.
