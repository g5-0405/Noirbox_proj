package noirbox;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;

/**
 * The "database" of this project, kept in memory.
 *
 * Three ArrayList objects hold all the data:
 *   movies   - every movie
 *   shows    - every screening
 *   bookings - every booking, confirmed or cancelled
 *
 * All the business rules live here, so Main only talks to the screen.
 * Because the data is in memory, it starts fresh every time the program runs.
 */
public class Cinema {

    private static final DateTimeFormatter STAMP = DateTimeFormatter.ofPattern("dd MMM yyyy, HH:mm");

    private final String name;
    private final ArrayList<Movie> movies = new ArrayList<>();
    private final ArrayList<Show> shows = new ArrayList<>();
    private final ArrayList<Booking> bookings = new ArrayList<>();
    private int nextBookingId = 1001;

    public Cinema(String name) {
        this.name = name;
    }

    public String getName() {
        return name;
    }

    public ArrayList<Movie> getMovies() {
        return movies;
    }

    public ArrayList<Show> getShows() {
        return shows;
    }

    public ArrayList<Booking> getBookings() {
        return bookings;
    }

    public void addMovie(Movie movie) {
        movies.add(movie);
    }

    public void addShow(Show show) {
        shows.add(show);
    }

    // ------------------------------------------------------------------
    // Searching (plain loops - no database, no SQL)
    // ------------------------------------------------------------------

    public Movie findMovie(int movieId) {
        for (Movie movie : movies) {
            if (movie.getId() == movieId) {
                return movie;
            }
        }
        return null;    // not found
    }

    public Show findShow(int showId) {
        for (Show show : shows) {
            if (show.getId() == showId) {
                return show;
            }
        }
        return null;
    }

    public Booking findBooking(int bookingId) {
        for (Booking booking : bookings) {
            if (booking.getId() == bookingId) {
                return booking;
            }
        }
        return null;
    }

    /** All shows of one movie. */
    public ArrayList<Show> showsOf(int movieId) {
        ArrayList<Show> result = new ArrayList<>();
        for (Show show : shows) {
            if (show.getMovie().getId() == movieId) {
                result.add(show);
            }
        }
        return result;
    }

    /** All bookings of one customer name, ignoring upper/lower case. */
    public ArrayList<Booking> bookingsOf(String customer) {
        ArrayList<Booking> result = new ArrayList<>();
        for (Booking booking : bookings) {
            if (booking.getCustomer().equalsIgnoreCase(customer)) {
                result.add(booking);
            }
        }
        return result;
    }

    // ------------------------------------------------------------------
    // Booking and cancelling
    // ------------------------------------------------------------------

    /**
     * Books the given seats.
     *
     * The order matters and is easy to explain:
     *   1. check every seat first (all or nothing)
     *   2. calculate the amount
     *   3. only then mark the seats as booked
     *
     * If a check fails we throw BookingException and nothing is changed.
     */
    public Booking book(String customer, int showId, ArrayList<String> seats)
            throws BookingException {

        if (seats == null || seats.isEmpty()) {
            throw new BookingException("Please choose at least one seat.");
        }
        if (seats.size() > 6) {
            throw new BookingException("You can book at most 6 seats in one booking.");
        }

        Show show = findShow(showId);
        if (show == null) {
            throw new BookingException("There is no show with id " + showId + ".");
        }

        // Step 1: check everything before changing anything.
        ArrayList<String> alreadyTaken = new ArrayList<>();
        for (String seat : seats) {
            if (!Show.isValidSeat(seat)) {
                throw new BookingException("'" + seat + "' is not a seat of this theatre.");
            }
            if (show.isBooked(seat)) {
                alreadyTaken.add(seat);
            }
        }
        if (!alreadyTaken.isEmpty()) {
            throw new BookingException("Already booked: " + String.join(", ", alreadyTaken)
                    + ". Please choose other seats.");
        }

        // Step 2: price = seat prices + convenience fee.
        double amount = 0;
        for (String seat : seats) {
            amount = amount + show.priceOf(seat);
        }
        amount = amount + seats.size() * Show.CONVENIENCE_FEE;

        // Step 3: reserve the seats and save the booking.
        for (String seat : seats) {
            show.markBooked(seat);
        }
        Booking booking = new Booking(nextBookingId, customer, show, seats, amount,
                LocalDateTime.now().format(STAMP));
        nextBookingId++;
        bookings.add(booking);
        return booking;
    }

    /** Cancels a booking and frees its seats again. */
    public Booking cancel(int bookingId) throws BookingException {
        Booking booking = findBooking(bookingId);
        if (booking == null) {
            throw new BookingException("There is no booking #" + bookingId + ".");
        }
        if (!booking.isConfirmed()) {
            throw new BookingException("Booking #" + bookingId + " is already cancelled.");
        }

        for (String seat : booking.getSeats()) {
            booking.getShow().markFree(seat);
        }
        booking.cancel();
        return booking;
    }

    // ------------------------------------------------------------------
    // Report numbers
    // ------------------------------------------------------------------

    public int confirmedCount() {
        int count = 0;
        for (Booking booking : bookings) {
            if (booking.isConfirmed()) {
                count++;
            }
        }
        return count;
    }

    public int cancelledCount() {
        return bookings.size() - confirmedCount();
    }

    /** Money collected from confirmed bookings only. */
    public double totalRevenue() {
        double total = 0;
        for (Booking booking : bookings) {
            if (booking.isConfirmed()) {
                total = total + booking.getAmount();
            }
        }
        return total;
    }

    /** How many tickets were sold for one movie. */
    public int ticketsSoldFor(int movieId) {
        int count = 0;
        for (Booking booking : bookings) {
            if (booking.isConfirmed() && booking.getShow().getMovie().getId() == movieId) {
                count = count + booking.getSeatCount();
            }
        }
        return count;
    }
}
