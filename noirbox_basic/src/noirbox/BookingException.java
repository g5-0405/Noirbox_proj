package noirbox;

/**
 * Our own checked exception.
 *
 * We throw it when a rule is broken, for example "that seat is already booked".
 * The message is written for the user, so the menu can print it directly.
 */
public class BookingException extends Exception {

    private static final long serialVersionUID = 1L;

    public BookingException(String message) {
        super(message);
    }
}
