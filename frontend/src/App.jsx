import { useState, useEffect } from 'react'
import './App.css'

function App() {
  const [count, setCount] = useState(0)
  const [apiStatus, setApiStatus] = useState('Not connected')

  return (
    <div className="container">
      <header className="header">
        <h1>React + Laravel Monorepo</h1>
        <p className="subtitle">Frontend React App (Vite) &amp; Backend Laravel REST API</p>
      </header>

      <main className="main-content">
        <div className="card">
          <h2>Frontend Counter</h2>
          <button className="btn" onClick={() => setCount((c) => c + 1)}>
            Count is {count}
          </button>
        </div>

        <div className="card">
          <h2>Backend API Status</h2>
          <p className="status-text">{apiStatus}</p>
        </div>
      </main>
    </div>
  )
}

export default App
