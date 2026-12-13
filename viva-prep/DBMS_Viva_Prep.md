# NOIRBOX — DBMS Viva Prep (24CSE0209)

**Read this twice. It takes about 40 minutes. Everything you need is here.**

NOIRBOX is a cinema ticket booking system. This booklet is only about the **database**.

---

## 1. The 30-second answer (learn this by heart)

> "Our project is an online movie ticket booking system called NOIRBOX. The database has
> 12 tables in third normal form, 3 views, 3 triggers and 8 stored programs. A customer
> picks a show and some seats, and a stored procedure saves the booking inside one
> transaction, so the same seat can never be sold twice. The database also calculates the
> seat price with a function, and triggers keep the seat count correct by themselves."

---

## 2. How the whole project is connected

```
                    VISITOR (web browser)
                             |
                             | picks a city, a movie, a show, the seats and pays
                             v
            +-------------------------------+
            | REACT WEBSITE                 |   Front End part
            | shows the pages, sends JSON   |
            +---------------+---------------+
                            |  HTTP request: /api/...
                            v
            +-------------------------------+
            | JAVA API                      |   Java part
            | checks the rules, saves data  |
            +---------------+---------------+
                            |  JDBC + SQL
                            v
            +-------------------------------+
            | MYSQL DATABASE                |   DBMS part  <-- your subject
            | 12 tables, 3 views,           |
            | 3 triggers, 8 routines        |
            +-------------------------------+
```

Say this: "My subject is the bottom box. Everything above it stores its data here."

---

## 3. Ten words you must know

| Word | What it means in one line |
|---|---|
| **Table** | One list of one thing. `movie` holds movies, `booking` holds bookings. |
| **Primary key (PK)** | The column that is different for every row. `movie_id`. |
| **Foreign key (FK)** | A column that points to the PK of another table. `booking.show_id` points to `movie_show`. |
| **Unique key** | A rule that the same value cannot appear twice. `(show_id, seat_no)` stops double booking. |
| **Normalization** | Splitting the data into small tables so that nothing is copied. |
| **Join** | A query that puts rows of two tables side by side, using the FK. |
| **View** | A saved query. It has no rows of its own. |
| **Trigger** | Code that runs by itself when a row is inserted or deleted. |
| **Stored procedure** | A named block of SQL that you call with `CALL`. It can have loops and IF. |
| **Transaction** | A group of changes that all happen, or none happen. |
| **ACID** | Atomicity, Consistency, Isolation, Durability: the four promises of a transaction. |
| **Index** | A sorted list that makes a search fast, like the index of a book. |

---

## 4. The 12 tables (do not memorize all columns)

| Table | What it holds |
|---|---|
| `city` | cities |
| `theatre` | cinemas, each one belongs to a city |
| `movie` | films: title, language, duration, status, poster |
| `movie_genre` | the genres of a movie (one row per genre) |
| `movie_cast` | the actors of a movie |
| `movie_show` | one screening: movie + theatre + date + time + price + seats left |
| `app_user` | customers, email is unique |
| `booking` | one purchase: user, show, amount, payment method, status |
| `booking_seat` | one seat of one booking, with its price |
| `review` | rating 1 to 10, headline, text, likes |
| `review_tag` | tags of a review |
| `audit_log` | who changed what, written by the triggers |

**Why two booking tables?** `booking` is one row per **purchase** (money, user, status).
`booking_seat` is one row per **seat**. The seat is the thing that can clash, so the unique
key `(show_id, seat_no)` sits on `booking_seat`.

**Why `movie_genre` is separate?** A movie has many genres. If we kept them in one column
like "Action, Thriller", the column would hold two values. That breaks the first normal
form. One row per genre fixes it.

---

## 5. Normalization (they always ask this)

One sentence: "We started with one big table and split it step by step until there was no
repeated data."

| Step | Problem | Fix |
|---|---|---|
| **1NF** | `genres` and `seats` held many values in one cell | made `movie_genre`, `booking_seat`, `review_tag` |
| **2NF** | a non-key column depended on part of a key | no table has a partial dependency now |
| **3NF** | `theatre` stored `city_name`, which depends on `city_id` | moved city data to `city`, `theatre` keeps only `city_id` |
| **BCNF** | every determinant must be a key | checked every table, all pass |

The bad table we started from:

```
BOOKING_SHEET(booking_id, user_name, user_email, movie_title, genres,
              theatre_name, city, show_date, show_time, seats, total)
```

Problems: repeated data, many values in one column, and changing a city name would mean
changing hundreds of rows.

---

## 6. How a booking works (the main flow)

```
visitor clicks Pay
      |
      v
website sends POST /api/bookings
      |
      v
Java API calls sp_book_ticket(user, show, 'A9,A10', 'UPI', ...)
      |
      v
1. START the transaction
2. SELECT ... FOR UPDATE on the show row      <- row lock, no one else can change it
3. read the price of each seat with fn_seat_price()
4. INSERT INTO booking
5. INSERT INTO booking_seat for each seat     <- trigger: seats_available = seats_available - 1
6. COMMIT
      |
      v
if any step fails -> ROLLBACK, nothing is saved
```

**The double booking answer:** "Two people can click the same seat. The first transaction
locks the show row and commits. The second one waits, then the unique key on
`(show_id, seat_no)` rejects the insert, so the procedure rolls back and the website gets
HTTP 409. The seat is sold only once."

---

## 7. The 8 stored programs and 3 triggers

| Name | Type | What it does |
|---|---|---|
| `fn_seat_category(seat)` | function | A-B -> Premium, C-F -> Executive, G-J -> Normal |
| `fn_seat_price(show, seat)` | function | base price x 1.55 / 1.20 / 1.00 |
| `fn_recommend_percent(movie)` | function | % of reviews with rating 8 or more |
| `fn_loyalty_points(user)` | function | 1 point for every 100 rupees spent |
| `sp_book_ticket(...)` | procedure | the whole booking, one transaction, `FOR UPDATE`, `WHILE`, handler |
| `sp_cancel_booking(...)` | procedure | deletes the seat rows, sets status `CANCELLED` |
| `sp_theatre_report(city)` | procedure | cursor over the theatres of a city |
| `sp_movie_show_report(movie)` | procedure | cursor over the shows of a movie |

| Trigger | When | What it does |
|---|---|---|
| `trg_booking_seat_after_insert` | after a seat is booked | seat count - 1, write audit row |
| `trg_booking_seat_after_delete` | after a seat is removed | seat count + 1, write audit row |
| `trg_review_before_insert` | before a review is saved | rejects a rating outside 1-10, sets the verdict |

Good line: "Nobody changes `seats_available` by hand. Only the triggers do, so the count
can never be wrong."

---

## 8. Numbers to remember

| Thing | Number |
|---|---|
| Tables | 12 |
| Views | 3 (`v_show_details`, `v_movie_rating`, `v_booking_summary`) |
| Triggers | 3 |
| Functions | 4 |
| Procedures | 4 |
| Use cases in the report | 17 |
| Sample data | 12 movies, 309 shows, 4 bookings, 6 seats |
| Seats in one show | 136 |
| MySQL version | 8.0.46, InnoDB, utf8mb4 |

---

## 9. The commands to show live

Full list with expected output: `database/DBMS_DEMO_COMMANDS.md`. The short version:

```sql
USE noirbox_db;
SHOW TABLES;                                   -- 12 tables
SHOW FULL TABLES WHERE Table_type = 'VIEW';    -- 3 views
SHOW TRIGGERS;                                 -- 3 triggers
SHOW PROCEDURE STATUS WHERE Db = 'noirbox_db';  -- 4 procedures
SHOW VARIABLES LIKE 'datadir';                 -- where the files are on the disk
SELECT COUNT(*) FROM booking;                  -- rows really stored

SELECT seats_available FROM movie_show WHERE show_id = 1;   -- before
CALL sp_book_ticket(1, 1, 'A9', 'UPI', @id, @total);
SELECT @id, @total;
SELECT seats_available FROM movie_show WHERE show_id = 1;   -- after: one less
SELECT * FROM audit_log ORDER BY log_id DESC LIMIT 1;       -- trigger proof

CALL sp_book_ticket(2, 1, 'A9', 'UPI', @x, @y);             -- ERROR 1062: duplicate
CALL sp_cancel_booking(@id, @msg);                          -- seats come back
EXPLAIN SELECT * FROM movie_show WHERE movie_id = 1 AND show_date = CURDATE();
```

`SHOW VARIABLES LIKE 'datadir';` answers "where is everything stored". The answer is a
folder, and each table is one `.ibd` file inside `noirbox_db`.

---

## 10. Twelve questions the teacher will ask

**1. What is a primary key?**
A column that is unique and not empty for every row. It identifies the row.

**2. What is a foreign key?**
A column that refers to the primary key of another table. It stops a booking that points
to a show that does not exist.

**3. What is a candidate key?**
Any column or group that could be the primary key. `email` in `app_user` is one.

**4. Difference between primary key and unique key?**
The primary key allows no NULL and there is only one per table. A unique key can allow
NULL and a table can have many.

**5. What is a view? Where is it used?**
A saved SELECT. `v_show_details` joins show + movie + theatre + city for the show listing
page. It makes the query shorter and hides the joins.

**6. What is a trigger? Give one from your project.**
Code that runs automatically on INSERT, UPDATE or DELETE. Our insert trigger on
`booking_seat` reduces `seats_available` and writes to `audit_log`.

**7. Trigger versus stored procedure?**
A procedure is called by a person or a program with `CALL`. A trigger is called by the
database itself when the data changes.

**8. What is a transaction? What is ACID?**
A transaction is a group of changes that succeed or fail together. Atomicity (all or
nothing), Consistency (rules always true), Isolation (transactions do not see each
other's half work), Durability (a committed change survives a crash).

**9. How do you stop double booking?**
Three things: the unique key on `(show_id, seat_no)`, the `SELECT ... FOR UPDATE` row
lock, and the rollback in the procedure.

**10. What is an index? Why did you make one?**
A sorted structure that makes a search fast. `idx_show_movie_date` makes "shows of this
movie on this date" fast. `EXPLAIN` shows the query uses it.

**11. Difference between WHERE and HAVING?**
`WHERE` filters rows before grouping. `HAVING` filters groups after `GROUP BY`.

**12. What is DCL?**
Data Control Language: `GRANT` and `REVOKE`. We show a limited user that can read but not
delete.

---

## 11. If your mind goes blank

Say these three lines. They are always true for this project:

1. "Twelve tables, third normal form, so no data is repeated."
2. "One seat is sold once, because of a unique key, a row lock and a rollback."
3. "The triggers and the procedures keep the rules inside the database, not only in the
   code."

---

## 12. Files to open if the teacher says "show me"

| They ask | You open |
|---|---|
| the tables | `database/01_schema.sql` |
| the triggers | `database/02_triggers.sql` |
| the sample data | `database/03_sample_data.sql` |
| functions and procedures | `database/04_procedures_functions.sql` |
| the 17 queries | `database/05_use_cases.sql` |
| the commands to show | `database/DBMS_DEMO_COMMANDS.md` |
| the full report | `docs/DBMS_Report.pdf` |
