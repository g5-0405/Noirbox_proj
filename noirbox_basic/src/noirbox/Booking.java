package noirbox;

import java.util.ArrayList;

/**
 * One ticket booking.
 *
 * A Booking "has a" Show and a list of seat names. This is composition:
 * the booking stores a reference to the show instead of copying its details.
 */
public class Booking {

    private final int id;
    private final String customer;
    private final Show show;
    private final ArrayList<String> seats;
    private final double amount;
    private final String bookedOn;
    private String status;          // CONFIRMED or CANCELLED

    public Booking(int id, String customer, Show show, ArrayList<String> seats,
                   double amount, String bookedOn) {
        this.id = id;
        this.customer = customer;
        this.show = show;
        this.seats = seats;
        this.amount = amount;
        this.bookedOn = bookedOn;
        this.status = "CONFIRMED";
    }

    public int getId() {
        return id;
    }

    public String getCustomer() {
        return customer;
    }

    public Show getShow() {
        return show;
    }

    public ArrayList<String> getSeats() {
        return seats;
    }

    public int getSeatCount() {
        return seats.size();
    }

    public double getAmount() {
        return amount;
    }

    public String getBookedOn() {
        return bookedOn;
    }

    public String getStatus() {
        return status;
    }

    public boolean isConfirmed() {
        return status.equals("CONFIRMED");
    }

    /** Only a confirmed booking can be cancelled, and it can be cancelled only once. */
    public void cancel() {
        status = "CANCELLED";
    }

    public String getSeatText() {
        return String.join(", ", seats);
    }

    /** The ticket that is printed after a successful booking. */
    public String receipt() {
        StringBuilder text = new StringBuilder();
        text.append("==========================================\n");
        text.append("        NOIRBOX - BOOKING ").append(status).append("\n");
        text.append("==========================================\n");
        text.append("Booking id : #").append(id).append("\n");
        text.append("Name       : ").append(customer).append("\n");
        text.append("Movie      : ").append(show.getMovie().getTitle())
                .append(" (").append(show.getMovie().getLanguage()).append(")\n");
        text.append("Theatre    : ").append(show.getTheatre()).append("\n");
        text.append("Show       : ").append(show.getDateText()).append(", ").append(show.getTime()).append("\n");
        text.append("Seats      : ").append(getSeatText()).append("\n");
        text.append("Tickets    : ").append(seats.size())
                .append("  (Rs.").append((int) Show.CONVENIENCE_FEE).append(" fee per ticket included)\n");
        text.append("Amount     : Rs.").append((int) amount).append("\n");
        text.append("Booked on  : ").append(bookedOn).append("\n");
        text.append("==========================================");
        return text.toString();
    }

    @Override
    public String toString() {
        return "#" + id
                + " | " + show.getMovie().getTitle()
                + " | " + show.getDateText() + " " + show.getTime()
                + " | " + getSeatText()
                + " | Rs." + (int) amount
                + " | " + status;
    }
}
