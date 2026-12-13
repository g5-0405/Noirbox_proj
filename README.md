# NOIRBOX — Online Movie Ticket Booking System

**Live website:** <https://noirbox-cinema-g6br4p.freebuff.site>

**Team**

| # | Name | Roll number |
|---|---|---|
| 1 | Devansh | 2510991468 |
| 2 | Ruhaan | 2510990135 |
| 3 | Bhavesh | 2510990436 |
| 4 | Keshav Gupta | 2510990405 |

B.E. CSE, Semester III, Batch 2025 — Chitkara University Institute of Engineering and
Technology, Punjab.

This one project is submitted for three subjects:

| Subject | Code | Part of the project |
|---|---|---|
| Database Management System | 24CSE0209 | `database/` — MySQL schema, use cases, stored programs |
| Programming in Java | 25CSE0202 | `java-app/` — JDBC application, console menu and REST API |
| Front End Engineering-II | 25CSE0203 | `Project-1-main/` — React website |

---

## 1. What the project does

NOIRBOX is a cinema ticket booking system. A visitor opens the website, picks a city,
sees the movies running there, opens a movie, chooses a theatre and a show time, and
picks seats on a seat map. The site shows the price of every seat and the total bill.
The visitor enters a name and an email, pays with a demo payment method, and gets a
ticket with a booking id. The booking is saved in MySQL, so it survives a page
refresh and shows up on any other device. The visitor can open **My Bookings** to see
the ticket or cancel it, and can write a review with a rating and tags after the film.
The site then shows an audience verdict for that movie.

The project has three layers, and each layer is the work of one subject:

```
React website  --HTTP/JSON-->  Java REST API  --JDBC/SQL-->  MySQL database
(25CSE0203)                    (25CSE0202)                   (24CSE0209)
```

- The **website** draws the pages, keeps the screen state, and calls the API.
- The **Java program** holds the business rules: seat prices, seat clash checks,
  booking and cancellation, reports. It also runs as a console menu.
- The **database** stores the data and enforces the rules that must never break:
  one seat of one show is sold only once, seat counts stay correct, and every change
  is written to an audit log.

Because all three layers use the same database, a seat booked on one phone turns
occupied on every other device within about five seconds.

---

## 2. Part 1 — Database Management System (24CSE0209)

**Folder:** `database/` · **Report:** `docs/DBMS_Report.md` and `docs/DBMS_Report.pdf`

### 2.1 Case study

A cinema chain runs theatres in several cities. Each theatre has screens. A movie runs
in many theatres, and one theatre runs many movies. A show is one movie in one theatre
on one date and time. A customer books one or more seats of a show and pays one amount.
A customer may also review a movie once, and other customers mark a review helpful.

Users of the system: the **customer** (browse, book, cancel, review), the **box
office staff** (see bookings of a show, cancel a booking), the **manager** (revenue and
occupancy reports), and the **database administrator** (creates users, grants rights,
checks the audit log).

### 2.2 Tables, keys and relationships

The schema has 12 tables, 3 views and 6 indexes.

| Table | What it stores | Key |
|---|---|---|
| `city` | city name and state | `city_id` |
| `theatre` | theatre name, address, screens | `theatre_id`, FK `city_id` |
| `movie` | title, language, certificate, duration, release date, status, poster, base price | `movie_id`, unique `slug` |
| `movie_genre` | genres of a movie | (`movie_id`, `genre`) |
| `movie_cast` | actor name, role, lead flag | (`movie_id`, `person_name`) |
| `movie_show` | one screening: date, time, format, price, seats left | `show_id`, FK `movie_id`, FK `theatre_id` |
| `app_user` | customer name, email, phone, city | `user_id`, unique `email` |
| `booking` | one purchase: user, show, time, amount, payment method, status | `booking_id`, FK `user_id`, FK `show_id` |
| `booking_seat` | one seat of one booking, with its price | (`booking_id`, `seat_no`), unique (`show_id`, `seat_no`) |
| `review` | rating 1–5, comment, helpful votes | `review_id`, FK `movie_id`, FK `user_id` |
| `review_tag` | tags of a review, such as "Story" or "Music" | (`review_id`, `tag`) |
| `audit_log` | who changed what and when | `log_id` |

Relationships: city 1 : N theatre, theatre 1 : N show, movie 1 : N show,
user 1 : N booking, show 1 : N booking, booking 1 : N booking_seat,
movie 1 : N review, user 1 : N review, review 1 : N review_tag.

The unique key `(show_id, seat_no)` on `booking_seat` is the rule that stops double
booking at the table level. Foreign keys use `ON DELETE CASCADE` or `RESTRICT` as the
case needs, and `CHECK` constraints keep ratings between 1 and 5 and prices above zero.

### 2.3 Normalization

The tables are in BCNF. Each table has one job, every non-key column depends on the
whole key, and no table stores a value that another table already owns. For example,
the seat price is not copied into `booking`; it is read from `booking_seat`, and the
price of a seat is computed by `fn_seat_price` from the show price and the seat row.
Section 5 of the report shows the functional dependencies and the decomposition of a
sample un-normalized relation into 1NF, 2NF, 3NF and BCNF.

### 2.4 Use cases

`database/05_use_cases.sql` holds 17 use cases. Each one starts with a comment that
states the problem in one line, then gives the SQL, and the report shows the real
output of each one as a screenshot.

| # | Use case | SQL concept shown |
|---|---|---|
| UC1 | Movies that are currently showing | `SELECT`, `WHERE`, `ORDER BY` |
| UC2 | Screenings of one movie in a city on a date | joins, `CURDATE()` |
| UC3 | Booked seats of a show and seat price by category | join, scalar function |
| UC4 | Book a ticket | stored procedure, transaction |
| UC5 | Cancel a booking and release the seats | stored procedure, `UPDATE` |
| UC6 | Audience verdict: average rating and recommend % | `AVG`, `GROUP BY`, function |
| UC7 | Revenue and booking count per theatre | join, `SUM`, `GROUP BY`, `HAVING` |
| UC8 | Movies rated above the overall average | nested sub-query |
| UC9 | Customers who booked or reviewed | `UNION` |
| UC10 | Shows with no booking yet | `NOT EXISTS`, correlated sub-query |
| UC11 | Views and their output | views |
| UC12 | One booking with all its seats | join, `GROUP_CONCAT` |
| UC13 | Manual transaction with `COMMIT` / `ROLLBACK` | transactions, error 1062 |
| UC14 | Cursor reports | cursors, `LOOP`, handlers |
| UC15 | Limited application user | `CREATE USER`, `GRANT`, `REVOKE` |
| UC16 | Trigger evidence | triggers, audit log |
| UC17 | Index check | `EXPLAIN`, index use |

### 2.5 Stored programs

| Object | Name | What it does |
|---|---|---|
| Function | `fn_seat_category` | turns a seat number into Premium, Executive or Normal |
| Function | `fn_seat_price` | price of one seat of one show |
| Function | `fn_recommend_percent` | share of reviews that recommend a movie |
| Function | `fn_loyalty_points` | points a customer earned from paid bookings |
| Procedure | `sp_book_ticket` | checks the seats, inserts the booking and the seats, updates the seat count, all in one transaction |
| Procedure | `sp_cancel_booking` | marks the booking cancelled and frees the seats |
| Procedure | `sp_theatre_report` | revenue and occupancy of every theatre in a city |
| Procedure | `sp_movie_show_report` | every show of a movie with seats sold and money earned |
| Trigger | `trg_booking_seat_after_insert` | lowers `seats_available` and writes the audit row |
| Trigger | `trg_booking_seat_after_delete` | raises `seats_available` again on cancel |
| Trigger | `trg_review_before_insert` | trims the comment and blocks a rating outside 1–5 |

The procedures use `DECLARE ... HANDLER` for errors, `SIGNAL` for business errors
(such as "seat already booked"), and cursors with `LOOP` in the report procedures.

### 2.6 Transactions, indexing and security

- `sp_book_ticket` runs `START TRANSACTION`, locks the show row with
  `SELECT ... FOR UPDATE`, inserts the booking and the seats, and commits. If any seat
  is taken, it rolls back and nothing is saved. This keeps the ACID properties.
- UC13 shows the same idea by hand: a duplicate seat insert fails with error 1062, the
  transaction rolls back, and the row count stays the same.
- Six indexes cover the queries the site runs most: shows by movie and date, shows by
  theatre, bookings by user, bookings by show, reviews by movie, movies by status.
  UC17 shows `EXPLAIN` using `idx_show_movie_date`.
- UC15 creates `noirbox_app` with only `SELECT, INSERT, UPDATE` on the tables it needs,
  shows the grant, revokes one right, and drops the user at the end.

### 2.7 How to create the database

```bash
mysql -u root -p < database/01_schema.sql
mysql -u root -p < database/02_triggers.sql
mysql -u root -p < database/03_sample_data.sql
mysql -u root -p < database/04_procedures_functions.sql
mysql -u root -p < database/05_use_cases.sql      # optional: runs all 17 use cases
```

The order matters: the triggers must exist before the sample bookings are inserted.
`01_schema.sql` starts with `DROP DATABASE IF EXISTS noirbox_db`, so it always builds a
clean database. The sample data creates 12 movies, 309 shows for three days, 3 bookings
and 6 seats.

---

## 3. Part 2 — Programming in Java (25CSE0202)

**Folder:** `java-app/` · **Report:** `docs/Java_Report.md` and `docs/Java_Report.pdf`

### 3.1 What the Java program does

The Java program is the server side of NOIRBOX. It does the same work as the website,
but in Java, and it stores everything in MySQL through JDBC:

1. Log in with an email.
2. Browse the movie catalogue.
3. Pick a show by movie, city and date.
4. See the seat map with prices.
5. Book seats and get a booking id and a total.
6. See my bookings and cancel one.
7. Print reports: revenue per theatre, seats sold per show, top movies.

It runs in two ways from the same classes:

- `run.bat` starts the **console menu** (`noirbox.Main`), which is the version used for
  the demonstration.
- `serve.bat` starts the **REST API** (`noirbox.api.ApiMain`) on port 8080, which is the
  version the React website calls.

### 3.2 Package structure

| Package | Classes | Job |
|---|---|---|
| `noirbox.model` | `Movie`, `Show`, `Booking`, `City`, `Review`, `User` | plain data objects with private fields and getters |
| `noirbox.dao` | `MovieDAO`, `ShowDAO`, `BookingDAO`, `CityDAO`, `ReviewDAO` | all SQL, one class per table group |
| `noirbox.db` | `DBConnection`, `JdbcHelper`, `DataAccessException` | one shared connection, `PreparedStatement` helpers, checked error |
| `noirbox.service` | `BookingService`, `ReportService`, `StoredProcedureService` | business rules, seat checks, totals, reports |
| `noirbox.exception` | `BookingException`, `SeatUnavailableException` | custom checked exceptions with readable messages |
| `noirbox.api` | `ApiMain`, `ApiServer`, `Json` | HTTP server, routing, JSON writer |
| `noirbox.concurrent` | `SeatBookingSimulator` | many threads try to book the same seat |
| `noirbox.util` | `InputUtil` | safe reading of numbers and text from the console |
| `noirbox` | `Main` | console menu that ties everything together |

### 3.3 Java concepts used, and where

| Concept | Where it is used |
|---|---|
| Classes, objects, constructors, `this` | every class in `model/` |
| Encapsulation | private fields with public getters and setters |
| Inheritance and abstraction | `DataAccessException` extends `RuntimeException`; `BookingException` and `SeatUnavailableException` extend `Exception` |
| Interfaces and polymorphism | `Runnable` in the simulator; service classes used through their public methods |
| `static` members | `DBConnection.getConnection()`, `Json.escape()` |
| Collections | `ArrayList` for lists, `HashMap` for lookups, `TreeMap` for sorted reports, `Comparator` in `ReportService` |
| Generics | `List<Movie>`, `Map<String, Integer>` |
| Exceptions | `try`, `catch`, `finally`, multi-catch, `throw`, `throws`, custom exceptions |
| JDBC | `DriverManager`, `Connection`, `PreparedStatement`, `ResultSet`, `CallableStatement` for the procedures |
| Threads | `SeatBookingSimulator` starts many threads with `ExecutorService`, uses `synchronized` and shows the race on one seat |
| Lambda and Stream API | `filter`, `map`, `sorted`, `collect` in `Main`, `ReportService`, `ApiServer` |
| Input validation | `InputUtil` and checks in `BookingService`; a wrong answer never crashes the program |

### 3.4 Reliability and tests

`java-app/test/noirbox/test/NoirboxTests.java` is a small test suite with no external
library. It checks seat validation, seat price rules, the JSON writer, the custom
exceptions, the booking total and the input checks. Run it with `run-tests.bat`
(Windows) or `run-tests.sh`. Result on 13 Dec 2026: **26 checks passed, 0 failed**.

The program also handles the real failure cases: a seat already booked, a show id that
does not exist, a wrong email, a database that is down, and a bad number typed at the
console. Each one prints a clear message instead of a stack trace.

### 3.5 How to run

```bat
cd java-app
run.bat            :: compile and start the console menu
serve.bat          :: compile and start the REST API on http://localhost:8080/api
run-tests.bat      :: compile and run the test suite
```

The database must exist first (section 2.7). The database URL, user and password are
read from `java-app/config/db.properties`.

---

## 4. Part 3 — Front End Engineering-II (25CSE0203)

**Folder:** `Project-1-main/` · **Report:** `docs/FEE_Report.md` and `docs/FEE_Report.pdf`

### 4.1 Pages and the user journey

The site has 8 pages. A visitor moves through them in this order:

| Page | File | What the visitor does there |
|---|---|---|
| Home | `src/pages/Home.jsx` | sees the hero, now-showing movies and the city picker |
| Movies | `src/pages/Movies.jsx` | searches, filters and sorts the catalogue |
| Movie details | `src/pages/MovieDetails.jsx` | reads the story, cast, genres and reviews, writes a review |
| Showtimes | `src/pages/Showtimes.jsx` | picks a date, a theatre and a show time |
| Seat selection | `src/pages/SeatSelection.jsx` | picks seats on the seat map and sees the bill |
| Checkout | `src/pages/Checkout.jsx` | enters name and email, picks a payment method |
| Confirmation | `src/pages/Confirmation.jsx` | sees the ticket with the booking id |
| My bookings | `src/pages/MyBookings.jsx` | finds a booking by email, opens or cancels it |

### 4.2 Routing

`src/App.jsx` uses `react-router-dom` v7. Routes are nested inside one `Layout`
(navbar + footer), so the top bar never re-mounts. Each page is loaded with
`React.lazy` and wrapped in `Suspense`, so the browser downloads only the page it
needs. An unknown URL goes back to `/`.

### 4.3 State management

- `src/context/AppContext.jsx` holds the global state: selected city, logged-in email,
  and the list of bookings. It is built with `useState` and `useMemo`, and every page
  reads it through `useApp()`.
- Each page keeps its own local state for forms, filters and the selected seats.
- `src/utils/storage.js` keeps the last city and email in `localStorage`, so a refresh
  does not lose them.

### 4.4 REST API integration

`src/api.js` is the only place that talks to the server. It wraps `fetch`, adds the
base URL, turns a failed request into a readable error, and returns JSON. Every page
that loads data shows four states: **loading** (skeleton or spinner), **success**,
**empty** (a friendly message with a button) and **error** (a message and a retry
button). `src/hooks/usePolling.js` refreshes the seat map every 5 seconds and the
reviews every 10 seconds, so two devices stay in step.

The API has 15 endpoints: health, cities, movies, one movie, reviews of a movie,
shows, one show, seats of a show, create booking, my bookings, one booking, cancel
booking, write review, vote a review helpful, delete own review. If two visitors pick
the same seat, the second request gets **HTTP 409** and the page asks for other seats.

### 4.5 Forms, search, filter and sort

- Checkout uses controlled inputs and checks them before it sends anything: the
  visitor must be logged in, a UPI id must contain `@`, and a card number must have 16
  digits. A wrong value shows a red message and no request is sent.
- The review form checks the rating (1 to 5) and the comment length before it posts.
- The Movies page has a search box, three filters (genre, language, rating) and a sort
  menu (popularity, rating, release date, title, price). The filter runs inside
  `useMemo`, so typing does not re-sort the whole list on every key press.

### 4.6 Styling and responsiveness

Tailwind CSS v4 with a dark cinema theme: gold accents, serif headings, poster cards
with a gradient, and a seat map drawn with CSS grid. The layout is mobile-first: one
column on a phone, two on a tablet, four on a desktop. The navbar collapses, the seat
map scrolls sideways, and the booking summary moves under the seats on a small screen.

### 4.7 Testing, performance and deployment

- **Tests:** `src/__tests__/` uses Jest and React Testing Library. Three suites, 20
  tests: the price and total functions (`bookingUtils`), the movie card (title, rating,
  price, click), and the empty state (message and button). Run with `npm test`.
- **Performance:** lazy loading and code splitting per page, `useMemo` for filtered
  lists and totals, `useCallback` for handlers passed to children, and images with a
  fixed size so the page does not jump.
- **Build:** `npm run build` makes one file per page in about 1.3 seconds.
- **Deployment:** the production build is served at
  <https://noirbox-cinema-g6br4p.freebuff.site>. The API base URL comes from an
  environment variable, so the same build works on a laptop and on the live site.

### 4.8 How to run

```bash
npm run dev            # from the project root: starts Vite on http://localhost:5173
cd Project-1-main && npm test
cd Project-1-main && npm run build
```

The Java API must be running on port 8080 for the site to show live data.

---

## 5. Folder map

```
noirbox_proj/
├── Project-1-main/     React website (Vite, Tailwind, React Router)  -> 25CSE0203
├── java-app/           Java console app + REST API (JDBC)            -> 25CSE0202
├── database/           MySQL schema, triggers, data, procedures, use cases -> 24CSE0209
├── docs/               the three reports, their PDFs, screenshots
├── hosted/             production build served on the live URL
└── noirbox_basic/      small console-only Java version (practice)
```

## 6. Reports

| File | Content |
|---|---|
| `docs/DBMS_Report.pdf` | DBMS report: case study, E-R diagram, schema, normalization, 17 use cases with real outputs |
| `docs/Java_Report.pdf` | Java report: objectives, class design, concept table, JDBC, threads, tests |
| `docs/FEE_Report.pdf` | Website report: pages, routing, state, API, forms, tests, performance, deployment |
| `docs/screenshots/` | 17 MySQL use-case outputs and 2 website screenshots |
| `docs/build_reports_pdf.mjs` | rebuilds all three PDFs (`npm run reports`) |
