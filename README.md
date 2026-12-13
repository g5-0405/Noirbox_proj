# NOIRBOX — Cinema Ticket Booking

### ▶ Live website: <https://noirbox-cinema-g6br4p.freebuff.site>

One project for three subjects: **DBMS**, **Programming in Java** and
**Front End Engineering-II**.

A visitor opens the site, picks a city and a movie, chooses a show, clicks seats on a
seat map, fills a small form and gets a ticket with a booking id. He can open
**My Bookings** to see or cancel it. The same data is stored in **MySQL**, and the
Java program can read and write that data too.

---

## What is inside, in simple words

| I want to see… | Open this folder | Subject |
|---|---|---|
| The website (React) | `Project-1-main/` | Front End Engineering-II (25CSE0203) |
| The database (MySQL) | `database/` | DBMS (24CSE0209) |
| The Java program (JDBC + REST API) | `java-app/` | Programming in Java (25CSE0202) |
| The reports and viva answers | `docs/` | all three |
| A small console-only Java version | `noirbox_basic/` | extra practice |

**The three parts talk to each other.** The website calls the Java REST API, and the
Java API runs SQL on MySQL. So a seat booked on a phone is stored once, in the
database, and every other device sees it.

---

## Quick start (about 5 minutes)

### 1. Database — run once

```bash
mysql -u root -p < database/01_schema.sql
mysql -u root -p < database/02_triggers.sql
mysql -u root -p < database/03_sample_data.sql
mysql -u root -p < database/04_procedures_functions.sql
```

The order matters: the triggers must exist before the sample bookings are inserted.

### 2. Java API — keep this window open

```bat
cd java-app
serve.bat
```

It listens on <http://localhost:8080/api> — check <http://localhost:8080/api/health>.

### 3. Website

```bash
npm run dev
```

Open <http://localhost:5173>.

### 4. Extra: the console version

```bat
cd java-app
run.bat
```

---

## Tests (run these before the viva)

| What | Command | Result on 13 Dec 2026 |
|---|---|---|
| Website tests (Jest + React Testing Library) | `cd Project-1-main` then `npm test` | **20 tests passed** |
| Java tests (plain Java, no library) | `cd java-app` then `run-tests.bat` | **26 tests passed** |
| Website production build | `cd Project-1-main` then `npm run build` | builds in ~1.3 s, one file per page |
| Database check | `database/README.md` → "Quick checks" | 12 tables, 3 views, 3 triggers |

The website tests check the pricing functions, the movie card and the empty state.
The Java tests check seat validation, the JSON writer and the custom exceptions.

---

## The three subjects, one by one

### 1. DBMS — 24CSE0209 (50 marks, 14–18 Dec 2026)

**Folder:** `database/` · **Report:** `docs/DBMS_Report.md`

| What the paper asks | Where it is |
|---|---|
| Case study and users | `DBMS_Report.md` §1–2 |
| E-R diagram with cardinalities | `DBMS_Report.md` §3 |
| E-R to tables, keys, constraints | `DBMS_Report.md` §4, `01_schema.sql` |
| Normalization 1NF, 2NF, 3NF, BCNF | `DBMS_Report.md` §5 |
| Use cases with SQL | `05_use_cases.sql` (17 use cases) |
| Procedures, functions, cursors, triggers, handlers | `04_procedures_functions.sql`, `02_triggers.sql` |
| Transactions, indexing, DCL | `DBMS_Report.md` §8–9 |

- 12 tables, 3 views, 6 indexes, 4 functions, 4 procedures.
- The database guarantees that one seat of one show is never sold twice
  (`UNIQUE(show_id, seat_no)` plus a transaction in `sp_book_ticket`).
- A trigger keeps `seats_available` correct, so the seat count never goes wrong.
- A trigger writes an `audit_log` row for every booking change.

One command to remember for the demo:

```sql
CALL sp_book_ticket(3, 22, 'C1,C2', 'UPI', @id, @total);
SELECT @id, @total;
SELECT seats_available FROM movie_show WHERE show_id = 22;   -- 2 seats less
```

### 2. Programming in Java — 25CSE0202 (25 marks, 14–18 Dec 2026)

**Folder:** `java-app/` · **Report:** `docs/Java_Report.md`

| What the paper asks | Where it is |
|---|---|
| Working application | `run.bat` (console) and `serve.bat` (REST API) |
| Reliability and tests | `test/NoirboxTests.java`, `run-tests.bat` |
| OOP, collections, exceptions | `model/`, `service/`, `exception/` |
| JDBC and SQL | `dao/`, `db/` (`PreparedStatement`, `ResultSet`) |
| Threads | `concurrent/SeatBookingSimulator.java` |
| GitHub, README, setup | this file and `docs/Java_Report.md` |

- One class per job: `model` holds data, `dao` writes SQL, `service` holds rules,
  `api` answers the website, `Main` runs the console menu.
- Every input is checked, so a wrong answer never crashes the program.
- Custom exceptions (`BookingException`, `SeatUnavailableException`) explain a failure
  in words the user can read.

### 3. Front End Engineering-II — 25CSE0203 (40 marks, from 14 Dec 2026)

**Folder:** `Project-1-main/` · **Report:** `docs/FEE_Report.md`

| What the paper asks | Where it is |
|---|---|
| React components and pages | `src/pages/` (8 pages), `src/components/` |
| Routing | `src/App.jsx` (`react-router-dom` v7) |
| State management | `src/context/AppContext.jsx` + local `useState` |
| REST API with loading, empty, error states | `src/api.js`, every page |
| Search, filter, sort | `src/pages/Movies.jsx` |
| Testing | `src/__tests__/` (Jest + React Testing Library) |
| Performance | lazy loading of pages, `useMemo`, `useCallback`, debounce |
| Deployment | live URL above, build in `hosted/` |

---

## Folder map

```
noirbox_proj/
├── Project-1-main/     React website (Vite, Tailwind, React Router)
├── java-app/           Java console app + REST API (JDBC)
├── database/           MySQL schema, triggers, data, procedures, use cases
├── docs/               reports, viva answers, checklist, PDF guide
├── hosted/             public build served on the live URL
└── noirbox_basic/      tiny console-only version (learning aid)
```

---

## Documentation

| File | Use it for |
|---|---|
| `docs/SUBMISSION_CHECKLIST.md` | **Start here.** Each rubric line, its marks, its proof, and a 10-minute demo script |
| `docs/DBMS_Report.md` | DBMS report: ER diagram, schema, normalization, use cases |
| `docs/Java_Report.md` | Java report: objectives, classes, concept table, demo script |
| `docs/FEE_Report.md` | Website report: pages, state, API, tests, performance |
| `docs/screenshots/` | 17 MySQL use-case outputs + 2 website screenshots |
| `docs/DBMS_Report.pdf` | DBMS report, printable A4 (32 pages, Times New Roman) |
| `docs/Java_Report.pdf` | Java report, printable A4 |
| `docs/FEE_Report.pdf` | website report, printable A4 |
| `docs/build_reports_pdf.mjs` | rebuilds all three PDFs (`node docs/build_reports_pdf.mjs`) |
| `docs/Viva_QA.md` | 49 short questions with answers |
| `docs/NOIRBOX_Viva_Guide.pdf` | printable guide (30 A4 pages) |
| `docs/build_pdf.mjs` | rebuilds that PDF (`node docs/build_pdf.mjs`) |

---

## API endpoints

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/health` | server + database check |
| GET | `/api/cities` | city list |
| GET | `/api/movies?status=now-showing` | catalogue with audience rating |
| GET | `/api/movies/{slug}` | one movie with genres and cast |
| GET | `/api/movies/{slug}/reviews` | reviews of a movie |
| GET | `/api/shows?movieId=&date=&city=` | showtimes |
| GET | `/api/shows/{id}` | one show |
| GET | `/api/shows/{id}/seats` | booked seats + prices |
| POST | `/api/bookings` | book seats (email, name, showId, seats, method) |
| GET | `/api/bookings?email=` | my bookings |
| GET | `/api/bookings/{id}` | one booking |
| POST | `/api/bookings/{id}/cancel` | cancel + release seats |
| POST | `/api/reviews` | write a review |
| POST | `/api/reviews/{id}/vote` | mark helpful |
| DELETE | `/api/reviews/{id}?email=` | delete own review |

If two people pick the same seat, the second request gets **HTTP 409** and the site
asks for other seats. Nothing is half-saved.

---

## How the project behaves

- Seat prices: rows A–B premium (×1.55), C–F executive (×1.20), G–J normal (×1.00),
  plus a ₹28 convenience fee per ticket, 136 seats per show.
- Shows exist for today, tomorrow and the day after.
- Reviews, helpful votes and booked seats are shared across devices and refresh
  on their own (about 5 seconds for seats, 10 seconds for reviews).
- Payment is simulated. There is no real gateway.
- The API uses CORS `*` and a demo email login — fine for a college demo, not for
  production.

---

## Keeping the GitHub repo in step

The `post-commit` hook in `.githooks/` pushes every commit to
<https://github.com/g5-1468/Noirbox_proj>. Enable it once per clone:

```bash
git config core.hooksPath .githooks
```

### If you work from a fork

```bash
git remote add upstream https://github.com/g5-1468/Noirbox_proj.git   # once
git fetch upstream
git merge --ff-only upstream/main
git push
```

Or press **Sync fork → Update branch** on your fork's GitHub page.

---

## Text for the GitHub "About" box

Paste this in **Settings → About** (the short description at the top of the repo):

> NOIRBOX — movie ticket booking. React website, Java REST API and MySQL database.
> One project for DBMS, Programming in Java and Front End Engineering-II.

Suggested topics (keywords): `react`, `vite`, `java`, `jdbc`, `mysql`, `dbms`,
`rest-api`, `college-project`, `cinema-booking`, `jest`
