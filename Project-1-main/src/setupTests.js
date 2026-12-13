// Extra matchers such as toBeInTheDocument() and toHaveAttribute().
import '@testing-library/jest-dom'

// jsdom does not provide TextEncoder/TextDecoder, but react-router needs them.
import { TextDecoder, TextEncoder } from 'node:util'

if (typeof global.TextEncoder === 'undefined') {
  global.TextEncoder = TextEncoder
}
if (typeof global.TextDecoder === 'undefined') {
  global.TextDecoder = TextDecoder
}
