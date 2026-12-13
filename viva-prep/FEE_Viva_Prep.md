# NOIRBOX — Front End Viva Prep (25CSE0203)

**Read this twice. It takes about 40 minutes. Everything you need is here.**

NOIRBOX is a cinema ticket booking website. This booklet is only about the **website**.

---

## 1. The 30-second answer (learn this by heart)

> "Our project is an online movie ticket booking system called NOIRBOX. The front end is a
> single-page application made with React and Vite. It has eight pages inside one layout.
> The router changes the page without a reload, `api.js` is the only file that talks to the
> Java server, and the pages handle four states: loading, data, empty and error. The seat
> map refreshes every five seconds, so a seat booked on one phone becomes occupied on
> another. We test the code with Jest and React Testing Library, and the site is deployed
> at a public URL."

---

## 2. How the whole project is connected

```
                    VISITOR (web browser)
                             |
                             | picks a city, a movie, a show, the seats and pays
                             v
            +-------------------------------+
            | REACT WEBSITE                 |   Front End part  <-- your subject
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
            | MYSQL DATABASE                |   DBMS part
            | 12 tables, 3 views,           |
            | 3 triggers, 8 routines        |
            +-------------------------------+
```

Say this: "My subject is the top box. The website only shows pages and calls the API. It
never talks to the database."

---

## 3. The eight pages, in the order a visitor uses them

| Page | Address | What the visitor does |
|---|---|---|
| Home | `/` | picks a city, sees the movies that are showing |
| Movies | `/movies` | searches, filters, sorts the list |
| Movie details | `/movies/:movieId` | reads the story and the reviews, writes a review |
| Showtimes | `/movies/:movieId/showtimes` | picks a date, a theatre and a time |
| Seat selection | `/seats/:showId` | clicks seats on a 136-seat map |
| Checkout | `/checkout` | types name and email, picks a payment method |
| Confirmation | `/confirmation/:bookingId` | sees the ticket and the booking id |
| My bookings | `/bookings` | finds a ticket by email, or cancels it |

**The one-line story:** "A visitor goes city -> movie -> show -> seats -> pay -> ticket."

---

## 4. Twelve words you must know

| Word | What it means in one line |
|---|---|
| **React** | A JavaScript library that builds a page from small pieces called components. |
| **Component** | One piece of the page. `MovieCard` shows one movie. |
| **JSX** | HTML written inside JavaScript. `<MovieCard movie={m} />`. |
| **Props** | Data that a parent gives to a child. Read only inside the child. |
| **State** | Data that can change and redraw the page. `useState`. |
| **Hook** | A function from React that adds a feature to a component. `useState`, `useEffect`. |
| **Routing** | Changing the page without a reload. `react-router-dom`. |
| **SPA** | Single Page Application: one HTML file, the router swaps the pages. |
| **Virtual DOM** | React's copy of the page. It changes only the parts that really changed. |
| **API** | The address the website calls for data, for example `/api/movies`. |
| **JSON** | The text format of the data the API sends back. |
| **Props drilling** | Passing props down many levels. We avoid it with context. |
| **Polling** | Asking the server again and again on a timer, here every 5 seconds. |
| **Controlled input** | An input whose value comes from React state. |

---

## 5. How the code is organised

```
Project-1-main/src/
|-- App.jsx              the routes
|-- api.js               the only file that calls the server
|-- context/AppContext   the city, the user, the toast messages
|-- hooks/usePolling.js  asks the server again every few seconds
|-- pages/               one file per screen (8 files)
|-- components/          MovieCard, SeatMap, Navbar, ShowtimeCard, ...
|-- utils/bookingUtils   seat category, price, money and date format
`-- __tests__/           the Jest tests
```

**Rule:** a page fetches the data, a component draws the data, and `utils` holds plain
functions that can be tested without a browser.

---

## 6. State: local, global and the API

**Local state** (`useState` inside one page): the search text, the chosen seats, the form
fields. It is used by one page only, so it lives there.

**Global state** (`AppContext`): the chosen city, the logged-in email and the toast
messages. Many pages need them, so they live in one place. Without context we would have to
pass them down level by level. That is called props drilling.

**API state**: `api.js` has one function per endpoint. Every page shows four states:

| State | What the visitor sees |
|---|---|
| loading | a spinner |
| success | the data |
| empty | a message and a button |
| error | a message and a "try again" button |

**Say this:** "Four states on every page is why the site never shows a blank screen."

---

## 7. How the seat map stays live

```
SeatSelection page opens
      |
      |-- GET /api/shows/{id}/seats        first load
      |
      `-- usePolling(loadSeats, 5000)      every 5 seconds
                 |
                 v
        a seat booked on another phone
        turns grey here within 5 seconds
```

`usePolling` uses `setInterval` and the `visibilitychange` event. When the tab is hidden,
the timer pauses, so we do not waste requests.

**Say this:** "We did not need WebSockets. Polling every 5 seconds is enough for a cinema
seat map."

---

## 8. The API the site calls

15 endpoints, for example:

| Endpoint | Meaning |
|---|---|
| `GET /api/health` | is the server alive |
| `GET /api/cities` | the city list |
| `GET /api/movies` | the movie catalogue |
| `GET /api/movies/{slug}` | one movie |
| `GET /api/shows?movieId=&date=&city=` | the shows of one movie |
| `GET /api/shows/{id}/seats` | booked seats of a show |
| `POST /api/bookings` | make a booking |
| `GET /api/bookings?email=` | my bookings |
| `POST /api/bookings/{id}/cancel` | cancel a booking |
| `POST /api/reviews` | write a review |

If two people book the same seat, the server answers **HTTP 409** and the page asks for
other seats.

---

## 9. Performance and forms

**Forms.** Checkout uses controlled inputs. Before anything is sent, the page checks:
the visitor must be logged in, a UPI id must contain `@`, and a card number must have 16
digits. A wrong value shows a red message and sends nothing.

**Performance**, four simple points:

| Technique | Where | Why |
|---|---|---|
| Lazy loading | `App.jsx` with `React.lazy` | the browser downloads only the page it needs |
| `useMemo` | the Movies filters | the list is sorted only when the data changes |
| `useCallback` | the polling loaders | the same function is reused, not rebuilt |
| Fixed image size | poster cards | the page does not jump while the images load |

---

## 10. Tests and deployment

**Tests:** Jest 30 + React Testing Library. Three files, **20 tests, all pass.**

| Test file | What it proves |
|---|---|
| `bookingUtils.test.js` | seat category, the 1.55 / 1.20 / 1.00 prices, 136 seats, the total |
| `MovieCard.test.jsx` | title, genres, language, the link, the verdict badge |
| `EmptyState.test.jsx` | the empty message, the button, the spinner label |

```bash
cd Project-1-main
npm test        # 20 tests
npm run build   # production build
```

**Deployment:** `npm run build` makes the files in `dist/`. The live site is
<https://noirbox-cinema-g6br4p.freebuff.site>. The API address comes from one environment
variable, `VITE_API_URL`, so the same build runs on a laptop and on the server.

---

## 11. Numbers to remember

| Thing | Number |
|---|---|
| React version | 19 |
| Pages | 8 |
| REST endpoints | 15 |
| Seats in the map | 136, rows A to J |
| Seat price | Premium 341, Executive 264, Normal 220 |
| Polling time | 5 seconds |
| Tests | 20, all pass |
| Build tool | Vite |

---

## 12. Twelve questions the teacher will ask

**1. What is a single-page application?**
One HTML page. The router swaps the content, so the page does not reload and the top bar
does not flash.

**2. What is a component?**
A function that returns a piece of the page. We have `MovieCard`, `SeatMap`, `Navbar`.

**3. Difference between props and state?**
Props come from the parent and cannot be changed by the child. State belongs to the
component and can change; a change redraws the page.

**4. What is `useEffect`?**
It runs code after the page is drawn, and again when a value in its list changes. We use it
to load data from the API.

**5. What is `useMemo` and why use it?**
It remembers a result until its inputs change. Our filtered movie list is only rebuilt when
the search text or the filters change, not on every key press.

**6. What is context and why did you use it?**
A way to share values with many components without props drilling. Our `AppContext` holds
the city and the user.

**7. How does routing work in your project?**
`App.jsx` uses `react-router-dom` v7. The pages are children of one `Layout`. An unknown
address goes back to home.

**8. What is lazy loading?**
`React.lazy` and `Suspense` load a page only when the visitor opens it. The first load is
smaller and faster.

**9. How does the site get its data?**
`api.js` calls `fetch` with the base URL, checks the status, and turns a failure into a
readable `ApiError`. Every page shows loading, data, empty or error.

**10. How does the site handle an error from the server?**
A 409 means the seat is gone: the page shows a message and asks for other seats. Status 0
means the server is not running, and the page says so.

**11. What did you test and how?**
Jest and React Testing Library. Pure functions with unit tests, components with a render
test inside a router. 20 tests pass.

**12. How is the site responsive?**
Tailwind CSS and CSS Grid. The movie grid goes from one column on a phone to several on a
desktop, and the seat map scales down.

---

## 13. If your mind goes blank

Say these three lines:

1. "It is a React single-page app with eight routed pages and one shared layout."
2. "One file, `api.js`, talks to the Java API, and every page handles loading, data, empty
   and error."
3. "The seat map polls every 5 seconds, so two phones can never show the same seat free."

---

## 14. Files to open if the teacher says "show me"

| They ask | You open |
|---|---|
| the routes | `Project-1-main/src/App.jsx` |
| the API calls | `Project-1-main/src/api.js` |
| the global state | `Project-1-main/src/context/AppContext.jsx` |
| the seat map | `Project-1-main/src/components/SeatMap.jsx` |
| the tests | `Project-1-main/src/__tests__/` |
| the full report | `docs/FEE_Report.pdf` |
