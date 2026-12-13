# NOIRBOX — Online Movie Ticket Booking System

**Live website:** <https://noirbox-cinema-g6br4p.freebuff.site>

One project, four parts: a project overview, then the DBMS part, the Java part and
the Front End part.

---

# Part 1 — Project Overview

## 1.1 What NOIRBOX does

NOIRBOX is a cinema ticket booking system for a cinema chain that runs theatres in
several cities. It does the job of a real booking counter, on the web:

1. The visitor picks a **city**.
2. The site shows the **movies running in that city**.
3. The visitor opens a movie and reads the story, the cast, the genres and the
   audience reviews.
4. The visitor picks a **date, theatre and show time**.
5. The visitor picks **seats** on a seat map. Every seat shows its price, and the bill
   updates as seats are picked.
6. The visitor enters a name and an email and picks a payment method. The booking is
   saved in the database and the visitor gets a **ticket with a booking id**.
7. The visitor can open **My Bookings** to see the ticket again or to **cancel** it.
   A cancelled booking frees its seats for other visitors.
8. After the film, the visitor can write a **review** with a rating from 1 to 5 and
   tags such as "Story" or "Music". Other visitors mark reviews helpful, and the site
   shows an **audience verdict** for each movie.

The system also serves the staff: the box office can see all bookings of a show, and
the manager can print reports of revenue, seats sold and occupancy.

## 1.2 What is special about it

- **One seat is sold only once.** A unique key in the database and a transaction in a
  stored procedure make a double booking impossible, even when two people click the
  same seat at the same moment.
- **The seat map is live.** It refreshes every 5 seconds, so a seat booked on one
  phone turns occupied on every other device.
- **Seat prices follow the row.** Rows A–B are Premium (×1.55), rows C–F are Executive
  (×1.20) and rows G–J are Normal (×1.00), plus a ₹28 convenience fee per ticket.
- **Every change is logged.** A trigger writes a row in `audit_log` for every seat
  booked or released.
- **The data lives in one place.** The website, the Java console program and the
  Java REST API all read and write the same MySQL database.

## 1.3 Contributors

| # | Name | Roll number |
|---|---|---|
| 1 | Devansh | 2510991468 |
| 2 | Ruhaan | 2510990135 |
| 3 | Bhavesh | 2510990436 |
| 4 | Keshav Gupta | 2510990405 |

B.E. CSE, Semester III, Batch 2025 — Department of Computer Science and Engineering,
Chitkara University Institute of Engineering and Technology, Chitkara University,
Punjab.

The four members worked as one team on all three subjects: database design, Java code,
website code, testing and documentation.

## 1.4 Technology used

| Layer | Technology | Version |
|---|---|---|
| Website | React (function components, hooks) | 19 |
| Website | React Router (nested routes, lazy pages) | 7 |
| Website | Tailwind CSS (dark cinema theme, responsive grid) | 4 |
| Website | Vite (dev server, production build) | latest |
| Website tests | Jest and React Testing Library | 30 |
| Java application | Java (OOP, collections, threads, streams) | 17 LTS |
| Java database access | JDBC with `PreparedStatement` and `CallableStatement` | — |
| Java API | Small HTTP server on port 8080, JSON over HTTP | — |
| Database | MySQL (InnoDB, `utf8mb4`) | 8.0.46 |
| Database objects | Tables, keys, constraints, views, indexes, triggers, functions, procedures, cursors, handlers | — |
| Tools | Git, GitHub, Node.js 24, npm 11, MySQL command-line client | — |

## 1.5 How the three layers work together

```
React website  --HTTP/JSON-->  Java REST API  --JDBC/SQL-->  MySQL database
Project-1-main/                java-app/                     database/
```

- The **website** draws the pages, keeps the screen state and calls the REST API.
- The **Java program** holds the business rules: seat prices, seat clash checks,
  booking, cancellation and reports. It also runs as a console menu without the
  website.
- The **database** stores the data and enforces the rules that must never break.

A booking made from the website is sent to the Java API. The API calls
`sp_book_ticket`, which locks the show row, inserts the booking and its seats, updates
the seat count and writes the audit row — all in one transaction. If any seat is
already taken, the transaction rolls back and the API answers **HTTP 409**, so the
website asks the visitor for other seats. Nothing is half-saved.

## 1.6 Folder map

```
noirbox_proj/
├── Project-1-main/     React website (Vite, Tailwind, React Router)   -> 25CSE0203
├── java-app/           Java console app + REST API (JDBC)             -> 25CSE0202
├── database/           MySQL schema, triggers, data, procedures, use cases -> 24CSE0209
├── docs/               the three reports, their PDFs, screenshots
├── hosted/             production build served on the live URL
└── noirbox_basic/      small console-only Java version (practice)
```

## 1.7 How to run the whole project

```bash
# 1. Database, run once (this rebuilds the database from scratch)
mysql -u root -p < database/01_schema.sql
mysql -u root -p < database/02_triggers.sql
mysql -u root -p < database/03_sample_data.sql
mysql -u root -p < database/04_procedures_functions.sql

# 2. Java API (keep this window open)
cd java-app && serve.bat

# 3. Website
npm run dev
```

Open <http://localhost:5173>. The API answers on <http://localhost:8080/api/health>.

---

# Part 2 — Database Management System (24CSE0209)

**Folder:** `database/` · **Report:** `docs/DBMS_Report.md` and `docs/DBMS_Report.pdf`

## 2.1 Case study

A cinema chain runs theatres in several cities. Each theatre has screens and runs many
movies. A movie runs in many theatres. A **show** is one movie in one theatre on one
date and time. A customer books one or more seats of a show and pays one amount. A
customer may review a movie once, and other customers mark a review helpful.

**Users of the system**

| User | What the user does |
|---|---|
| Customer | browses movies and shows, books seats, cancels a booking, writes a review |
| Box office staff | sees all bookings of a show, cancels a booking for a customer |
| Manager | reads revenue, seats-sold and occupancy reports |
| Database administrator | creates users, grants and revokes rights, checks the audit log |

## 2.2 E-R model and conversion to tables

Entities: City, Theatre, Movie, Show, User, Booking, Seat (as `booking_seat`), Review,
Tag. Relationships and cardinality:

| Relationship | Cardinality |
|---|---|
| City — Theatre | 1 : N |
| Theatre — Show | 1 : N |
| Movie — Show | 1 : N |
| Movie — Genre | 1 : N |
| Movie — Cast | 1 : N |
| User — Booking | 1 : N |
| Show — Booking | 1 : N |
| Booking — Booking seat | 1 : N |
| Movie — Review | 1 : N |
| User — Review | 1 : N |
| Review — Tag | 1 : N |

One-to-many relationships become a foreign key on the many side. The many-to-many
shape of "a customer books many seats of a show" is broken into `booking` and
`booking_seat`. Section 3 of the report has the full E-R diagram with all attributes,
and section 4 has the relational schema.

## 2.3 Tables, keys and constraints

The schema has **12 tables, 3 views and 6 indexes**.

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
| `booking_seat` | one seat of one booking with its price | (`booking_id`, `seat_no`), unique (`show_id`, `seat_no`) |
| `review` | rating 1–5, comment, helpful votes | `review_id`, FK `movie_id`, FK `user_id` |
| `review_tag` | tags of a review | (`review_id`, `tag`) |
| `audit_log` | who changed what and when | `log_id` |

Constraints used: `PRIMARY KEY`, `FOREIGN KEY` with `ON DELETE CASCADE` or `RESTRICT`,
`UNIQUE` (email, slug, show + seat), `NOT NULL`, `CHECK` (rating 1–5, price above
zero) and `DEFAULT`. The unique key `(show_id, seat_no)` is the rule that stops double
booking at table level.

**Views**

| View | What it shows |
|---|---|
| `v_show_details` | one row per show with movie, theatre, city, date, time and seats left |
| `v_movie_rating` | average rating and review count of every movie |
| `v_booking_summary` | one row per booking with user, movie, theatre and seats |

**Indexes:** `idx_show_movie_date`, `idx_show_theatre`, `idx_booking_user`,
`idx_booking_show`, `idx_review_movie`, `idx_movie_status`. They cover the queries the
site runs most: shows by movie and date, shows by theatre, bookings by user, bookings
by show, reviews by movie and movies by status.

## 2.4 Normalization

The tables are in **BCNF**. Each table keeps one subject, every non-key column depends
on the whole key, and no table stores a value that another table already owns. The
seat price is not copied into `booking`; it is stored once in `booking_seat` and
computed by `fn_seat_price` from the show price and the seat row.

Section 5 of the report takes one un-normalized sample relation and decomposes it step
by step into 1NF, 2NF, 3NF and BCNF, with the functional dependencies listed and the
lossless-join check shown.

## 2.5 Use cases

`database/05_use_cases.sql` holds **17 use cases**. Each one starts with a one-line
problem statement, then the SQL, and the report shows the real output of each use case
as a screenshot.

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

## 2.6 Stored programs

| Object | Name | What it does |
|---|---|---|
| Function | `fn_seat_category` | turns a seat number into Premium, Executive or Normal |
| Function | `fn_seat_price` | price of one seat of one show |
| Function | `fn_recommend_percent` | share of reviews that recommend a movie |
| Function | `fn_loyalty_points` | points a customer earned from paid bookings |
| Procedure | `sp_book_ticket` | checks the seats, inserts booking and seats, updates the seat count, in one transaction |
| Procedure | `sp_cancel_booking` | marks a booking cancelled and frees the seats |
| Procedure | `sp_theatre_report` | revenue and occupancy of every theatre in a city |
| Procedure | `sp_movie_show_report` | every show of a movie with seats sold and money earned |
| Trigger | `trg_booking_seat_after_insert` | lowers `seats_available`, writes the audit row |
| Trigger | `trg_booking_seat_after_delete` | raises `seats_available` again on cancel |
| Trigger | `trg_review_before_insert` | trims the comment and blocks a rating outside 1–5 |

The procedures use `DECLARE ... HANDLER` for errors, `SIGNAL` for business errors such
as "seat already booked", and cursors with `LOOP` in the report procedures. Variables,
`IF` / `ELSEIF` and `WHILE` appear inside the stored programs.

## 2.7 Transactions, indexing and security

- `sp_book_ticket` runs `START TRANSACTION`, locks the show row with
  `SELECT ... FOR UPDATE`, inserts the booking and the seats, then commits. If any
  seat is taken, it rolls back and nothing is saved. This keeps atomicity,
  consistency, isolation and durability.
- UC13 shows the same idea by hand: a duplicate seat insert fails with error **1062**,
  the transaction rolls back, and the row count stays the same.
- UC17 shows `EXPLAIN` using `idx_show_movie_date` for the show search query.
- UC15 creates the user `noirbox_app` with only `SELECT, INSERT, UPDATE` on the tables
  it needs, shows the grant, revokes one right, and drops the user at the end.

## 2.8 Mapping to the course outcomes

| CLO | Topic | Where it is shown |
|---|---|---|
| CLO01 | DBMS basics, architecture, keys, E-R model | report sections 1–3, section 2.2 above |
| CLO02 | SQL, DQL, joins, sub-queries, set operations, views, DCL | UC1–UC3, UC6–UC12, UC15, UC17 |
| CLO03 | Functional dependencies and normalization | report section 5, section 2.4 above |
| CLO04 | Stored programs, cursors, handlers, procedures, functions, triggers | UC4, UC5, UC14, UC16, section 2.6 |
| CLO05 | Transactions, concurrency, indexing | UC13, UC17, section 2.7 |
| CLO06 | Design and implement the database, constraints, joins, views, triggers | `01_schema.sql` to `05_use_cases.sql`, all 17 use cases |

## 2.9 How to create and check the database

```bash
mysql -u root -p < database/01_schema.sql       # rebuilds noirbox_db
mysql -u root -p < database/02_triggers.sql
mysql -u root -p < database/03_sample_data.sql
mysql -u root -p < database/04_procedures_functions.sql
mysql -u root -p < database/05_use_cases.sql    # optional: runs all 17 use cases
```

The order matters: the triggers must exist before the sample bookings are inserted.
`01_schema.sql` starts with `DROP DATABASE IF EXISTS noirbox_db`, so it always builds a
clean database. The sample data loads **12 movies, 309 shows for three days, 3
bookings and 6 seats**.

---

# Part 3 — Programming in Java (25CSE0202)

**Folder:** `java-app/` · **Report:** `docs/Java_Report.md` and `docs/Java_Report.pdf`

## 3.1 Problem statement and objectives

The website needs a server side, because a browser alone cannot keep bookings safe.
The Java part of NOIRBOX is that server side. It stores and reads all data through
JDBC, applies the business rules, and gives the website a REST API.

Objectives:

1. Build a working Java application for the same cinema booking case as the website.
2. Apply object-oriented design: one class per job, packages by layer, custom
   exceptions for real failures.
3. Use the Collections Framework for lists, lookups and sorted reports.
4. Use JDBC with `PreparedStatement`, `CallableStatement` and `ResultSet` for all
   database work.
5. Use threads to show what happens when many customers book the same seat.
6. Use lambda expressions and the Stream API for reports.
7. Test the main rules without any external test library.

## 3.2 Use cases of the Java application

| # | Use case | What happens |
|---|---|---|
| J1 | Log in | the user enters an email; the program finds or creates the customer |
| J2 | Browse movies | the program prints the catalogue with rating and languages |
| J3 | Choose a show | the program asks for movie, city and date and lists the shows |
| J4 | See the seat map | the program prints the seats, the free seats and the price of each row |
| J5 | Book seats | seats are checked, the total is computed, `sp_book_ticket` saves the booking |
| J6 | My bookings | the program prints the bookings of the logged-in email |
| J7 | Cancel a booking | `sp_cancel_booking` cancels it and frees the seats |
| J8 | Reports | revenue per theatre, seats sold per show, top-rated movies |
| J9 | Concurrency test | many threads try to book the same seat; only one wins |
| J10 | REST API | the website uses the same rules over HTTP and JSON |

## 3.3 Class and package design

| Package | Classes | Job |
|---|---|---|
| `noirbox.model` | `Movie`, `Show`, `Booking`, `City`, `Review`, `User` | data objects with private fields and accessors |
| `noirbox.dao` | `MovieDAO`, `ShowDAO`, `BookingDAO`, `CityDAO`, `ReviewDAO` | all SQL, one class per table group |
| `noirbox.db` | `DBConnection`, `JdbcHelper`, `DataAccessException` | one shared connection, statement helpers, checked error |
| `noirbox.service` | `BookingService`, `ReportService`, `StoredProcedureService` | business rules, seat checks, totals, reports |
| `noirbox.exception` | `BookingException`, `SeatUnavailableException` | custom checked exceptions with readable messages |
| `noirbox.api` | `ApiMain`, `ApiServer`, `Json` | HTTP server, routing, JSON writer |
| `noirbox.concurrent` | `SeatBookingSimulator` | many threads try to book the same seat |
| `noirbox.util` | `InputUtil` | safe reading of numbers and text from the console |
| `noirbox` | `Main` | console menu that ties everything together |

The layers only talk downwards: `Main` and `ApiServer` call services, services call
DAOs, DAOs use `JdbcHelper`, and only `DBConnection` knows the database URL. This is
why the same service classes serve both the console menu and the website.

## 3.4 Java concepts used, and where

| Concept | Where it is used |
|---|---|
| Classes, objects, constructors, `this` | every class in `model/` |
| Encapsulation | private fields with public getters and setters |
| Inheritance and abstraction | `DataAccessException` extends `RuntimeException`; `BookingException` and `SeatUnavailableException` extend `Exception` |
| Interfaces and polymorphism | `Runnable` in the simulator; service classes used through their public methods |
| `static` members | `DBConnection.getConnection()`, `Json.escape()` |
| Collections | `ArrayList` for lists, `HashMap` for lookups, `TreeMap` for sorted reports, `Comparator` in `ReportService` |
| Generics | `List<Movie>`, `Map<String, Integer>` |
| Exceptions | `try`, `catch`, `finally`, try-with-resources, multi-catch, `throw`, `throws`, custom exceptions |
| JDBC | `DriverManager`, `Connection`, `PreparedStatement`, `CallableStatement`, `ResultSet`, typed getters |
| Threads | `SeatBookingSimulator` uses `ExecutorService`, `synchronized` and a shared seat to show a race condition |
| Lambda and Stream API | `filter`, `map`, `sorted`, `collect` in `Main`, `ReportService` and `ApiServer` |
| Input validation | `InputUtil` and checks in `BookingService`; a wrong answer never crashes the program |

## 3.5 Reliability and testing

`java-app/test/noirbox/test/NoirboxTests.java` is a small suite with no external
library. It checks seat validation, seat price rules, the JSON writer, the custom
exceptions, the booking total and the input checks.

Result on 13 Dec 2026: **26 checks passed, 0 failed**.

The program handles the real failure cases too: a seat that is already booked, a show
id that does not exist, a wrong email, a database that is down, and a bad number typed
at the console. Each one prints a clear message instead of a stack trace.

## 3.6 Mapping to the course outcomes

| CLO | Topic | Where it is shown |
|---|---|---|
| CLO01 | OOP, strings, exception handling | `model/`, `exception/`, `InputUtil` |
| CLO02 | Collections Framework | `dao/` lists, `ReportService` with `TreeMap` and `Comparator` |
| CLO03 | Multithreading and concurrency | `concurrent/SeatBookingSimulator`, `ApiServer` thread pool |
| CLO04 | JDBC, lambda, streams, generics | `db/`, `dao/`, `service/`, `api/Json` |
| CLO05 | Integrate, test, document | the whole `java-app/`, test suite, `docs/Java_Report.pdf` |

## 3.7 How to run

```bat
cd java-app
run.bat            :: compile and start the console menu
serve.bat          :: compile and start the REST API on http://localhost:8080/api
run-tests.bat      :: compile and run the test suite
```

The database must exist first (section 2.9). The database URL, user and password are
read from `java-app/config/db.properties`. Java 17 LTS and the MySQL Connector/J jar in
`java-app/lib/` are needed.

---

# Part 4 — Front End Engineering-II (25CSE0203)

**Folder:** `Project-1-main/` · **Report:** `docs/FEE_Report.md` and `docs/FEE_Report.pdf`

## 4.1 The website

The website is the face of NOIRBOX. It is a single-page React application with a dark
cinema theme: gold accents, serif headings, poster cards and a seat map drawn with CSS
grid. It works on a phone, a tablet and a desktop.

## 4.2 Pages and user journey

The site has **8 pages**, and the visitor moves through them in this order:

| Page | File | What the visitor does there |
|---|---|---|
| Home | `src/pages/Home.jsx` | sees the hero, now-showing movies and the city picker |
| Movies | `src/pages/Movies.jsx` | searches, filters and sorts the catalogue |
| Movie details | `src/pages/MovieDetails.jsx` | reads the story, cast, genres and reviews, writes a review |
| Showtimes | `src/pages/Showtimes.jsx` | picks a date, a theatre and a show time |
| Seat selection | `src/pages/SeatSelection.jsx` | picks seats on the seat map and sees the bill |
| Checkout | `src/pages/Checkout.jsx` | enters details, picks a payment method, pays |
| Confirmation | `src/pages/Confirmation.jsx` | sees the ticket with the booking id |
| My bookings | `src/pages/MyBookings.jsx` | finds a booking by email, opens or cancels it |

The reusable components live in `src/components/`: `Navbar`, `Footer`, `Layout`,
`MovieCard`, `MovieGrid`, `ShowtimeCard`, `TheatreCard`, `SeatMap`, `BookingSummary`,
`LoginModal`, `EmptyState`, `Button`, `TicketGraphic`, `ScrollToTop` and the three
review components in `src/components/Reviews/`.

## 4.3 Routing

`src/App.jsx` uses `react-router-dom` v7. Routes are nested inside one `Layout`
(navbar + footer), so the top bar never re-mounts. Each page is loaded with
`React.lazy` and wrapped in `Suspense`, so the browser downloads only the page it
needs. An unknown URL goes back to `/`.

## 4.4 State management

- `src/context/AppContext.jsx` holds the global state: selected city, logged-in email
  and the list of bookings. It is built with `useState` and `useMemo`, and every page
  reads it through `useApp()`.
- Each page keeps its own local state for forms, filters and selected seats.
- `src/utils/storage.js` keeps the last city and email in `localStorage`, so a refresh
  does not lose them.

## 4.5 REST API integration

`src/api.js` is the only place that talks to the server. It wraps `fetch`, adds the
base URL from the environment, turns a failed request into a readable error, and
returns JSON. Every page that loads data shows four states: **loading**, **success**,
**empty** (a message with a button) and **error** (a message with a retry button).
`src/hooks/usePolling.js` refreshes the seat map every 5 seconds and the reviews every
10 seconds, so two devices stay in step.

The API has 15 endpoints: health, cities, movies, one movie, reviews of a movie, shows,
one show, seats of a show, create booking, my bookings, one booking, cancel booking,
write review, vote a review helpful, delete own review. If two visitors pick the same
seat, the second request gets **HTTP 409** and the page asks for other seats.

## 4.6 Forms, search, filter and sort

- Checkout uses controlled inputs and checks them before it sends anything: the
  visitor must be logged in, a UPI id must contain `@`, and a card number must have 16
  digits. A wrong value shows a red message and no request is sent.
- The review form checks the rating (1 to 5) and the comment length before it posts.
- The Movies page has a search box, three filters (genre, language, rating) and a sort
  menu (popularity, rating, release date, title, price). The filter runs inside
  `useMemo`, so typing does not re-sort the whole list on every key press.

## 4.7 Testing, performance and deployment

- **Tests:** `src/__tests__/` uses Jest and React Testing Library. Three suites, 20
  tests: the price and total functions (`bookingUtils`), the movie card (title, rating,
  price, click) and the empty state (message and button). Run with `npm test`.
- **Performance:** lazy loading and code splitting per page, `useMemo` for filtered
  lists and totals, `useCallback` for handlers passed to children, and images with a
  fixed size so the page does not jump.
- **Build:** `npm run build` makes one file per page in about 1.3 seconds.
- **Deployment:** the production build is served at
  <https://noirbox-cinema-g6br4p.freebuff.site>. The API base URL comes from an
  environment variable, so the same build works on a laptop and on the live site.

## 4.8 Mapping to the evaluation criteria

| Criterion | Marks | Where it is shown |
|---|---|---|
| UI design, responsive styling and core JavaScript | 8 | `src/pages/`, `src/components/`, Tailwind classes, ES6+ modules and `async/await` |
| React architecture, components, routing, state | 10 | `src/App.jsx`, `src/context/AppContext.jsx`, hooks in every page, controlled forms |
| REST API integration and async workflows | 5 | `src/api.js`, loading / empty / error states, `usePolling` |
| Testing, code quality, GitHub and deployment | 7 | `src/__tests__/`, folder structure, commits, live URL, lazy loading |
| Individual technical viva and contribution | 5 | each member can explain the pages, the state flow and the API calls |

## 4.9 How to run

```bash
npm run dev                              # website on http://localhost:5173
cd Project-1-main && npm test           # 20 tests
cd Project-1-main && npm run build      # production build
```

The Java API must be running on port 8080 for the site to show live data.

---

## Reports

| File | Content |
|---|---|
| `docs/DBMS_Report.pdf` | DBMS report: case study, E-R diagram, schema, normalization, 17 use cases with real outputs |
| `docs/Java_Report.pdf` | Java report: objectives, class design, concept table, JDBC, threads, tests |
| `docs/FEE_Report.pdf` | Website report: pages, routing, state, API, forms, tests, performance, deployment |
| `docs/screenshots/` | 17 MySQL use-case outputs and 2 website screenshots |
| `docs/build_reports_pdf.mjs` | rebuilds all three PDFs (`npm run reports`) |
