import { Suspense, lazy } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import { AppProvider } from './context/AppContext'

// Each page is loaded only when the user opens it (lazy loading + code splitting),
// so the first screen stays small and fast.
const Home = lazy(() => import('./pages/Home'))
const Movies = lazy(() => import('./pages/Movies'))
const MovieDetails = lazy(() => import('./pages/MovieDetails'))
const Showtimes = lazy(() => import('./pages/Showtimes'))
const SeatSelection = lazy(() => import('./pages/SeatSelection'))
const Checkout = lazy(() => import('./pages/Checkout'))
const Confirmation = lazy(() => import('./pages/Confirmation'))
const MyBookings = lazy(() => import('./pages/MyBookings'))

function PageLoading() {
  return (
    <div className="loader" aria-label="Loading page" style={{ margin: '120px auto' }} />
  )
}

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Suspense fallback={<PageLoading />}>
          <Routes>
            <Route element={<Layout />}>
              <Route path="/" element={<Home />} />
              <Route path="/movies" element={<Movies />} />
              <Route path="/movies/:movieId" element={<MovieDetails />} />
              <Route path="/movies/:movieId/showtimes" element={<Showtimes />} />
              <Route path="/seats/:showId" element={<SeatSelection />} />
              <Route path="/checkout" element={<Checkout />} />
              <Route path="/confirmation/:bookingId" element={<Confirmation />} />
              <Route path="/bookings" element={<MyBookings />} />
              <Route path="/my-bookings" element={<MyBookings />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </Suspense>
      </BrowserRouter>
    </AppProvider>
  )
}
