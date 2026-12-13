# NOIRBOX — Java Viva Prep (25CSE0202)

**Read this twice. It takes about 40 minutes. Everything you need is here.**

NOIRBOX is a cinema ticket booking system. This booklet is only about the **Java program**.

---

## 1. The 30-second answer (learn this by heart)

> "Our project is an online movie ticket booking system. The Java program is the server
> side. It reads and writes the MySQL database with JDBC, applies the business rules in a
> service layer, and gives the website a REST API. It also runs as a console menu. The
> main rule is one seat is never sold twice, and we prove it with a transaction and a
> thread test."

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
            | JAVA API                      |   Java part  <-- your subject
            | checks the rules, saves data  |
            +---------------+---------------+
                            |  JDBC + SQL
                            v
            +-------------------------------+
            | MYSQL DATABASE                |   DBMS part
            | 12 tables, 3 views,           |
            | 3 triggers, 8 routines        |
            +-------------------------------+
```

---

## 3. What the program does (5 steps)

1. **Log in.** The user types an email. If it is new, the program creates the customer.
2. **Browse.** The program lists the movies and, for a movie and a date, the shows.
3. **Pick seats.** It prints a 136-seat map and marks the seats that are already booked.
4. **Book.** It saves the booking in one transaction and prints the booking id and total.
5. **After.** The user sees "My bookings", can cancel, can write a review, and can print
   reports.

The same steps also run behind an HTTP API on port 8080, so the website uses the same
Java code.

---

## 4. Twelve words you must know

| Word | What it means in one line |
|---|---|
| **Class** | A blueprint. `Movie` is a class, one movie is an object of it. |
| **Object** | One real thing made from a class. |
| **Encapsulation** | Private fields with public getters and setters. |
| **Inheritance** | One class takes the fields of another. `SeatUnavailableException extends BookingException`. |
| **Polymorphism** | The same call does the right thing for each object. |
| **Interface** | A promise of methods. `Runnable`, and our `RowMapper<T>`. |
| **Collection** | A group of objects: `List`, `Map`, `Set`. |
| **JDBC** | The Java API that talks to a database. |
| **PreparedStatement** | A SQL statement with `?`, filled later. It also stops SQL injection. |
| **Transaction** | A group of changes that all succeed or none happen. |
| **Thread** | A second path of work inside one program. |
| **Stream / lambda** | A short way to filter and change a list: `list.stream().filter(...)`. |

---

## 5. The layers (draw this on the board)

```
Main (console)          ApiServer (port 8080)      <- one door in, two handles
        \                    /
         v                  v
        service/   BookingService, ReportService, StoredProcedureService
                          |
                          v
        dao/       MovieDAO, ShowDAO, BookingDAO, ReviewDAO, CityDAO
                          |
                          v
        db/        DBConnection, JdbcHelper, DataAccessException
                          |
                          v
                    MySQL database
```

**Rule:** a layer only calls the layer below it. The console and the API both use the same
`BookingService`, so there is only one copy of the booking rule.

**Why layers?** If the database changes, only `DBConnection` changes. If a rule changes, only
the service changes. And the same service can be used by two different front-ends.

---

## 6. The booking code (the most important part)

```
BookingService.bookTicket(userId, showId, seats, method)
   |
   |-- seats empty?            -> BookingException
   |-- seat already booked?    -> SeatUnavailableException  (HTTP 409)
   |
   |-- connection.setAutoCommit(false)        <- transaction starts
   |-- SELECT seats_available ... FOR UPDATE  <- locks the show row
   |-- SELECT fn_seat_price(show, seat)       <- price from a MySQL function
   |-- INSERT INTO booking (...)
   |-- INSERT INTO booking_seat (...) x n     <- the trigger lowers the seat count
   |-- connection.commit()
   |
   `-- any error -> connection.rollback()
```

**Say this:** "The connection is in one transaction. If the second insert fails, the
rollback removes the first insert too, so there is never a half booking."

**Why `FOR UPDATE`?** It puts a lock on the show row. The second user waits until the first
one commits, then sees the seat as taken.

---

## 7. The Java topics in the syllabus, and where we used them

| Topic | Where it is in our code |
|---|---|
| Class, object, constructor | every class in `model/` |
| Encapsulation | private fields + getters/setters in `model/` |
| Inheritance | `SeatUnavailableException extends BookingException` |
| Interface | `Runnable` in `SeatBookingSimulator`, `RowMapper<T>` in `JdbcHelper` |
| String handling | `String.format`, `String.join`, `StringBuilder` in the seat map |
| Wrapper classes | `Integer.parseInt` in `InputUtil` |
| Arrays | `String[] rows` in the simulator |
| Collections | `List<Movie>`, `Map<String, Long>`, `Set<String>` of booked seats |
| Comparator | `Comparator.comparingDouble(...).reversed()` in reports |
| Exceptions | `try`-with-resources, custom `BookingException`, `DataAccessException` |
| Threads | `ExecutorService` with 3 threads in `SeatBookingSimulator` |
| Synchronization | `synchronized reserve(String seat)` |
| JDBC | `DriverManager`, `PreparedStatement`, `ResultSet`, `CallableStatement` |
| Lambda and streams | `filter`, `map`, `sorted`, `collect` in `ReportService` |
| Generics | `List<T> query(String sql, RowMapper<T> mapper)` |
| File handling | CSV export with `BufferedWriter` |

---

## 8. Threads: the race test (menu option 9)

Three threads try to book seat `A1` at the same time.

- The method `reserve()` is `synchronized`, so only one thread runs it at a time.
- The first thread gets the seat, the other two get "already booked".
- Result: **one success, two failures.** Exactly what a real cinema needs.

**Why synchronized?** It makes a method run for one thread at a time. It stops two threads
from changing the same seat at the same moment.

**Why a second proof in SQL?** The database has its own protection: the unique key and the
row lock. If someone opens MySQL directly, the rule still holds.

---

## 9. Numbers to remember

| Thing | Number |
|---|---|
| Java version | 17 LTS |
| Packages | 8 (`model`, `dao`, `db`, `service`, `api`, `concurrent`, `exception`, `util`) |
| REST endpoints | 15 |
| API port | 8080 |
| Console menu options | 10 |
| Test checks | 26, all pass |
| Seats in a map | 136, rows A to J |
| Convenience fee | 28 rupees per ticket |
| Seat price | base x 1.55 / 1.20 / 1.00 |

---

## 10. How to run it (30 seconds, no mistakes)

```bat
cd java-app
run.bat            console menu
serve.bat          REST API on http://localhost:8080/api
run-tests.bat      the 26 checks
```

The MySQL database must be loaded first. The URL and password are in
`java-app/config/db.properties`. The MySQL connector jar is in `java-app/lib/`.

Check it works: open <http://localhost:8080/api/health>. You should see
`{"status":"ok","database":"noirbox_db"}`.

---

## 11. Twelve questions the teacher will ask

**1. Why did you use JDBC and not Hibernate?**
JDBC is plain Java and in our syllabus. We can see every SQL statement, and there is no
extra library to install. DAOs hold the SQL in one place.

**2. What is the difference between Statement and PreparedStatement?**
A `PreparedStatement` uses `?` and is compiled once. It is faster when repeated and it
stops SQL injection, because the value is never mixed into the SQL text.

**3. What is a ResultSet?**
The rows that a query returns. You move through it with `next()` and read columns with
`getInt`, `getString`, `getDouble`.

**4. What is the difference between checked and unchecked exceptions?**
A checked exception must be handled or declared (`BookingException`). An unchecked one
extends `RuntimeException` and does not have to be (`DataAccessException`).

**5. How do you handle a wrong input from the user?**
`InputUtil` loops until the value is valid. It never lets a `NumberFormatException` reach
the user.

**6. Why do you have a service layer?**
The rules live there, not in the menu and not in the API. Both the console and the API
call the same `BookingService`, so the rules can never disagree.

**7. What is a DAO?**
Data Access Object. A class that holds the SQL for one table or one group of tables.
`MovieDAO` only knows about movies.

**8. How do you show a Stream in your code?**
In `ReportService`: `bookings.stream().collect(groupingBy(Booking::getShowId, counting()))`
gives the number of bookings per show. The top rated movies are made with `sorted` and
`limit`.

**9. What does `synchronized` do?**
Only one thread can run that method on that object at a time. We use it so three threads
cannot book one seat.

**10. What is a lambda?**
A short function written inline, `rs -> rs.getString("seat_no")`. We pass it to
`JdbcHelper.query` to turn a row into an object.

**11. How does the website use your Java code?**
`ApiServer` uses the `HttpServer` class from the JDK. It reads the path, calls a service and
writes JSON. Our `Json` class writes the JSON by hand.

**12. What happens if the database is down?**
`DBConnection` throws `DataAccessException`, the API answers HTTP 500 with a short message,
and the console prints "Cannot reach the database". The program does not crash.

---

## 12. If your mind goes blank

Say these three lines:

1. "The Java program is the middle layer: the website calls it, and it calls MySQL with
   JDBC."
2. "A booking is one transaction with a row lock, so a seat is never sold twice."
3. "The console and the REST API use the same service classes, so the rules exist once."

---

## 13. Files to open if the teacher says "show me"

| They ask | You open |
|---|---|
| the main class | `java-app/src/noirbox/Main.java` |
| the booking rule | `java-app/src/noirbox/service/BookingService.java` |
| the SQL | `java-app/src/noirbox/dao/BookingDAO.java` |
| the connection | `java-app/src/noirbox/db/DBConnection.java` |
| the API | `java-app/src/noirbox/api/ApiServer.java` |
| the threads | `java-app/src/noirbox/concurrent/SeatBookingSimulator.java` |
| the tests | `java-app/test/noirbox/test/NoirboxTests.java` |
| the full report | `docs/Java_Report.pdf` |
