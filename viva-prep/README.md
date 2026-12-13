# Viva prep booklets

Three short booklets, one per subject. Read the one you need twice, about 40 minutes each,
and you can answer the viva.

| File | Subject |
|---|---|
| `DBMS_Viva_Prep.pdf` | Database Management System (24CSE0209) |
| `Java_Viva_Prep.pdf` | Programming in Java (25CSE0202) |
| `FEE_Viva_Prep.pdf` | Front End Engineering-II (25CSE0203) |

Each booklet has the same shape:

1. The 30-second answer to say first.
2. The simple flowchart of the whole project.
3. The words you must know, one line each.
4. How the subject works, step by step.
5. The numbers to remember.
6. Twelve questions with short answers.
7. Three lines to say if your mind goes blank.
8. The files to open when the teacher says "show me".

The source is the `.md` file next to each PDF. To rebuild all three:

```bash
npm run viva
```

The full formal reports are in `docs/`: `DBMS_Report.pdf`, `Java_Report.pdf` and
`FEE_Report.pdf`.
