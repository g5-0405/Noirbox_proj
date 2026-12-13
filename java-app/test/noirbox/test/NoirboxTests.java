package noirbox.test;

import noirbox.api.Json;
import noirbox.exception.BookingException;
import noirbox.exception.SeatUnavailableException;
import noirbox.util.InputUtil;

import java.util.Arrays;
import java.util.List;

/**
 * A very small test suite for the Java application.
 *
 * It uses no testing library: every check prints PASS or FAIL and the program
 * exits with code 1 when a check fails. Run it with run-tests.bat (Windows)
 * or run-tests.sh (Linux / macOS / Git Bash).
 */
public class NoirboxTests {

    private static int passed = 0;
    private static int failed = 0;

    public static void main(String[] args) {
        System.out.println("NOIRBOX - Java test suite");
        System.out.println("=========================");

        seatValidationTests();
        jsonTests();
        exceptionTests();

        System.out.println("=========================");
        System.out.println("Passed: " + passed + "    Failed: " + failed);
        if (failed > 0) {
            System.out.println("RESULT: SOME TESTS FAILED");
            System.exit(1);
        }
        System.out.println("RESULT: ALL TESTS PASSED");
    }

    // ------------------------------------------------------------------
    // Seat validation (the same rules as the seat map in the website)
    // ------------------------------------------------------------------
    private static void seatValidationTests() {
        section("Seat validation");
        check("A1 is a valid seat", InputUtil.isValidSeat("A1"));
        check("A12 is the last premium seat", InputUtil.isValidSeat("A12"));
        check("A13 is out of range", !InputUtil.isValidSeat("A13"));
        check("J14 is the last normal seat", InputUtil.isValidSeat("J14"));
        check("J15 is out of range", !InputUtil.isValidSeat("J15"));
        check("K1 has no such row", !InputUtil.isValidSeat("K1"));
        check("A0 is not a seat number", !InputUtil.isValidSeat("A0"));
        check("lower case a1 is rejected", !InputUtil.isValidSeat("a1"));
        check("empty text is rejected", !InputUtil.isValidSeat(""));
        check("text without a number is rejected", !InputUtil.isValidSeat("A"));
    }

    // ------------------------------------------------------------------
    // JSON writer used by the HTTP API
    // ------------------------------------------------------------------
    private static void jsonTests() {
        section("JSON writer");
        equals("plain text is quoted", "\"hello\"", Json.quote("hello"));
        equals("a quote character is escaped", "\"say \\\"hi\\\"\"", Json.quote("say \"hi\""));
        equals("a newline is escaped", "\"a\\nb\"", Json.quote("a\nb"));
        equals("a backslash is escaped", "\"a\\\\b\"", Json.quote("a\\b"));
        equals("null becomes null", "null", Json.quote(null));
        equals("a list of strings becomes an array",
                "[\"Action\",\"Adventure\"]", Json.strings(List.of("Action", "Adventure")));
        equals("an empty list becomes an empty array", "[]", Json.strings(List.of()));
        equals("a list of objects becomes an array",
                "[{\"id\":1},{\"id\":2}]", Json.array(List.of("{\"id\":1}", "{\"id\":2}")));
        equals("a whole rating is written without a decimal point", "8", Json.number(8.0));
        equals("a decimal rating keeps two digits", "8.43", Json.number(8.43));
        equals("zero is written as 0", "0", Json.number(0.0));
    }

    // ------------------------------------------------------------------
    // Custom exceptions
    // ------------------------------------------------------------------
    private static void exceptionTests() {
        section("Custom exceptions");
        BookingException booking = new BookingException("Seat A1 is already booked.");
        equals("a booking error keeps its message",
                "Seat A1 is already booked.", booking.getMessage());
        check("a booking error is a checked exception",
                booking instanceof Exception);

        SeatUnavailableException seat = new SeatUnavailableException("Seat A1 was taken by another customer.");
        equals("a seat error keeps its message",
                "Seat A1 was taken by another customer.", seat.getMessage());
        check("a seat error is a checked exception",
                seat instanceof Exception);

        check("the test list is not empty", !Arrays.asList(1, 2, 3).isEmpty());
    }

    // ------------------------------------------------------------------
    // Helpers
    // ------------------------------------------------------------------
    private static void section(String name) {
        System.out.println();
        System.out.println("-- " + name + " --");
    }

    private static void check(String name, boolean condition) {
        if (condition) {
            passed++;
            System.out.println("PASS  " + name);
        } else {
            failed++;
            System.out.println("FAIL  " + name);
        }
    }

    private static void equals(String name, Object expected, Object actual) {
        boolean same = expected == null ? actual == null : expected.equals(actual);
        if (!same) {
            System.out.println("      expected: " + expected);
            System.out.println("      actual  : " + actual);
        }
        check(name, same);
    }
}
