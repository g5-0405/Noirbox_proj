package noirbox;

import java.time.LocalDate;

/**
 * The starting data of the project: 4 movies and 8 shows.
 *
 * It lives in its own class so Cinema stays about rules, not about content.
 * You can change the titles, prices and times here freely.
 */
public final class SampleData {

    private SampleData() {
        // utility class: never created
    }

    public static Cinema createCinema() {
        Cinema cinema = new Cinema("NOIRBOX Multiplex");

        Movie odyssey = new Movie(1, "The Odyssey", "English", 172, 8.6);
        Movie kombat = new Movie(2, "Mortal Kombat II", "English", 118, 7.4);
        Movie chhaava = new Movie(3, "Chhaava", "Hindi", 161, 8.1);
        Movie interstellar = new Movie(4, "Interstellar", "English", 169, 8.9);

        cinema.addMovie(odyssey);
        cinema.addMovie(kombat);
        cinema.addMovie(chhaava);
        cinema.addMovie(interstellar);

        LocalDate today = LocalDate.now();
        LocalDate tomorrow = today.plusDays(1);

        cinema.addShow(new Show(1, odyssey, "PVR Select Citywalk", today, "10:30 AM", 260));
        cinema.addShow(new Show(2, odyssey, "PVR Select Citywalk", today, "06:45 PM", 320));
        cinema.addShow(new Show(3, kombat, "Cinepolis DLF", today, "01:15 PM", 240));
        cinema.addShow(new Show(4, kombat, "Cinepolis DLF", today, "09:30 PM", 280));
        cinema.addShow(new Show(5, chhaava, "PVR Select Citywalk", today, "03:00 PM", 250));
        cinema.addShow(new Show(6, chhaava, "Cinepolis DLF", tomorrow, "11:00 AM", 220));
        cinema.addShow(new Show(7, interstellar, "PVR Select Citywalk", tomorrow, "07:30 PM", 340));
        cinema.addShow(new Show(8, interstellar, "Cinepolis DLF", tomorrow, "10:00 PM", 300));

        return cinema;
    }
}
