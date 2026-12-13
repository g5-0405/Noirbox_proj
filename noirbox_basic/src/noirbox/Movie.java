package noirbox;

/**
 * One movie.
 *
 * All fields are "final", so a Movie cannot be changed after it is created.
 * This is encapsulation: the fields are private and are read through getters.
 */
public class Movie {

    private final int id;
    private final String title;
    private final String language;
    private final int durationMinutes;
    private final double rating;

    public Movie(int id, String title, String language, int durationMinutes, double rating) {
        this.id = id;
        this.title = title;
        this.language = language;
        this.durationMinutes = durationMinutes;
        this.rating = rating;
    }

    public int getId() {
        return id;
    }

    public String getTitle() {
        return title;
    }

    public String getLanguage() {
        return language;
    }

    public int getDurationMinutes() {
        return durationMinutes;
    }

    public double getRating() {
        return rating;
    }

    /** 172 minutes becomes "2h 52m". */
    public String getDurationText() {
        return (durationMinutes / 60) + "h " + (durationMinutes % 60) + "m";
    }

    @Override
    public String toString() {
        return "[" + id + "] " + title
                + " (" + language + ", " + getDurationText() + ")"
                + "  rating " + rating + "/10";
    }
}
