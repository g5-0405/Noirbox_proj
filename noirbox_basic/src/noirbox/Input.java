package noirbox;

import java.util.ArrayList;
import java.util.Scanner;

/**
 * All keyboard input goes through this class.
 *
 * Every method asks again until the value is correct, so a wrong entry
 * (letters instead of a number, a seat like "Z9") never crashes the program.
 */
public final class Input {

    private static final Scanner SCANNER = new Scanner(System.in);

    private Input() {
        // utility class: never created
    }

    /** Reads one line. If the input stream is closed, the program stops cleanly. */
    private static String nextLine() {
        if (!SCANNER.hasNextLine()) {
            throw new IllegalStateException("No more input.");
        }
        return SCANNER.nextLine().trim();
    }

    public static String readLine(String prompt) {
        while (true) {
            System.out.print(prompt);
            String value = nextLine();
            if (!value.isEmpty()) {
                return value;
            }
            System.out.println("  ! This cannot be empty.");
        }
    }

    public static int readInt(String prompt, int min, int max) {
        while (true) {
            System.out.print(prompt);
            String value = nextLine();
            try {
                int number = Integer.parseInt(value);
                if (number >= min && number <= max) {
                    return number;
                }
                System.out.println("  ! Please enter a number from " + min + " to " + max + ".");
            } catch (NumberFormatException notANumber) {
                System.out.println("  ! '" + value + "' is not a number.");
            }
        }
    }

    public static boolean readYesNo(String prompt) {
        while (true) {
            System.out.print(prompt + " (y/n): ");
            String value = nextLine().toLowerCase();
            if (value.equals("y") || value.equals("yes")) {
                return true;
            }
            if (value.equals("n") || value.equals("no")) {
                return false;
            }
            System.out.println("  ! Please type y or n.");
        }
    }

    /** Reads "A1,A2" and returns the list of seat names, without duplicates. */
    public static ArrayList<String> readSeats(String prompt) {
        while (true) {
            System.out.print(prompt + " (for example A1,A2): ");
            String value = nextLine().toUpperCase();
            if (value.isEmpty()) {
                System.out.println("  ! Enter at least one seat.");
                continue;
            }

            ArrayList<String> seats = new ArrayList<>();
            boolean valid = true;
            for (String part : value.split(",")) {
                String seat = part.trim().replace(" ", "");
                if (!Show.isValidSeat(seat)) {
                    System.out.println("  ! '" + seat + "' is not a valid seat. Rows are A-F, seats 1-10.");
                    valid = false;
                    break;
                }
                if (!seats.contains(seat)) {
                    seats.add(seat);
                }
            }
            if (valid && !seats.isEmpty()) {
                return seats;
            }
        }
    }

    public static void close() {
        SCANNER.close();
    }
}
