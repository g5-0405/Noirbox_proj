# NOIRBOX Basic - Movie Ticket Booking (Java only)

A small, complete cinema booking program that runs in the terminal.

- Pure Java: no database, no JDBC, no web page, no Maven, no libraries.
- All data is kept in memory with `ArrayList`.
- 8 classes, about 980 lines including comments, every class does one clear job.
- Every rule (seat price, seat already booked, cancel) is in one place and easy to explain.

---

## 1. How to run

Requirements: JDK 8 or newer (`javac -version` must work). Tested with JDK 17.

### Easiest way (Windows)

Double-click `run.bat`, or in a terminal:

```
cd noirbox_basic
run.bat
```

### Manual way (any operating system)

```
cd noirbox_basic
javac -d out src/noirbox/*.java
java -cp out noirbox.Main
```

The compiled `.class` files go to `out/`, which is ignored by git.

---

## 2. Folder structure

```
noirbox_basic/
  run.bat                     compile + run in one click
  README.md                   this file
  src/noirbox/
    Main.java                 the menu: reads input, calls Cinema, prints results
    Cinema.java               in-memory data + all booking rules
    SampleData.java           4 movies and 8 shows to start with
    Movie.java                one movie (id, title, language, duration, rating)
    Show.java                 one screening + the 6x10 seat grid + seat prices
    Booking.java              one booking + the printed ticket
    BookingException.java     our own checked exception
    Input.java                keyboard input with validation
```

---

## 3. What the program does

| Menu | What happens |
| --- | --- |
| 1. Browse movies | prints the 4 movies |
| 2. View shows and seat map | shows of a movie, then a 6 x 10 seat grid (`.` free, `X` booked) |
| 3. Book tickets | pick a show, pick seats like `A1,A2`, confirm, get a ticket |
| 4. My bookings | every booking of the current name |
| 5. Cancel a booking | frees the seats again and marks the booking CANCELLED |
| 6. Revenue report | confirmed/cancelled counts, money collected, tickets per movie, occupancy |
| 0. Exit | leaves the program |

There is no login password: the program asks for a name once and uses it as the customer name.

---

## 4. A real session

```
==================================================
   NOIRBOX - Movie Ticket Booking
   Java only: console, no database, no web page
==================================================
Your name: Keshav

Welcome, Keshav!

------------------- MENU -------------------
 1. Browse movies
 2. View shows and seat map
 3. Book tickets
 4. My bookings
 5. Cancel a booking
 6. Revenue report (admin)
 0. Exit
--------------------------------------------
Choose an option: 3

Available shows:
  [1] The Odyssey | PVR Select Citywalk | 27 Nov 2026 10:30 AM | 60/60 free
  [2] The Odyssey | PVR Select Citywalk | 27 Nov 2026 06:45 PM | 60/60 free
  [3] Mortal Kombat II | Cinepolis DLF | 27 Nov 2026 01:15 PM | 60/60 free
  ...

Show id: 2

The Odyssey | PVR Select Citywalk | 27 Nov 2026 06:45 PM
Seat map   ( . = free,  X = booked )
      1  2  3  4  5  6  7  8  9 10
  A   .  .  .  .  .  .  .  .  .  .
  B   .  .  .  .  .  .  .  .  .  .
  C   .  .  .  .  .  .  .  .  .  .
  D   .  .  .  .  .  .  .  .  .  .
  E   .  .  .  .  .  .  .  .  .  .
  F   .  .  .  .  .  .  .  .  .  .

  Premium   rows A-B : Rs.480
  Executive rows C-D : Rs.384
  Normal    rows E-F : Rs.320
  Fee                : Rs.25 per ticket
  Free seats         : 60 of 60

Seats (for example A1,A2): A1,A2
Seats A1, A2  ->  Rs.1010 (fee included)
Confirm booking? (y/n): y

==========================================
        NOIRBOX - BOOKING CONFIRMED
==========================================
Booking id : #1001
Name       : Keshav
Movie      : The Odyssey (English)
Theatre    : PVR Select Citywalk
Show       : 27 Nov 2026, 06:45 PM
Seats      : A1, A2
Tickets    : 2  (Rs.25 fee per ticket included)
Amount     : Rs.1010
Booked on  : 27 Nov 2026, 13:36
==========================================
```

Booking the same seat again is refused:

```
Seats (for example A1,A2): A1
Seats A1  ->  Rs.505 (fee included)
Confirm booking? (y/n): y
[Booking failed] Already booked: A1. Please choose other seats.
```

---

## 5. The 8 classes in one line each

- **Main** - shows the menu, reads a choice, calls one method of `Cinema`, prints the answer. It has no booking rules.
- **Cinema** - the fake database: three `ArrayList` objects (`movies`, `shows`, `bookings`) plus the methods `book()`, `cancel()`, reports.
- **SampleData** - builds the starting movies and shows, so `Cinema` stays about rules only.
- **Movie** - id, title, language, duration, rating. All fields `final`.
- **Show** - movie + theatre + date + time + base price, and the `boolean[][] bookedSeats` grid.
- **Booking** - customer, show, seats, amount, status; also prints the ticket.
- **BookingException** - a checked exception we throw when a rule is broken.
- **Input** - `readInt`, `readLine`, `readYesNo`, `readSeats`, all of them re-asking until the value is valid.

Relationships:

```
Main --> Cinema --> Movie
              \--> Show  (has a Movie, has the seat grid)
              \--> Booking (has a Show, has a list of seats)
```

`Show` has a `Movie`, and `Booking` has a `Show`. That is **composition** ("has a"), which is why no class copies another class's fields.

---

## 6. How a booking works (the important method)

`Cinema.book(customer, showId, seats)` always runs the same three steps:

1. **Check everything first.** Show exists? Seat text valid? Any seat already booked? If something is wrong we `throw new BookingException(...)` and nothing is changed.
2. **Calculate the amount.** Add the price of each seat, then add Rs.25 per ticket.
3. **Change the data.** Mark each seat booked, create the `Booking`, add it to the list.

Because all checks happen before any change, a failed booking can never leave half the seats reserved. That is the same idea as a database transaction, done with a simple rule: *check, then change*.

Cancel does the opposite: it marks the seats free and sets the status to `CANCELLED`.

---

## 7. Seat rules and prices

- 6 rows (`A` to `F`), 10 seats per row = 60 seats.
- A seat is written as row letter + number: `A1`, `C7`, `F10`.
- Price = show base price x row multiplier, rounded to a rupee:

| Rows | Category | Multiplier |
| --- | --- | --- |
| A - B | Premium | 1.5 |
| C - D | Executive | 1.2 |
| E - F | Normal | 1.0 |

- Plus a convenience fee of Rs.25 per ticket.
- Example: base price 320, seats `A1, A2` -> 480 + 480 + 50 = **Rs.1010**.
- At most 6 seats in one booking.

---

## 8. Java concepts used (useful for the viva)

| Concept | Where to look |
| --- | --- |
| Class and object | `Movie`, `Show`, `Booking` objects created in `SampleData` |
| Encapsulation | private fields + public getters in every model class |
| Constructor | `new Movie(1, "The Odyssey", ...)`, `new Show(...)` |
| `final` | fields that never change after creation, `Show.ROWS` constants |
| Composition | `Show` has a `Movie`; `Booking` has a `Show` |
| `static` | `Show.isValidSeat(...)`, `Show.CONVENIENCE_FEE`, `Input.readLine(...)` |
| Collections | `ArrayList<Movie>`, `ArrayList<Booking>`, `ArrayList<String>` seats |
| Enhanced for loop | searching in `Cinema.findShow(...)` |
| Two-dimensional array | `boolean[][] bookedSeats` in `Show` |
| String handling | `String.format`, `String.join`, `split`, `trim`, `toUpperCase` |
| Exception handling | `try / catch` in `Main`, custom `BookingException` |
| Input validation | `Input.readInt` loops until a number in range is typed |
| `java.time` | `LocalDate` for show dates, `LocalDateTime` for the booking stamp |
| `StringBuilder` | building the ticket in `Booking.receipt()` |
| `toString()` override | printing a movie, show or booking with one line |

---

## 9. Likely viva questions

**Why is there no database?**
The project is about Java and OOP. Data lives in `ArrayList` objects inside `Cinema`, so the program runs with nothing installed except the JDK. The same `Cinema` methods could later be rewritten to use JDBC without touching `Main`.

**Where does the data go when the program closes?**
It is lost, because it is in memory. That is expected here; a file or a database would be the next step.

**How do you stop two people from booking the same seat?**
`Cinema.book()` checks every requested seat before changing anything, and the seat grid is the single source of truth. A second request for `A1` finds `bookedSeats` already `true` and throws `BookingException`.

**Why a custom exception instead of printing an error?**
The rule code (`Cinema`) does not know about the screen. It reports the problem by throwing; `Main` decides how to show it. That keeps the layers separate.

**Why is `bookedSeats` inside `Show` and not in `Cinema`?**
A seat only exists for one show. The same seat `A1` can be free for the 10:30 AM show and booked for the 6:45 PM show.

**Why are the fields `final`?**
A movie or a show does not change after it is created, so the compiler enforces it. Only the seat grid and the booking status change, and those have their own methods (`markBooked`, `cancel`).

**What is the difference between `==` and `equals` here?**
Ids are `int`, compared with `==`. Customer names are `String`, compared with `equalsIgnoreCase`.

**How would you add a new movie?**
Add one line in `SampleData.createCinema()`, for example `cinema.addMovie(new Movie(5, "Dune", "English", 155, 8.4));`.

**How would you add a payment step?**
Add a `paymentMethod` field to `Booking`, ask for it in `Main.bookTickets()` before `CINEMA.book(...)`, and pass it as a parameter.

**Why does the report count only confirmed bookings?**
`Cinema.totalRevenue()` skips cancelled bookings, so cancelling a ticket correctly removes its money from the total.

---

## 10. Possible extensions (if more marks are needed)

- Save bookings to a text file and load them at start (`BufferedReader` / `PrintWriter`).
- Add a `User` class with a password, and keep bookings per user id.
- Add an admin menu to add movies and shows at runtime.
- Add a `Thread` demo: two customers booking the last seat at the same time (needs `synchronized`).
- Replace `Cinema`'s `ArrayList` with JDBC and MySQL later - `Main` would stay almost the same.
