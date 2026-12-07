import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import './index.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {/* BrowserRouter watches the address bar so components can read and change the URL. */}
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
)
