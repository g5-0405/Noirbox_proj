# NOIRBOX — Java Application Report

**Programming in Java (25CSE0202) — Continuous Evaluation 4: Project Milestone**
Semester III, Batch 2025, B.E. CSE

| | |
|---|---|
| **Project title** | NOIRBOX — Online Movie Ticket Booking System |
| **Submitted By** | Devansh (2510991468), Ruhaan (2510990135), Bhavesh (2510990436), Keshav Gupta (2510990405) |
| **Supervised by** | ______________________________ |
| **Technology** | Java 17, JDBC, MySQL 8, (frontend: React + Vite) |
| **Folder** | `java-app/` |

**Team members**

| # | Name | Roll number |
|---|---|---|
| 1 | Devansh | 2510991468 |
| 2 | Ruhaan | 2510990135 |
| 3 | Bhavesh | 2510990436 |
| 4 | Keshav Gupta | 2510990405 |

---

## 1. Problem Statement

A cinema website lets a customer browse movies, choose a show, pick seats and pay. The
frontend of this project (`Project-1-main/`) already does that but stores everything in
the browser. A real booking system needs a **server-side program and a database**, so
that bookings survive a browser refresh, two customers cannot book the same seat, and
the manager can produce revenue reports.

This milestone implements that server side in **Java using JDBC and MySQL**. The Java
application performs the same steps as the website:

```
login (email) -> browse movies -> choose show by date -> see seat map and prices
-> book seats -> view my bookings -> cancel a booking -> write a review -> reports
```

### 1.1 Where the Java code sits in the project

```
                    VISITOR (web browser)
                             |
                             | picks a city, a movie, a show, the seats and pays
                             v
            +-------------------------------+
            | REACT WEBSITE                 |   Front End part  (25CSE0203)
            | Project-1-main/               |
            | shows the pages, sends JSON   |
            +---------------+---------------+
                            |  HTTP request: /api/...
                            v
            +-------------------------------+
            | JAVA API                      |   Java part  (25CSE0202)
            | java-app/                     |
            | checks the rules, saves data  |
            +---------------+---------------+
                            |  JDBC + SQL
                            v
            +-------------------------------+
            | MYSQL DATABASE                |   DBMS part  (24CSE0209)
            | database/  noirbox_db         |
            | 12 tables, 3 views,           |
            | 3 triggers, 8 routines        |
            +-------------------------------+
```

**Figure 1.1 — how the three parts of the project are connected.**

The Java program is the middle layer. It receives a request from the website or from the
console, applies the business rules, and talks to MySQL only through JDBC.

## 2. Objectives and Scope

| # | Objective | Measured by |
|---|---|---|
| 1 | Store every booking in MySQL through JDBC | booking rows in `booking` / `booking_seat` |
| 2 | Never sell the same seat twice | `UNIQUE(show_id, seat_no)` + transaction rollback |
| 3 | Use object-oriented design | one class per entity, service and DAO layers |
| 4 | Handle all user input without crashing | `InputUtil` validation + custom `BookingException` |
| 5 | Produce reports quickly | Streams/Collectors + thread pool + CSV export |
| 6 | Keep the code explainable | small classes, no framework, plain JDBC |

**Out of scope:** Spring Boot or any other framework, real payment gateways,
password-based authentication. The React frontend stays a separate program; the Java
application is the database-backed implementation of the same use cases.

## 3. Class and Package Structure

```
java-app/
├── config/db.properties        JDBC url, user, password (not hard-coded)
├── lib/                        mysql-connector-j-8.x.jar goes here
├── run.bat / run.sh            compile + run scripts
└── src/noirbox/
    ├── Main.java               menu-driven console application
    ├── model/                  Movie, Show, Booking, Review, User, City
    ├── dao/                    MovieDAO, ShowDAO, BookingDAO, ReviewDAO, CityDAO
    ├── service/                BookingService, ReportService, StoredProcedureService
    ├── db/                     DBConnection, JdbcHelper, DataAccessException
    ├── api/                    ApiServer, ApiMain, Json (HTTP API for the website)
    ├── exception/              BookingException, SeatUnavailableException
    ├── concurrent/             SeatBookingSimulator
    └── util/                   InputUtil
```

| Class | Responsibility |
|---|---|
| `Main` | prints the menu, reads the choice, calls the right service, catches errors |
| `DBConnection` | reads `db.properties`, loads the driver, opens a `Connection` |
| `JdbcHelper` | generic `query(sql, RowMapper, params...)` and `update(...)` helpers |
| `MovieDAO` | SELECT on movie / movie_genre |
| `ShowDAO` | JOIN query for shows with theatre and city |
| `BookingDAO` | booking + seat inserts inside an open transaction; seat lookups |
| `ReviewDAO` | reviews, review tags, user login by email |
| `BookingService` | one JDBC transaction for booking and for cancellation |
| `ReportService` | Streams, Comparator, CSV export, ExecutorService reports |
| `StoredProcedureService` | `CallableStatement` calls to the MySQL procedures |
| `SeatBookingSimulator` | three threads reserving the same seat, `synchronized` method |
| `InputUtil` | validated console input (never throws to the user) |
| `ApiServer` | routes `/api/...` requests, parses form bodies, writes JSON, sets HTTP status codes |
| `Json` | small JSON writer (escaping, arrays, numbers) |
| `ApiMain` | starts the HTTP server on port 8080 |

### Data flow of a booking

```
Main.bookTicket()
   -> InputUtil.readSeats()                 validate "C1,C2"
   -> BookingService.bookTicket(user, show, seats, method)
        connection.setAutoCommit(false)
        SELECT seats_available ... FOR UPDATE      (lock the show row)
        SELECT fn_seat_price(show, seat)           (price from MySQL)
        INSERT INTO booking ...
        INSERT INTO booking_seat ...               (trigger: seats_available - 1)
        connection.commit()                        (or rollback on error)
   -> console prints booking id, seats, total
```

## 4. Mapping of Course Concepts

| Java concept (CO) | Where it is used |
|---|---|
| HTTP handling / REST | `ApiServer` (routing, query/form parsing, JSON, 404/409/500) |
| Classes, objects, constructors, encapsulation | `model/` classes with private fields and getters/setters |
| Inheritance | `DataAccessException extends RuntimeException`, `BookingException extends Exception` |
| Interfaces | `JdbcHelper.RowMapper<T>` (functional interface) |
| Method overloading | `DataAccessException` constructors, `InputUtil.readInt/readLine/readDate` |
| String handling | `String.format`, `String.join`, `StringBuilder` in the seat map |
| Wrapper classes / parsing | `Integer.parseInt`, `Double.parseDouble` in `InputUtil` |
| Arrays | `String[] rows`, `String[] users` in the simulator |
| Collections: List / Map / Set | `List<Show>`, `Map<String,Long>`, `Set<String>` booked seats |
| Comparator / Comparable | `Comparator.comparingDouble(Booking::getTotalAmount).reversed()` |
| Iterators / enhanced for | reported lists, `for (Future<String> future : futures)` |
| Exception handling (checked / unchecked) | `BookingException`, `DataAccessException`, try-with-resources everywhere |
| Custom exception | `BookingException` |
| Multithreading: Thread / Runnable / ExecutorService | `SeatBookingSimulator` with `Executors.newFixedThreadPool(3)` |
| Synchronization | `synchronized boolean reserve(String seat)` |
| `sleep()`, `join()`-style waiting | `awaitTermination`, `Thread.sleep` in report tasks |
| JDBC: DriverManager, Connection | `DBConnection.getConnection()` |
| Statement / PreparedStatement | all DAO queries use `?` placeholders |
| ResultSet, typed getters | `getInt`, `getString`, `getDouble`, `getDate` in the mappers |
| Transactions | `setAutoCommit(false)`, `commit()`, `rollback()` in `BookingService` |
| Lambda expressions | `resultSet -> resultSet.getString("seat_no")`, `this::mapMovie` |
| Stream API | `filter`, `map`, `sorted`, `limit`, `mapToDouble`, `collect(groupingBy)` |
| Generics | `JdbcHelper.query(...)` returns `List<T>` using `RowMapper<T>` |
| File handling | `BufferedWriter` + `Files.newBufferedWriter` CSV export in `ReportService` |

## 5. Setup and Run

**Step 1 — database.** Create the schema and sample data (see `database/README.md`):

```
mysql -u root -p < database/01_schema.sql
mysql -u root -p < database/02_triggers.sql
mysql -u root -p < database/03_sample_data.sql
mysql -u root -p < database/04_procedures_functions.sql
```

**Step 2 — driver.** `java-app/lib/mysql-connector-j-8.4.0.jar` is already included.
If it is missing, download `mysql-connector-j-8.x.jar` from
<https://dev.mysql.com/downloads/connector/j/> and copy it into `java-app/lib/`.

**Step 3 — password.** Edit `java-app/config/db.properties`:

```
db.url=jdbc:mysql://localhost:3306/noirbox_db
db.user=root
db.password=your_mysql_password
```

**Step 4 — run.** From the `java-app` folder:

```
run.bat          console application (noirbox.Main)
serve.bat        HTTP API on port 8080 (noirbox.api.ApiMain)
./run.sh, ./serve.sh   same on Linux / macOS / Git Bash
```

The scripts compile every file in `src` into `out` and start the chosen entry point.
Start `serve.bat` before opening the React website.

## 6. How the Program Works

The console program is a menu loop. Every choice calls one service method:

```
Main.printMenu()
   |
   |-- 1..5  browse, shows, seat map, book, my bookings
   |             |
   |             v
   |        BookingService / MovieDAO / ShowDAO
   |             |
   |             v
   |        JdbcHelper.query() or update()  ->  PreparedStatement  ->  MySQL
   |
   |-- 6     cancel    -> BookingService.cancelBooking()  (one transaction)
   |-- 7     review    -> ReviewDAO.insert()  (trigger sets the verdict)
   |-- 8     reports   -> ReportService  (streams, CSV file, two threads)
   |-- 9     race test -> SeatBookingSimulator  (three threads, one seat)
   -- 10    cursors   -> StoredProcedureService  (CALL sp_theatre_report)
```

Every choice runs inside `try / catch`, so a wrong number or a taken seat prints a short
message and the menu comes back. Starting `serve.bat` runs the same services behind the
HTTP API: `ApiServer` reads the path, calls the same `BookingService`, and writes JSON.

A booking therefore always follows one path:

1. The user chooses a show and seats.
2. `BookingService` opens one connection with `setAutoCommit(false)`.
3. It locks the show row with `SELECT ... FOR UPDATE` and reads each price with
`fn_seat_price`.
4. It inserts the `booking` row, then one `booking_seat` row per seat.
5. It commits, or it rolls back and throws `SeatUnavailableException` when a seat is
already taken.

## 7. Current Status and Evidence

| Item | Status |
|---|---|
| Database schema, triggers, procedures, use-case queries | complete (`database/`) |
| Java model, DAO, service, util, concurrency classes | complete, compiles with `javac -Xlint:all` |
| Console prototype with input validation | complete |
| Reports + CSV export | complete |
| Documentation and viva answers | `docs/` |
| Test suite | complete — `java-app/run-tests.bat` (26 checks, all pass) |
| Screenshots and figures | not used in this report; the evidence is the commands and the test output |

Progress evidence: the folders `database/`, `java-app/src/`, `docs/` and the README
files show the work done for this milestone; each class has a header comment explaining
its purpose so the code can be walked through during the viva.

## 8. Tests (Continuous Evaluation 4)

The test suite needs no extra library. Every check prints `PASS` or `FAIL`, and the
program exits with code 1 if any check fails, so the result is easy to show in the viva.

```
cd java-app
run-tests.bat        (Windows)
./run-tests.sh       (Linux / macOS / Git Bash)
```

| Group | What is checked | Why it matters |
|---|---|---|
| Seat validation | `A1`, `A12`, `J14` accepted; `A13`, `J15`, `K1`, `A0`, `a1`, empty text rejected | the API and the console use the same seat rules as the website |
| JSON writer | quotes, backslash, newline, `null`, arrays, whole and decimal numbers | the website cannot read broken JSON |
| Custom exceptions | message is kept and the type is checked | errors reach the user as clear text |

Last run: **26 passed, 0 failed** (`RESULT: ALL TESTS PASSED`).
### Rubric mapping — Continuous Evaluation 4 (25 marks)

| Rubric line | Marks | Where it is shown |
|---|---|---|
| Functional completeness and integration | 7 | `run.bat` (console) and `serve.bat` (REST API) use the same `BookingService` |
| Reliability, testing, code quality | 4 | `test/NoirboxTests.java`, `InputUtil` validation, custom exceptions |
| GitHub, documentation, setup | 4 | `README.md` setup steps, this report, commits |
| Demonstration and explanation | 4 | section 6 demo script |
| Technical understanding and design | 4 | section 3 class structure, section 4 concept table |
| Communication and individual understanding | 2 | section 4 concept table and section 6, each member explains one package |
