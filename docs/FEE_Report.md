# NOIRBOX — Website Report

**Front End Engineering-II (25CSE0203) — Project Evaluation III (PE-III, 40 marks)**
Semester III, Batch 2025, B.E. CSE

| | |
|---|---|
| **Project title** | NOIRBOX — Online Movie Ticket Booking |
| **Folder** | `Project-1-main/` (React + Vite) |
| **Live site** | https://noirbox-cinema-g6br4p.freebuff.site |
| **Backend** | Java API in `java-app/`, MySQL database in `database/` |
| **Submitted By** | Devansh (2510991468), Ruhaan (2510990135), Bhavesh (2510990436), Keshav Gupta (2510990405) |
| **Supervised By** | ______________________________ |

**Team members**

| # | Name | Roll number |
|---|---|---|
| 1 | Devansh | 2510991468 |
| 2 | Ruhaan | 2510990135 |
| 3 | Bhavesh | 2510990436 |
| 4 | Keshav Gupta | 2510990405 |

---

## 1. The problem, in simple words

A person wants to watch a film. He must know which cinema shows it, at what time, how
much a seat costs, and which seats are still free. Then he must be able to book the
seats and see his ticket later.

NOIRBOX is the website that does this. A visitor opens the site, picks a city, browses
the movies, opens a show, clicks seats on a seat map, fills a small form and gets a
booking id. He can then open **My Bookings** to see or cancel his tickets.

This report explains the **front end**. The database and the Java server have their own
reports.

### 1.1 Where the website sits in the project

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

The website is the first layer. It draws the pages, keeps a little state in the browser,
and asks the Java API for data. It never talks to MySQL directly.

---

## 2. Pages and routes

| Route | Page | What the user does |
|---|---|---|
| `/` | `Home` | Hero banner, now showing carousel, coming soon |
| `/movies` | `Movies` | Search, filter by genre / language / rating, sort |
| `/movies/:movieId` | `MovieDetails` | Poster, story, cast, reviews, verdict |
| `/movies/:movieId/showtimes` | `Showtimes` | Pick a date, city and show |
| `/seats/:showId` | `SeatSelection` | Pick seats on a 136-seat map |
| `/checkout` | `Checkout` | Name, email, payment method, confirm |
| `/confirmation/:bookingId` | `Confirmation` | Ticket with booking id |
| `/bookings` | `MyBookings` | My tickets, cancel a booking |

Routes are nested inside one `Layout` (navbar + footer), so the top bar never
re-mounts. The router is `react-router-dom` v7. An unknown URL goes back to `/`.

**Figure 2.1 — the Movies page.** Poster grid, search box, four filters and the sort menu.

![Movies page](screenshots/site-movies.png)

**Figure 2.2 — the seat selection page.** 136 seats, live seat map, price per row
(Premium 341, Executive 264, Normal 220) and the booking summary.

![Seat selection page](screenshots/site-seats.png)

---

## 3. How the code is organised

```
Project-1-main/src/
├── App.jsx              routes; every page is lazy-loaded
├── api.js               one function per REST endpoint, one place for errors
├── context/AppContext   city, logged-in user, toast messages (global state)
├── hooks/usePolling.js  re-reads data every few seconds
├── pages/               one file per screen (8 pages)
├── components/          MovieCard, SeatMap, ShowtimeCard, Navbar, Reviews, ...
├── utils/bookingUtils   seat categories, prices, currency and date format
└── data/                static lists (cities, theatre names, sample reviews)
```

**Rule used everywhere:** a page fetches data, a component draws it, `utils` holds
plain functions that can be tested without a browser.

### State management

- **Local state** — `useState` in each page (search text, selected seats, form fields).
- **Global state** — `AppContext` with `useMemo` around the value, so city and user
  changes do not re-render the whole tree. Used instead of prop drilling.

### Hooks used

`useState`, `useEffect`, `useRef`, `useMemo`, `useCallback` (stable loaders for
polling), plus the project hook `usePolling`.

---

## 4. Talking to the REST API

`src/api.js` wraps `fetch`:

```js
const API_BASE = import.meta.env.VITE_API_URL
  || (import.meta.env.DEV ? 'http://localhost:8080/api' : '/api')
```

- In development the site calls the Java API on port 8080.
- In the built site the same origin `/api` is used, so one deployment serves both.
- A network failure becomes `ApiError` with status `0` and a clear message
  ("Cannot reach the NOIRBOX server…"), never a blank screen.

**The four states are handled on every screen:** loading (spinner), success (data),
empty (message + button), error (message + retry).

---

## 5. Performance choices

| Technique | Where | Why |
|---|---|---|
| Lazy loading + code splitting | `App.jsx` (`React.lazy`, `Suspense`) | Each page is a small separate file; the first load is faster |
| `useMemo` | `Movies` filters, review verdicts, context value | Filtering and sorting runs only when the data changes |
| `useCallback` | polling loaders | Prevents a new function on every render |
| Debounced search | `Movies` search box | Typing does not call the API on every key |
| Polling, not reloading | `usePolling` | Seats and reviews stay fresh without a full page refresh |

Production build: `npm run build` (Vite) → minified, hashed assets in `dist/`.

---

## 6. Tests

**Tool:** Jest 30 + React Testing Library (jsdom).

```bash
cd Project-1-main
npm test
```

| Test file | What it proves |
|---|---|
| `src/__tests__/bookingUtils.test.js` | Seat categories, 1.55 / 1.2 / 1 multipliers, 136 seats, fee, total, duration format |
| `src/__tests__/MovieCard.test.jsx` | Title, genres and language show; the card links to the right movie; verdict badge; "Soon" for unreleased films |
| `src/__tests__/EmptyState.test.jsx` | Empty state text, call-to-action link, loading spinner label |

Result on this machine: **3 suites, 20 tests passed, 0 failed**.

These are the three test levels the syllabus asks for:

- **Unit** — pure functions in `bookingUtils`.
- **Component / integration** — `MovieCard` and `EmptyState` rendered inside a router.
- **Manual UI check** — the eight pages are opened in the browser in the order of
  section 2, from the home page to the confirmation page.

---

## 7. Deployment

The site is built and published from `hosted/` (a Cloudflare Worker serves the static
files and the same `/api` paths on SQLite/D1, so the public URL works without MySQL).

Local build and preview:

```bash
cd Project-1-main
npm run build      # production files in dist/
npm run preview    # check the production build on port 5173
```

The live URL is https://noirbox-cinema-g6br4p.freebuff.site. Environment variable
`VITE_API_URL` can point the build at another API.

---

## 8. Rubric mapping

| Rubric component | Marks | Where it is shown |
|---|---|---|
| UI design, responsive styling, ES6+ | 8 | `pages/`, `components/`, CSS Grid/Flexbox, flex layout, mobile-first CSS, modules, destructuring, `async/await` in `api.js` |
| React architecture, routing, state | 10 | `App.jsx` routes, `Layout`, `AppContext`, controlled forms in `Checkout` and `LoginModal`, hooks |
| REST integration and async states | 5 | `api.js`, loading/empty/error blocks on every page, polling hook |
| Testing, code quality, GitHub, deployment | 7 | Jest + RTL tests, `npm test` passing, clean folders, commits, live URL, lazy loading |
| Individual viva | 5 | sections 2 to 5 of this report; each member explains one part of the code |

---

## 9. Conclusion

The website is a React single-page application with eight pages inside one layout. The
router loads each page only when it is needed. `api.js` is the only file that talks to
the Java API, and it turns every failure into a message the page can show. The pages
handle four states: loading, data, empty and error. Polling keeps the seat map fresh, so
a seat booked on one device becomes occupied on another within five seconds. Forms are
controlled and validate before they send a request. The logic is covered by 20 Jest
tests, the production build is made with Vite, and the site is live at the URL above.

The same build runs against the local Java API and against the deployed backend, because
the API base URL comes from one environment variable.
