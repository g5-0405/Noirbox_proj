import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import EmptyState, { Loader } from '../components/EmptyState'

describe('EmptyState', () => {
  it('shows the title and the message', () => {
    render(
      <MemoryRouter>
        <EmptyState title="No movies found" message="Try another genre." />
      </MemoryRouter>,
    )
    expect(screen.getByText('No movies found')).toBeInTheDocument()
    expect(screen.getByText('Try another genre.')).toBeInTheDocument()
  })

  it('shows a button link when a route and a label are given', () => {
    render(
      <MemoryRouter>
        <EmptyState title="No bookings" message="Book a show first." to="/movies" cta="Browse movies" />
      </MemoryRouter>,
    )
    expect(screen.getByRole('link', { name: 'Browse movies' })).toHaveAttribute('href', '/movies')
  })

  it('shows a loading spinner with a label', () => {
    render(<Loader />)
    expect(screen.getByLabelText('Loading')).toBeInTheDocument()
  })
})
