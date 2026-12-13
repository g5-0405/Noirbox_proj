package noirbox;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;

/**
 * One screening of a movie in a theatre.
 *
 * The seat layout is a simple grid: 6 rows (A to F) with 10 seats each,
 * so there are 60 seats. A boolean array remembers which seats are booked:
 *
 *     bookedSeats[row][seatNumber - 1] == true   ->  seat is taken
 *
 * This class also owns the seat rules (valid seat, price of a seat),
 * because a seat only makes sense inside a show.
 */
public class Show {

    public static final int ROWS = 6;
    public static final int SEATS_PER_ROW = 10;
    public static final double CONVENIENCE_FEE = 25.0;   // rupees per ticket

    private static final DateTimeFormatter DATE_FORMAT = DateTimeFormatter.ofPattern("dd MMM yyyy");

    private final int id;
    private final Movie movie;
    private final String theatre;
    private final LocalDate date;
    private final String time;
    private final double basePrice;
    private final boolean[][] bookedSeats = new boolean[ROWS][SEATS_PER_ROW];

    public Show(int id, Movie movie, String theatre, LocalDate date, String time, double basePrice) {
        this.id = id;
        this.movie = movie;
        this.theatre = theatre;
        this.date = date;
        this.time = time;
        this.basePrice = basePrice;
    }

    // ------------------------------------------------------------------
    // Simple getters
    // ------------------------------------------------------------------
    public int getId() {
        return id;
    }

    public Movie getMovie() {
        return movie;
    }

    public String getTheatre() {
        return theatre;
    }

    public LocalDate getDate() {
        return date;
    }

    public String getDateText() {
        return date.format(DATE_FORMAT);
    }

    public String getTime() {
        return time;
    }

    public double getBasePrice() {
        return basePrice;
    }

    // ------------------------------------------------------------------
    // Seat names and the grid
    // ------------------------------------------------------------------

    /** Row 0 and seat 3 become "A3". */
    public static String seatName(int row, int number) {
        return "" + (char) ('A' + row) + number;
    }

    /** "A3" becomes row 0. */
    public static int rowOf(String seat) {
        return seat.charAt(0) - 'A';
    }

    /** "A3" becomes seat number 3. */
    public static int numberOf(String seat) {
        return Integer.parseInt(seat.substring(1));
    }

    /** True when the text looks like a seat of this theatre, for example "A1" or "F10". */
    public static boolean isValidSeat(String seat) {
        if (seat == null || seat.length() < 2 || seat.length() > 3) {
            return false;
        }
        char row = seat.charAt(0);
        if (row < 'A' || row >= 'A' + ROWS) {
            return false;
        }
        try {
            int number = Integer.parseInt(seat.substring(1));
            return number >= 1 && number <= SEATS_PER_ROW;
        } catch (NumberFormatException notANumber) {
            return false;
        }
    }

    public boolean isBooked(String seat) {
        return bookedSeats[rowOf(seat)][numberOf(seat) - 1];
    }

    public void markBooked(String seat) {
        bookedSeats[rowOf(seat)][numberOf(seat) - 1] = true;
    }

    public void markFree(String seat) {
        bookedSeats[rowOf(seat)][numberOf(seat) - 1] = false;
    }

    public int seatsLeft() {
        int count = 0;
        for (int row = 0; row < ROWS; row++) {
            for (int seat = 0; seat < SEATS_PER_ROW; seat++) {
                if (!bookedSeats[row][seat]) {
                    count++;
                }
            }
        }
        return count;
    }

    public int totalSeats() {
        return ROWS * SEATS_PER_ROW;
    }

    // ------------------------------------------------------------------
    // Pricing
    // ------------------------------------------------------------------

    /** Premium rows A-B cost 1.5x, executive rows C-D cost 1.2x, normal rows E-F cost 1x. */
    public double priceOf(String seat) {
        int row = rowOf(seat);
        double multiplier;
        if (row <= 1) {
            multiplier = 1.5;
        } else if (row <= 3) {
            multiplier = 1.2;
        } else {
            multiplier = 1.0;
        }
        return Math.round(basePrice * multiplier);
    }

    public String categoryOf(String seat) {
        int row = rowOf(seat);
        if (row <= 1) {
            return "Premium";
        } else if (row <= 3) {
            return "Executive";
        }
        return "Normal";
    }

    @Override
    public String toString() {
        return "[" + id + "] " + movie.getTitle()
                + " | " + theatre
                + " | " + getDateText() + " " + time
                + " | " + seatsLeft() + "/" + totalSeats() + " free";
    }
}
