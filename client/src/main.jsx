import React from 'react'
import { createRoot } from 'react-dom/client'
import App, { Review } from './App.jsx'

const showReview = !import.meta.env.VITE_API_URL && new URLSearchParams(location.search).has('review')
createRoot(document.getElementById('root')).render(showReview ? <Review /> : <App />)

if (!showReview && matchMedia('(min-width: 1024px)').matches) {
  import('./welcome.js').then(({ startWelcome }) => startWelcome())
}
