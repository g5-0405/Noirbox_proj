package noirbox;

import java.util.ArrayList;

/**
 * The console menu - the only class that talks to the user.
 *
 * Main does not contain any booking rule: it reads a choice, calls a method of
 * Cinema, and prints the result. That separation is the whole design.
 */
public class Main {

    private static final Cinema CINEMA = SampleData.createCinema();
    private static String customerName;

    public static void main(String[] args) {
        printBanner();

        try {
            customerName = Input.readLine("Your name: ");
            System.out.println("\nWelcome, " + customerName + "!");

            boolean running = true;
            while (running) {
                printMenu();
                int choice = Input.readInt("Choose an option: ", 0, 6);
                System.out.println();

                if (choice == 0) {
                    running = false;
                } else if (choice == 1) {
                    browseMovies();
                } else if (choice == 2) {
                    viewShows();
                } else if (choice == 3) {
                    bookTickets();
                } else if (choice == 4) {
                    myBookings();
                } else if (choice == 5) {
                    cancelBooking();
                } else if (choice == 6) {
                    revenueReport();
                }
            }
        } catch (IllegalStateException endOfInput) {
            System.out.println("\nEnd of input.");
        }

        System.out.println("\nThank you for using NOIRBOX. Goodbye!");
        Input.close();
    }

    // ------------------------------------------------------------------
    // Screen layout
    // ------------------------------------------------------------------
    private static void printBanner() {
        System.out.println("==================================================");
        System.out.println("   NOIRBOX - Movie Ticket Booking");
        System.out.println("   Java only: console, no database, no web page");
        System.out.println("==================================================");
    }

    private static void printMenu() {
        System.out.println("\n------------------- MENU -------------------");
        System.out.println(" 1. Browse movies");
        System.out.println(" 2. View shows and seat map");
        System.out.println(" 3. Book tickets");
        System.out.println(" 4. My bookings");
        System.out.println(" 5. Cancel a booking");
        System.out.println(" 6. Revenue report (admin)");
        System.out.println(" 0. Exit");
        System.out.println("--------------------------------------------");
    }

    // ------------------------------------------------------------------
    // 1. Browse movies
    // ------------------------------------------------------------------
    private static void browseMovies() {
        System.out.println("Now showing at " + CINEMA.getName() + ":");
        for (Movie movie : CINEMA.getMovies()) {
            System.out.println("  " + movie);
        }
        System.out.println("\nUse option 2 to see the shows of a movie.");
    }

    // ------------------------------------------------------------------
    // 2. View shows and seat map
    // ------------------------------------------------------------------
    private static void viewShows() {
        int movieId = Input.readInt("Movie id: ", 1, 99);
        Movie movie = CINEMA.findMovie(movieId);
        if (movie == null) {
            System.out.println("There is no movie with id " + movieId + ".");
            return;
        }

        System.out.println("\nShows of " + movie.getTitle() + ":");
        ArrayList<Show> shows = CINEMA.showsOf(movieId);
        if (shows.isEmpty()) {
            System.out.println("  No shows scheduled.");
            return;
        }
        for (Show show : shows) {
            System.out.println("  " + show);
        }

        int showId = Input.readInt("\nShow id for the seat map (0 = back): ", 0, 9999);
        if (showId == 0) {
            return;
        }
        Show show = CINEMA.findShow(showId);
        if (show == null) {
            System.out.println("There is no show with id " + showId + ".");
            return;
        }
        printSeatMap(show);
    }

    /** Draws the 6 x 10 grid: dot = free, X = booked. */
    private static void printSeatMap(Show show) {
        System.out.println("\n" + show.getMovie().getTitle() + " | " + show.getTheatre()
                + " | " + show.getDateText() + " " + show.getTime());
        System.out.println("Seat map   ( . = free,  X = booked )");

        System.out.print("    ");
        for (int number = 1; number <= Show.SEATS_PER_ROW; number++) {
            System.out.printf("%3d", number);
        }
        System.out.println();

        for (int row = 0; row < Show.ROWS; row++) {
            System.out.print("  " + (char) ('A' + row) + " ");
            for (int number = 1; number <= Show.SEATS_PER_ROW; number++) {
                String seat = Show.seatName(row, number);
                System.out.print(show.isBooked(seat) ? "  X" : "  .");
            }
            System.out.println();
        }

        System.out.println("\n  Premium   rows A-B : Rs." + (int) show.priceOf("A1"));
        System.out.println("  Executive rows C-D : Rs." + (int) show.priceOf("C1"));
        System.out.println("  Normal    rows E-F : Rs." + (int) show.priceOf("E1"));
        System.out.println("  Fee                : Rs." + (int) Show.CONVENIENCE_FEE + " per ticket");
        System.out.println("  Free seats         : " + show.seatsLeft() + " of " + show.totalSeats());
    }

    // ------------------------------------------------------------------
    // 3. Book tickets
    // ------------------------------------------------------------------
    private static void bookTickets() {
        System.out.println("Available shows:");
        for (Show show : CINEMA.getShows()) {
            System.out.println("  " + show);
        }

        int showId = Input.readInt("\nShow id: ", 1, 9999);
        Show show = CINEMA.findShow(showId);
        if (show == null) {
            System.out.println("There is no show with id " + showId + ".");
            return;
        }
        printSeatMap(show);

        ArrayList<String> seats = Input.readSeats("\nSeats");

        double amount = 0;
        for (String seat : seats) {
            amount = amount + show.priceOf(seat);
        }
        amount = amount + seats.size() * Show.CONVENIENCE_FEE;

        System.out.println("\nSeats " + String.join(", ", seats)
                + "  ->  Rs." + (int) amount + " (fee included)");

        if (!Input.readYesNo("Confirm booking?")) {
            System.out.println("Booking cancelled. No seats were reserved.");
            return;
        }

        try {
            Booking booking = CINEMA.book(customerName, showId, seats);
            System.out.println();
            System.out.println(booking.receipt());
        } catch (BookingException problem) {
            System.out.println("[Booking failed] " + problem.getMessage());
        }
    }

    // ------------------------------------------------------------------
    // 4. My bookings
    // ------------------------------------------------------------------
    private static void myBookings() {
        ArrayList<Booking> mine = CINEMA.bookingsOf(customerName);
        if (mine.isEmpty()) {
            System.out.println("You have no bookings yet.");
            return;
        }
        System.out.println("Bookings of " + customerName + ":");
        for (Booking booking : mine) {
            System.out.println("  " + booking);
        }
    }

    // ------------------------------------------------------------------
    // 5. Cancel a booking
    // ------------------------------------------------------------------
    private static void cancelBooking() {
        ArrayList<Booking> mine = CINEMA.bookingsOf(customerName);
        if (mine.isEmpty()) {
            System.out.println("You have no bookings to cancel.");
            return;
        }
        System.out.println("Your bookings:");
        for (Booking booking : mine) {
            System.out.println("  " + booking);
        }

        int bookingId = Input.readInt("\nBooking id to cancel: ", 1, 999999);
        if (!Input.readYesNo("Cancel booking #" + bookingId + "?")) {
            System.out.println("Nothing was cancelled.");
            return;
        }

        try {
            Booking booking = CINEMA.cancel(bookingId);
            System.out.println("Booking #" + booking.getId() + " cancelled. Seats "
                    + booking.getSeatText() + " are free again.");
        } catch (BookingException problem) {
            System.out.println("[Cancel failed] " + problem.getMessage());
        }
    }

    // ------------------------------------------------------------------
    // 6. Revenue report
    // ------------------------------------------------------------------
    private static void revenueReport() {
        System.out.println("----- REVENUE REPORT -----");
        System.out.println("Confirmed bookings : " + CINEMA.confirmedCount());
        System.out.println("Cancelled bookings : " + CINEMA.cancelledCount());
        System.out.println("Total revenue      : Rs." + (int) CINEMA.totalRevenue());

        System.out.println("\nTickets sold per movie:");
        for (Movie movie : CINEMA.getMovies()) {
            System.out.println("  " + movie.getTitle() + " -> " + CINEMA.ticketsSoldFor(movie.getId()));
        }

        System.out.println("\nOccupancy per show:");
        for (Show show : CINEMA.getShows()) {
            int booked = show.totalSeats() - show.seatsLeft();
            System.out.println("  [" + show.getId() + "] " + show.getMovie().getTitle()
                    + " " + show.getTime() + " -> " + booked + "/" + show.totalSeats());
        }
    }
}
