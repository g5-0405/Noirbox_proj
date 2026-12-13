import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import MovieCard from '../components/MovieCard'

const movie = {
  id: 'spiderman',
  title: 'Spider-Man: Brand New Day',
  poster: '/posters/spiderman.jpg',
  genres: ['Action', 'Adventure'],
  language: 'English',
  rating: 8.4,
  audienceRating: 8.4,
  recommendPercent: 80,
  status: 'now-showing',
}

function renderCard(overrides = {}) {
  return render(
    <MemoryRouter>
      <MovieCard movie={{ ...movie, ...overrides }} />
    </MemoryRouter>,
  )
}

describe('MovieCard', () => {
  it('shows the title, genres and language', () => {
    renderCard()
    expect(screen.getByText('Spider-Man: Brand New Day')).toBeInTheDocument()
    expect(screen.getByText('Action / Adventure · English')).toBeInTheDocument()
  })

  it('links to the movie details page', () => {
    renderCard()
    expect(screen.getByRole('link')).toHaveAttribute('href', '/movies/spiderman')
  })

  it('shows the audience verdict for a now-showing movie', () => {
    renderCard()
    expect(screen.getByText(/80%/)).toBeInTheDocument()
    expect(screen.getByText('Must Watch in Theatres')).toBeInTheDocument()
  })

  it('shows Soon instead of a rating for a coming-soon movie', () => {
    renderCard({ status: 'coming-soon', rating: 0, audienceRating: 0, recommendPercent: 0 })
    expect(screen.getByText('Soon')).toBeInTheDocument()
  })
})
