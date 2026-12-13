# NOIRBOX — Movie Ticket Booking System
## Architecture & Flowcharts for Java Lab Evaluation (25CSE0202 · CE-3 Project Milestone)

> **Stack:** Java 17+ · JDBC · MySQL 8 · React 18 (SPA) · no framework on the server side
> **Code size:** 25 Java classes in 8 packages · 12 tables, 3 views, 3 triggers, 4 functions, 4 stored procedures
> **Two entry points over one shared core:** a console application (`noirbox.Main`) and an HTTP API (`noirbox.api.ApiMain`)

---

## 1. Problem Statement

Cinema ticket booking is still done in two disconnected ways: a counter/website that only the theatre controls, and informal review sharing on social media. A customer cannot see *which* seats are already taken before choosing, cannot cancel and get the seat released back into the pool, and cannot read reviews that are tied to a verified ticket. Small theatres also have no affordable system: commercial platforms charge per-ticket commission and cannot be run as a college-scale, self-hosted application.

**The need being addressed:** a single self-contained Java application that (a) stores every seat reservation in a relational database with a hard guarantee that one seat is never sold twice, (b) exposes the same business rules to both a console interface and a web interface, and (c) keeps audience reviews and ratings inside the same database so a review, a booking and a seat map can never disagree with each other.

**Intended users:** moviegoers (browse, book, cancel, review) and theatre operators (revenue and occupancy reports).

---

## 2. Objectives (measurable)

| # | Objective | How it is measured / proven in the build |
|---|---|---|
| O1 | Store every reservation as one row per seat in a normalised schema | `booking` + `booking_seat`; `SELECT COUNT(*) FROM booking_seat` matches seats sold |
| O2 | **Never** sell the same seat twice, even under concurrent requests | `UNIQUE(show_id, seat_no)` + `SELECT … FOR UPDATE`; demo: second request returns **HTTP 409** |
| O3 | Keep availability in sync automatically, without application code | 2 triggers move `movie_show.seats_available` on seat insert/delete |
| O4 | One set of business rules for two different front-ends | `BookingService` called by both `Main` and `ApiServer`; identical 409/rollback behaviour |
| O5 | Cancel a booking and return the seat to the pool | `sp_cancel_booking` / `cancelBooking()`; seat reappears in `/api/shows/{id}/seats` |
| O6 | Calculate price by seat category **inside** the DBMS | `fn_seat_price()` + `fn_seat_category()`; A–B premium ×1.55, C–F ×1.20, G–J ×1.0 |
| O7 | Produce reports (revenue, bookings/movie, ratings) and export to file | `ReportService` (Streams + `BufferedWriter` → CSV), `sp_theatre_report`, `sp_movie_show_report` |
| O8 | Demonstrate safe concurrency | `SeatBookingSimulator` (3 threads, 1 seat) + DB row lock |

---

## 3. Scope

### In scope
- Movie catalogue: 12 movies, genres, cast, status (`now-showing` / `coming-soon`), trailer links.
- 6 cities → 10 theatres → 309 shows across dates, formats (2D/3D/IMAX) and prices.
- Seat map of **136 seats** (A–J), three price categories, per-seat price from a DB function.
- Booking: transaction, generated booking id, convenience fee (₹28/ticket), payment method, status.
- Cancellation with automatic seat release.
- Reviews: rating 1–10, headline, body, spoiler flag, tags, helpful votes, verdict set by trigger, delete-own-only.
- Reports + CSV export; cursor-based reports via stored procedures.
- Two interfaces: console menu (10 options) and REST API consumed by the React site.

### Out of scope (realistic boundaries — say this in the viva)
- Real payment gateway (payment method is recorded, not charged).
- Real authentication/authorisation (identity = email; no password hashing, no sessions).
- Seat *holding* / temporary locks with expiry (a seat is free until the transaction commits).
- Multi-screen seat layouts per theatre (one 136-seat layout is shared).
- Email/SMS tickets, refunds, dynamic pricing, admin CMS.

---

## 4. Why Our Project Is Different

1. **The database is not a passive store — it enforces the rules.** Pricing (`fn_seat_price`), availability (`trg_booking_seat_after_insert/delete`), review verdict (`trg_review_before_insert`) and the whole booking workflow (`sp_book_ticket`) live inside MySQL. The same protection exists even if someone bypasses the Java app and uses the `mysql` client.
2. **Two front-ends, one core, zero duplication.** `noirbox.Main` (console, for the Java viva) and `noirbox.api.ApiServer` (HTTP, for the website) both call the *same* `BookingService`, `BookingDAO` and `MovieDAO`. There is no second copy of the booking logic to keep in sync.
3. **Two independent implementations of booking, deliberately.** `BookingService.bookTicket()` does it with a JDBC transaction; `StoredProcedureService` does the same thing by `CALL sp_book_ticket(...)`. The viva can compare both paths against the same data.
4. **Race-condition safety proven twice, at two levels.** In Java: `synchronized` + `ExecutorService` (`SeatBookingSimulator`). In SQL: `SELECT … FOR UPDATE` + `UNIQUE(show_id, seat_no)`. Two users clicking the same seat at the same millisecond → exactly one 201 and one 409.
5. **Live multi-device behaviour without WebSockets.** Seat maps poll every 5 s, reviews every 10 s, the verdict chip every 15 s (`usePolling`, pauses on a hidden tab). A seat booked on one phone greys out on another within 5 seconds — implemented with plain `setInterval` + visibility API, no socket server.
6. **Reviews are tied to real bookings.** A review row references `movie_id` and `user_id`; `v_movie_rating` recomputes the audience average and recommend-percentage, so the rating on a poster is derived, never hand-typed.
7. **No framework, no build magic on the server.** `com.sun.net.httpserver.HttpServer` from the JDK serves the REST API and JSON is written by a 60-line `Json` class. Nothing to install beyond the MySQL driver — every line can be explained in the viva.
8. **It is deployable and actually deployed.** The same React build runs against a Cloudflare Worker + D1 backend at a public URL, and against the Java + MySQL backend locally, by changing one environment variable (`VITE_API_URL`).

---

## 5. System Architecture — how every component links

```
┌─────────────────────────────  CLIENTS  ─────────────────────────────────┐
│                                                                         │
│   Browser (React 18 SPA)                    Console application         │
│   Project-1-main/src/                       java-app/src/noirbox/Main   │
│   pages: Home · Movies · Showtimes ·        menu 1..10                  │
│          SeatSelection · Checkout ·         (run.bat / run.sh)          │
│          Confirmation · MyBookings · MovieDetails                       │
│                                                                         │
└───────────────┬─────────────────────────────────────┬───────────────────┘
                │  HTTP + JSON  (fetch, VITE_API_URL) │  stdin / stdout
                │  GET/POST/DELETE /api/...           │  InputUtil.readLine()
                ▼                                     ▼
┌────────────────────────  TRANSPORT / PRESENTATION LAYER  ───────────────┐
│  noirbox.api.ApiServer      routing, CORS, status codes, JSON building  │
│  noirbox.api.ApiMain        starts HttpServer on :8080 (/api/health)    │
│  noirbox.api.Json           string/number/array quoting                 │
│  noirbox.util.InputUtil     validated console input (no crash on text)  │
│                                                                         │
│  Exception → HTTP mapping:  SeatUnavailable → 409 · Booking → 400       │
│                             DataAccess → 500 · unknown → 500            │
└───────────────────────────────┬─────────────────────────────────────────┘
                                ▼
┌────────────────────────  SERVICE / BUSINESS RULES  ─────────────────────┐
│  BookingService            bookTicket() · cancelBooking() · seats       │
│                            → owns the JDBC transaction + row lock       │
│  ReportService             revenue, bookings/movie (Streams), CSV file, │
│                            two reports in parallel (ExecutorService)    │
│  StoredProcedureService    CallableStatement → sp_book_ticket,          │
│                            sp_cancel_booking, cursor reports            │
│  SeatBookingSimulator      synchronized + 3 threads (race demo)         │
└───────────────────────────────┬─────────────────────────────────────────┘
                                ▼
┌────────────────────────  DATA ACCESS LAYER (DAO)  ──────────────────────┐
│  MovieDAO  ShowDAO  BookingDAO  ReviewDAO  CityDAO                      │
│  JdbcHelper.query / insert / update  +  RowMapper<T> (functional iface) │
│  → every SQL string is a PreparedStatement (no concatenation)           │
└───────────────────────────────┬─────────────────────────────────────────┘
                                ▼
┌────────────────────────  PERSISTENCE LAYER  ────────────────────────────┐
│  DBConnection.getConnection()  ← config/db.properties (url, user, pass) │
│  mysql-connector-j-8.4.0.jar   ← DriverManager, Class.forName(cj.jdbc)  │
│  DataAccessException           ← checked SQL wrapped into a runtime one │
└───────────────────────────────┬─────────────────────────────────────────┘
                                ▼
┌────────────────────────  MySQL 8 — noirbox_db  ─────────────────────────┐
│  12 tables   city · theatre · movie · movie_genre · movie_cast          │
│              movie_show · app_user · booking · booking_seat             │
│              review · review_tag · audit_log                            │
│  3 views     v_show_details · v_movie_rating · v_booking_summary        │
│  3 triggers  booking_seat AFTER INSERT / AFTER DELETE · review BEFORE   │
│  4 functions fn_seat_price · fn_seat_category · fn_recommend_percent    │
│              fn_loyalty_points                                          │
│  4 procedures sp_book_ticket · sp_cancel_booking · sp_theatre_report    │
│               sp_movie_show_report                                      │
└─────────────────────────────────────────────────────────────────────────┘
```

**The one-line summary for the examiner:** *the React site and the Java console are two doors into the same Java service layer, which is the only thing that talks to MySQL; MySQL in turn enforces the pricing, availability and review rules itself.*

---

## 6. Package & Class Structure (Java side)

```
noirbox
├── Main.java ................... console entry point, menu loop, try/catch per action
│
├── api/
│   ├── ApiMain.java ............ main() → new ApiServer(port).start() + shutdown hook
│   ├── ApiServer.java .......... HttpServer, router, 15 endpoints, JSON serialisers,
│   │                             8-thread executor, exception→status mapping
│   └── Json.java ............... tiny JSON writer (quote / number / array / strings)
│
├── model/            (POJOs: private fields + getters/setters, no SQL)
│   ├── Movie.java .............. 22 fields (title, slug, genres, cast, rating, status…)
│   ├── Show.java ............... 14 fields (showId, movieSlug, theatre, date, time, price…)
│   ├── Booking.java ............ 18 fields + List<String> seats
│   ├── Review.java ............. 16 fields (rating, verdict, tags, likes, spoilers…)
│   ├── User.java ............... 4 fields (userId, fullName, email, phone)
│   └── City.java ............... 3 fields (id, name, state)
│
├── dao/              (one class per aggregate — all SQL lives here)
│   ├── MovieDAO.java ........... findAll, findByStatus, findBySlug, searchByTitle
│   ├── ShowDAO.java ............ findByMovieSlugAndDate / AndCity, findById
│   ├── BookingDAO.java ......... findByUser, findById, findAll, findBookedSeats,
│   │                             findSeatPrice (fn_seat_price), insertBooking,
│   │                             insertBookingSeat  ← take an open Connection
│   ├── ReviewDAO.java .......... findByMovieSlug, insert, addVote, deleteOwnReview,
│   │                             averageRating, findOrCreateByEmail
│   └── CityDAO.java ............ findAll
│
├── db/
│   ├── DBConnection.java ....... static Properties from config/db.properties,
│   │                            DriverManager.getConnection()
│   ├── JdbcHelper.java ......... query/insert/update + RowMapper<T> (lambda mapper)
│   └── DataAccessException.java  unchecked wrapper for SQLException
│
├── service/
│   ├── BookingService.java ..... THE core: transaction, FOR UPDATE, rollback,
│   │                            conflict detection, ₹28 convenience fee
│   ├── ReportService.java ...... groupingBy, Comparator, CSV via BufferedWriter,
│   │                            2 parallel Callables via ExecutorService
│   └── StoredProcedureService.java  CallableStatement → 4 MySQL routines
│
├── concurrent/
│   └── SeatBookingSimulator.java  synchronized reserve() + fixed thread pool (3)
│
├── exception/
│   ├── BookingException.java ... extends Exception (checked, business rule)
│   └── SeatUnavailableException.java  extends BookingException → HTTP 409
│
└── util/
    └── InputUtil.java ........... readLine / readInt / readDate with validation loops
```

### Layering rules (a common viva question)

| Layer | May call | Must never |
|---|---|---|
| `api` / `Main` | service, dao (read-only queries), model | write SQL |
| `service` | dao, db, model, exception | build JSON or print menus |
| `dao` | db, model | open/commit transactions (except helpers) |
| `db` | JDBC driver only | know about movies or bookings |
| `model` | nothing | contain SQL or HTTP |

---

## 7. Data Model (ERD)

```
                       ┌──────────┐
                       │  city    │  city_id PK · city_name · state_name · slug
                       └────┬─────┘
                            │ 1
                            │ n
                       ┌────▼──────────┐
                       │   theatre     │  theatre_id PK · theatre_name · chain
                       │               │  city_id FK · locality · amenities · slug
                       └────┬──────────┘
                            │ 1
                            │ n
  ┌──────────┐  1     n ┌───▼───────────┐ n          1 ┌──────────────┐
  │  movie   ├──────────┤  movie_show   ├──────────────┤  app_user    │
  │ movie_id │          │ show_id PK    │              │ user_id PK   │
  │  PK      │          │ movie_id FK   │              │ full_name    │
  │ slug     │          │ theatre_id FK │              │ email UNIQUE │
  │ title    │          │ show_date     │              │ phone        │
  │ language │          │ show_time     │              └───┬──────┬───┘
  │ rating   │          │ format        │                  │1     │1
  │ status   │          │ price         │                  │      │
  └──┬────┬──┘          │ seats_avail.  │◄── triggers ──┐  │n     │n
     │1   │1            └───────┬───────┘               │  │      │
     │n   │n                    │1                      │ ┌▼──────┴────┐
┌────▼──┐ ┌▼──────────┐         │n                      │ │  booking   │
│movie_ │ │ movie_cast│    ┌────▼─────────┐             │ │booking_id  │
│genre  │ │ actor_name│    │ booking_seat │             │ │ PK         │
│genre  │ │ position  │    │ booking_id FK├─────────────┘ │ user_id FK │
└───────┘ └───────────┘    │ show_id   FK │               │ show_id FK │
     │1                    │ seat_no      │               │ seat_count │
     │n                    │ price        │               │ subtotal   │
┌────▼──────┐              │ UNIQUE(show_ │               │ conv_fee   │
│  review   │              │  id,seat_no) │               │ total      │
│review_id  │              └──────────────┘               │ method     │
│ PK        │                                             │ status     │
│ movie_id  │                                             │ booking_t. │
│ user_id   │                                             └────────────┘
│ rating    │
│ verdict   │   ┌────────────┐        ┌──────────────┐
│ headline  │   │ review_tag │        │  audit_log   │  log_id · table_name
│ likes     │   │ review_id  │        │  action_name │  · detail · logged_at
└───────────┘   │ tag        │        └──────────────┘
                └────────────┘
```

**Why two booking tables:** `booking` holds one row per *purchase* (money, user, status); `booking_seat` holds one row per *seat* (the unit that can conflict). `UNIQUE(show_id, seat_no)` on the child table is what physically makes double-booking impossible, and the triggers fire per seat row, so `seats_available` stays correct automatically.

**Normalisation note:** `movie_genre` and `movie_cast` are separate tables because genre and cast are multi-valued (1NF); `review_tag` is the same idea for tags. `movie_show.seats_available` is a *controlled* denormalisation — a cached counter kept honest by triggers — which is a good answer when asked "why not always COUNT(*)?".

---

## 8. Flowchart — Booking a Ticket (the central flow)

This is the diagram to draw on the board. It shows every component in sequence.

```
        USER                        REACT SPA                        JAVA API                       MYSQL
         │                             │                                │                            │
   pick city + movie ──────────────► Home / Movies ──GET /api/movies──► ApiServer ──MovieDAO──► movie
         │                             │                                │                            │
   pick date + show ───────────────► Showtimes ──GET /api/shows?──────► ShowDAO ──────────────► movie_show
         │                             │       movieId&date&city         │                       + theatre + city
         │                             │                                │                            │
   pick seats ─────────────────────► SeatSelection ──GET /shows/{id}/seats──► BookingService
         │                             │  renders 136-seat grid         │  .getBookedSeats()        │
         │                             │  5 s polling (usePolling)      │        └──BookingDAO──► booking_seat
         │                             │                                │                            │
   click "Pay" ────────────────────► Checkout ──POST /api/bookings────► ApiServer.handleBookings
         │                             │  email, name, showId,          │   │
         │                             │  seats=A1,A2, method=UPI       │   ├─ ReviewDAO.findOrCreateByEmail ─► app_user
         │                             │                                │   │
         │                             │                                │   ▼
         │                             │                     BookingService.bookTicket(userId, showId, seats, method)
         │                             │                                │   │
         │                             │                                │   ├─ seats empty? ──────────► BookingException ─► 400
         │                             │                                │   ├─ pre-check booked seats ─► SeatUnavailable ─► 409
         │                             │                                │   │
         │                             │                                │   ▼  Connection c = DBConnection.getConnection()
         │                             │                                │      c.setAutoCommit(false)          ◄── TRANSACTION START
         │                             │                                │   │
         │                             │                                │   ├─ SELECT seats_available FROM movie_show
         │                             │                                │   │  WHERE show_id=? FOR UPDATE      ◄── ROW LOCK
         │                             │                                │   │     no row ──► BookingException ─► rollback
         │                             │                                │   │     available<n ─► SeatUnavailable ─► rollback
         │                             │                                │   │
         │                             │                                │   ├─ per seat: SELECT fn_seat_price(show,seat)  ◄── DB FUNCTION
         │                             │                                │   │            subtotal += price
         │                             │                                │   │
         │                             │                                │   ├─ INSERT INTO booking (user, show, count,
         │                             │                                │   │     subtotal, fee=28×n, total, method)
         │                             │                                │   │     └──► generated booking_id
         │                             │                                │   │
         │                             │                                │   ├─ per seat: INSERT INTO booking_seat
         │                             │                                │   │        (booking_id, show_id, seat_no, price)
         │                             │                                │   │              │
         │                             │                                │   │              └─► TRIGGER after INSERT
         │                             │                                │   │                  seats_available = seats_available - 1
         │                             │                                │   │                  UNIQUE(show_id,seat_no) fails?
         │                             │                                │   │                  └─► SQLIntegrityConstraintViolation
         │                             │                                │   │
         │                             │                                │   ├─ COMMIT ────────────────────► seat is now sold
         │                             │                                │   │
         │                             │                                │   └─ any exception ─► ROLLBACK  (nothing half-saved)
         │                             │                                │
         │                             │◄──── 201 + JSON booking ───────┘
         │                             │
   sees ticket NBX-00009 ◄────────── Confirmation page
   (booking id, movie, theatre, seats, total, pseudo-QR)
```

### The same flow as a decision chart

```
[Start] Choose seats
   │
   ▼
Seats already booked by someone else?
   ├── YES ─► remove them from selection, show notice, re-poll ─► back to seat map
   └── NO  ─► POST /api/bookings
                │
                ▼
        Open connection, autoCommit = false
                │
                ▼
        Lock the show row (FOR UPDATE)
                │
                ├── show missing ─────────────► BookingException → rollback → 400
                ├── not enough seats left ────► SeatUnavailable → rollback → 409
                ▼
        Price each seat with fn_seat_price
                │
                ▼
        INSERT booking ──► booking_id
                │
                ▼
        INSERT booking_seat × n  (trigger decrements availability)
                │
                ├── UNIQUE violated (race) ──► rollback → 409 "just booked by someone else"
                ▼
        COMMIT
                │
                ▼
        Build Booking object (joins show, movie, theatre) ─► 201 JSON ─► Confirmation
```

**Two users, same seat, same millisecond (the killer viva demo):**

```
User A  ──POST A8──────────────► acquires lock ──► INSERT A8 ──► COMMIT ─► 201 CONFIRMED
User B  ──POST A8 (waiting)────► waits on lock ─► INSERT A8 ──► UNIQUE(343,'A8') fails
                                                              └─► ROLLBACK ─► 409 "already booked"
```

---

## 9. Flowchart — Cancelling a Booking

```
My Bookings ──POST /api/bookings/9/cancel──► ApiServer ──► BookingService.cancelBooking(9)
                                                              │
                                                    setAutoCommit(false)
                                                              │
                                    SELECT booking_status FROM booking
                                     WHERE booking_id=? FOR UPDATE      ◄── lock the booking
                                                              │
                                       not found ──► BookingException → rollback → 400
                                       already CANCELLED ──► BookingException → 400
                                                              │
                                    DELETE FROM booking_seat WHERE booking_id=?
                                                              │
                                              TRIGGER after DELETE
                                              seats_available = seats_available + 1  (per seat)
                                                              │
                                    UPDATE booking SET booking_status='CANCELLED'
                                                              │
                                                          COMMIT
                                                              │
                                          200 {"status":"CANCELLED"} ──► seat turns green
                                                                           for everyone on next 5 s poll
```

Note: seat rows are **deleted**, not flagged, because their only purpose is to occupy the `UNIQUE(show_id, seat_no)` slot. The purchase history stays in `booking` with status `CANCELLED`.

---

## 10. Flowchart — Writing a Review (and how the verdict appears)

```
WriteReviewModal
  │  rating 1–10, headline, body, spoiler flag, tags
  ▼
POST /api/reviews  (email, name, movieId, rating, headline, content, tags)
  │
  ▼
ReviewDAO.findOrCreateByEmail ──► app_user (new user created on first review)
  │
  ▼
INSERT INTO review (movie_id, user_id, rating, headline, text, has_spoilers)
  │
  └─► TRIGGER trg_review_before_insert
          • rating clamped into 1..10
          • verdict derived from rating  (e.g. ≥8 MASTERPIECE, ≥6 WORTH WATCHING, …)
  │
  ▼
INSERT INTO review_tag × n
  │
  ▼
201 JSON ──► review card appears immediately
  │
  ▼
GET /api/movies/{slug}/reviews  ──► v_movie_rating  (review_count, avg_rating, recommend_percent)
  │
  ▼
MovieDetails verdict chip ──► refreshed every 15 s (usePolling)

Voting:  POST /api/reviews/{id}/vote ──► ReviewDAO.addVote ──► likes = likes + 1
Delete:  DELETE /api/reviews/{id}?email=...
         └─► DELETE ... WHERE review_id=? AND user_id=(owner) → 0 rows ──► 403 Forbidden
```

---

## 11. Flowchart — A Web Request End-to-End (routing detail)

```
Browser fetch('http://localhost:8080/api/shows/343/seats')
   │
   ▼
ApiServer.handle(exchange)
   ├─ CORS headers added (Access-Control-Allow-Origin *)
   ├─ OPTIONS  ──► 204 (pre-flight)
   ├─ path = "/shows/343/seats" ──► parts = [shows, 343, seats]
   ├─ query parsed by parseForm()
   ▼
switch (parts[0])
   ├─ "health"   ─► {"status":"ok"}
   ├─ "cities"   ─► CityDAO.findAll
   ├─ "movies"   ─► MovieDAO.findAll / findByStatus / findBySlug / reviews
   ├─ "shows"    ─► ShowDAO.findByMovieSlugAndDate … + BookingService.getBookedSeats
   ├─ "bookings" ─► BookingService.bookTicket / cancelBooking / BookingDAO.findByUser
   └─ "reviews"  ─► ReviewDAO.insert / addVote / deleteOwnReview
   ▼
JSON built by hand (Json.quote / Json.number / Json.strings) ──► sendJson(200)
   │
   ▼
except SeatUnavailableException ──► 409   (conflict, expected during races)
        BookingException          ──► 400   (bad request / business rule)
        NumberFormatException     ──► 400   (e.g. /shows/abc)
        DataAccessException       ──► 500   (SQL problem)
        anything else             ──► 500   (stack trace printed on server)
```

### Endpoint → component table

| Endpoint | Java handler | DAO / service | Tables touched |
|---|---|---|---|
| `GET /api/health` | inline | — | — |
| `GET /api/cities` | `citiesJson` | `CityDAO.findAll` | `city` |
| `GET /api/movies` | `handleMovies` | `MovieDAO.findAll/findByStatus` | `movie`, `movie_genre`, `movie_cast` |
| `GET /api/movies/{slug}` | `handleMovies` | `MovieDAO.findBySlug` | same + `v_movie_rating` |
| `GET /api/movies/{slug}/reviews` | `handleMovies` | `ReviewDAO.findByMovieSlug` | `review`, `review_tag`, `app_user` |
| `GET /api/shows?movieId=&date=&city=` | `handleShows` | `ShowDAO` | `movie_show`, `theatre`, `city` |
| `GET /api/shows/{id}` | `handleShows` | `ShowDAO.findById` | `movie_show` |
| `GET /api/shows/{id}/seats` | `seatsJson` | `BookingService.getBookedSeats`, `fn_seat_price` | `booking_seat`, `movie_show` |
| `POST /api/bookings` | `handleBookings` | `BookingService.bookTicket` | `booking`, `booking_seat`, `app_user` |
| `GET /api/bookings?email=` | `handleBookings` | `BookingDAO.findByUser` | `booking`, `booking_seat` |
| `GET /api/bookings/{id}` | `handleBookings` | `BookingDAO.findById` | same |
| `POST /api/bookings/{id}/cancel` | `handleBookings` | `BookingService.cancelBooking` | `booking`, `booking_seat` |
| `POST /api/reviews` | `handleReviews` | `ReviewDAO.insert` | `review`, `review_tag`, `app_user` |
| `POST /api/reviews/{id}/vote` | `handleReviews` | `ReviewDAO.addVote` | `review` |
| `DELETE /api/reviews/{id}?email=` | `handleReviews` | `ReviewDAO.deleteOwnReview` | `review`, `review_tag` |

---

## 12. Flowchart — Console Application (what you demo live)

```
java -cp "out;lib/*" noirbox.Main
   │
   ▼
printBanner() ──► printMenu() ──► InputUtil.readInt()  ◄──── loop until 0
   │
   ├─ 1  browseMovies()      → MovieDAO.findAll / findByStatus / searchByTitle
   ├─ 2  viewShows()         → ShowDAO.findByMovieSlugAndDate
   ├─ 3  showSeatMap()       → BookingService.getBookedSeats + category multiplier
   ├─ 4  bookTicket()        → choose JDBC transaction  OR  stored procedure
   │                            ├─ BookingService.bookTicket(...)      (Java transaction)
   │                            └─ StoredProcedureService.bookWithProcedure(...)  (CALL)
   ├─ 5  myBookings()        → BookingDAO.findByUser
   ├─ 6  cancelBooking()     → BookingService.cancelBooking  OR  sp_cancel_booking
   ├─ 7  writeReview()       → ReviewDAO.insert  (trigger sets verdict)
   ├─ 8  reports()           → ReportService: revenue, per-movie counts,
   │                            ratings, CSV export, 2 parallel threads
   ├─ 9  SeatBookingSimulator.run()   → 3 threads, 1 seat, synchronized
   ├─ 10 storedProcedureReports()     → CALL sp_theatre_report / sp_movie_show_report
   └─ 0  exit

Every action is wrapped in try / catch (BookingException | SQLException)
so a wrong input or a taken seat prints a message instead of killing the program.
```

---

## 13. Database Objects and Where Java Calls Them

```
TRIGGERS ────────────────────────────────────────────────────────────────
  trg_booking_seat_after_insert  ON booking_seat AFTER INSERT
      → movie_show.seats_available = seats_available - 1
      fired by: BookingDAO.insertBookingSeat()  (any seat insert, Java or SQL)

  trg_booking_seat_after_delete  ON booking_seat AFTER DELETE
      → movie_show.seats_available = seats_available + 1
      fired by: BookingService.cancelBooking()  /  sp_cancel_booking()

  trg_review_before_insert       ON review BEFORE INSERT
      → clamps rating into 1..10, derives verdict, stamps review_date
      fired by: ReviewDAO.insert()

FUNCTIONS ───────────────────────────────────────────────────────────────
  fn_seat_category(seat)        A/B→PREMIUM  C..F→EXECUTIVE  G..J→NORMAL
  fn_seat_price(show, seat)     show.price × category multiplier
  fn_recommend_percent(movie)   % of reviews with rating ≥ 7
  fn_loyalty_points(user)       points from confirmed spend
      called from: BookingDAO.findSeatPrice(), ApiServer.seatPrice(),
                   v_movie_rating view, console seat map

PROCEDURES ──────────────────────────────────────────────────────────────
  sp_book_ticket(user, show, seats, method, …)  → booking_id
      Java path A: BookingService.bookTicket()  (JDBC transaction)
      Java path B: StoredProcedureService.bookWithProcedure()  (CALL)
  sp_cancel_booking(booking_id)     → deletes seats + status CANCELLED
  sp_theatre_report(city)           → cursor report per theatre
  sp_movie_show_report(movie_id)    → cursor report per show
      called from: StoredProcedureService (console menu 10)

VIEWS ───────────────────────────────────────────────────────────────────
  v_show_details      movie + theatre + city + show, pre-joined
  v_movie_rating      review_count, avg_rating, recommend_percent
  v_booking_summary   booking + user + movie + theatre, one row per purchase
      used by: reports, DBMS demos, SELECT * FROM v_booking_summary
```

**Why this matters (rubric: integration):** the Java layer is *thin* on purpose. Price and verdict are not duplicated in Java, so there is no way for the console, the website and a raw SQL session to disagree.

---

## 14. Concurrency — the two-level guarantee

```
              LEVEL 1: inside the JVM                    LEVEL 2: inside MySQL
        ┌───────────────────────────────┐        ┌────────────────────────────────┐
        │ SeatBookingSimulator          │        │ SELECT … FOR UPDATE            │
        │   synchronized reserve(seat)  │        │   → row lock on movie_show     │
        │   check + insert = atomic     │        │ UNIQUE(show_id, seat_no)       │
        │   ExecutorService(3 threads)  │        │   → second INSERT cannot exist │
        └───────────────────────────────┘        └────────────────────────────────┘
                     │                                        │
                     └──────── same principle ────────────────┘
                        "check then act" must be atomic
```

Demo output (console option 9):

```
Three users are trying to book seat A1 at the same time...
Aarav  -> BOOKED seat A1
Meghna -> seat A1 already taken
Zoya   -> seat A1 already taken
Finally booked seats: [A1]
Only ONE booking is possible, so the seat is never sold twice.
```

API demo (two terminals):

```
curl -i -X POST localhost:8080/api/bookings -d "email=a@x.com&name=A&showId=199&seats=A1&method=UPI"   # 201
curl -i -X POST localhost:8080/api/bookings -d "email=b@x.com&name=B&showId=199&seats=A1&method=UPI"   # 409
```

---

## 15. Deployment / Runtime View

### Local (what you run in the lab)

```
┌──────────────────────┐   :5173    ┌──────────────────────┐   :8080   ┌──────────────┐
│ Vite dev server      │ ─────────► │ noirbox.api.ApiMain  │ ────────► │ MySQL 8      │
│ React SPA            │  fetch     │ (JDK HttpServer)     │  JDBC     │ noirbox_db   │
│ npm run dev          │            │ serve.bat            │           │ localhost    │
└──────────────────────┘            └──────────────────────┘           └──────────────┘

Console (no browser needed):
  run.bat  →  javac -d out @sources.txt  →  java -cp "out;lib/*" noirbox.Main
```

### Deployed (public demo)

```
Browser ──https──► Cloudflare Worker (hosted/worker.js)
                        │  same /api contract, same JSON shapes
                        ▼
                   D1 (SQLite) — noirbox-db
                        │  same table names: movie, movie_show,
                        ▼  booking, booking_seat, review, app_user
                   Static React build (hosted/public)
```

The front-end switches backend with **one variable**: `VITE_API_URL` (default `http://localhost:8080/api`). That is the concrete proof that the Java service layer is the real system and the website is only a client.

---

## 16. Course-Concept → File Map (rubric 4: 6 marks)

| Course concept | Where it is demonstrated |
|---|---|
| **Classes & objects** | 6 model POJOs (`Movie` 22 fields, `Booking` 18, `Show` 14, `Review` 16, `User`, `City`) |
| **Encapsulation** | every model field `private` + getters/setters; `DBConnection` private constructor |
| **Inheritance** | `SeatUnavailableException extends BookingException extends Exception` |
| **Polymorphism / interfaces** | `JdbcHelper.RowMapper<T>` functional interface, implemented by a lambda in each DAO |
| **Abstraction** | `ApiServer` never sees SQL; `BookingDAO` never sees HTTP |
| **Packages** | `noirbox.{api, model, dao, db, service, concurrent, exception, util}` |
| **Collections** | `List<Movie>`, `Map<String,Long>` (reports), `Set<String>` (`SeatBookingSimulator`), `Optional<Booking>` |
| **Generics** | `JdbcHelper.query(String, RowMapper<T>, Object...) : List<T>` |
| **Exception handling** | custom checked exceptions + `try/catch/finally`, `try-with-resources` on every `Connection`/`PreparedStatement`/`ResultSet` |
| **JDBC** | `DriverManager`, `PreparedStatement` (all params bound), `CallableStatement`, `getGeneratedKeys`, `setAutoCommit(false)`, `commit`, `rollback` |
| **Transactions** | `BookingService.bookTicket()` / `cancelBooking()` — one atomic unit each |
| **Concurrency** | `SeatBookingSimulator` (`synchronized`, `ExecutorService`, `awaitTermination`), `ReportService.runReportsConcurrently()` (`Callable` + `Future`) |
| **File handling** | `ReportService.exportBookingsCsv()` — `Files.createDirectories`, `BufferedWriter`, try-with-resources |
| **Streams & lambdas** | `groupingBy`, `counting`, `Comparator.comparingDouble`, `filter/map/mapToDouble/sum`, `toList()` |
| **Switch expressions** | `Main` menu dispatch, seat-category multiplier, payment-method mapping |
| **Date/Time API** | `LocalDate`, `LocalTime`, `LocalDateTime`, `DateTimeFormatter` (`hh:mm a`) |
| **Networking (bonus)** | `com.sun.net.httpserver.HttpServer` + `Executors.newFixedThreadPool(8)` |
| **DBMS concepts** | normalisation (3NF + multi-valued tables), `UNIQUE`, `FOREIGN KEY`, views, triggers, stored procedures, functions, cursors, `FOR UPDATE` |

---

## 17. Rubric Alignment (CE-3 notice, 25 marks)

| Rubric component | Marks | Where it is covered |
|---|---|---|
| 1. Problem statement | 3 | §1 — specific, feasible, users and need identified |
| 2. Objectives and scope | 2 | §2 (8 measurable objectives) and §3 (in / out of scope) |
| 3. Design & prototype | 9 | §5 architecture, §6 packages, §7 ERD, §8–§12 flowcharts; working module = booking + cancellation + reviews |
| 4. Integration of course concepts | 6 | §16 concept → file map (OOP, collections, exceptions, JDBC, concurrency, files, streams) |
| 5. Code quality, progress, docs | 5 | layered packages, `PreparedStatement` everywhere, README + `docs/Java_Report.md` + `docs/DBMS_Report.md` + `docs/Viva_QA.md`, git history |

---

## 18. Five-Minute Demo Script

1. **Start the stack** — `serve.bat` (API on 8080) and `npm run dev` (site on 5173); show `GET /api/health` → `{"status":"ok"}`.
2. **Show the data model** — `SHOW TABLES;` then `SELECT * FROM booking_seat;` (this is the table that stores reserved seats).
3. **Book a seat on the website** — pick a show, select A1, pay → `NBX-000xx`. Immediately run `SELECT * FROM booking_seat WHERE show_id=…;` → the row exists, priced by `fn_seat_price`.
4. **Prove availability is trigger-driven** — `SELECT seats_available FROM movie_show WHERE show_id=…;` is one less, and you never wrote an UPDATE.
5. **Prove no double-booking** — second `curl` for the same seat → **409**; the seat map on a second browser/phone greys it out within 5 s (polling).
6. **Cancel** — from My Bookings → seat turns green again; `booking_seat` row gone, `booking.booking_status='CANCELLED'`.
7. **Console app** — `run.bat`, option 3 (seat map), option 4 (book via JDBC transaction), option 10 (stored procedures), option 9 (3 threads, one seat — synchronization).
8. **Reports** — option 8: revenue, bookings per movie, audience ratings, CSV written to `reports/`.
9. **Reviews** — post a review; the verdict is set by `trg_review_before_insert`, and `v_movie_rating` recalculates the average.

### Likely viva questions (short answers)

- **Where are booked seats stored?** In `booking_seat`, one row per seat, unique on `(show_id, seat_no)`.
- **Why not store seats as a comma string in `booking`?** Then the DB could not enforce uniqueness, you could not price per seat, and cancelling one seat would need string surgery.
- **Who updates `seats_available`?** The triggers — never Java.
- **Why `FOR UPDATE`?** To serialise two concurrent bookings of the same show so the availability check cannot go stale between read and insert.
- **What happens if the second seat insert fails?** `SQLIntegrityConstraintViolationException` → `rollback()` → the earlier seat insert is undone → caller gets 409. Nothing is half-booked.
- **Checked vs unchecked exceptions here?** `BookingException`/`SeatUnavailableException` are checked (business rules the caller must handle); `DataAccessException` is unchecked (wraps `SQLException` so DAOs stay readable).
- **Why two front-ends?** To prove the service layer is reusable and to satisfy both the Java and the DBMS evaluation without duplicating logic.
- **SQL injection?** Every statement is a `PreparedStatement` with bound parameters; no SQL is built from user input.
- **Where is the connection closed?** try-with-resources on `Connection`, `PreparedStatement` and `ResultSet` in every DAO / service method.
