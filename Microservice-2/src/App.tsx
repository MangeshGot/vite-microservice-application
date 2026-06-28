import { useState, useEffect } from 'react'
import reactLogo from './assets/react.svg'
import viteLogo from './assets/vite.svg'
import './App.css'

interface AppProps {
  isEmbedded?: boolean;
}

function App({ isEmbedded = false }: AppProps) {
  const [count, setCount] = useState(0)
  const [hostMessages, setHostMessages] = useState<Array<{ text: string; time: string }>>([])

  useEffect(() => {
    const handleHostEvent = (e: Event) => {
      const customEvent = e as CustomEvent;
      if (customEvent.detail) {
        setHostMessages((prev) => [
          ...prev,
          {
            text: customEvent.detail.message || 'Received event from Host',
            time: customEvent.detail.timestamp || new Date().toLocaleTimeString(),
          },
        ].slice(-5));
      }
    };

    window.addEventListener('host-to-remote', handleHostEvent);
    return () => {
      window.removeEventListener('host-to-remote', handleHostEvent);
    };
  }, []);

  const sendEventToHost = () => {
    const nextCount = count + 1;
    const event = new CustomEvent('remote-to-host', {
      detail: {
        message: `Action from Remote App! Counter incremented to ${nextCount}`,
        timestamp: new Date().toLocaleTimeString(),
        data: { remoteCount: nextCount }
      }
    });
    window.dispatchEvent(event);
    setCount(nextCount);
  };

  if (isEmbedded) {
    return (
      <div className="remote-widget">
        <div className="remote-widget-header">
          <div className="remote-title-group">
            <span className="remote-status-dot pulse"></span>
            <span className="remote-badge">REMOTE COMPONENT (MICROSERVICE-2)</span>
          </div>
          <div className="logos-row">
            <img src={viteLogo} className="logo-mini" alt="Vite" />
            <img src={reactLogo} className="logo-mini spin" alt="React" />
          </div>
        </div>
        
        <div className="remote-widget-body">
          <p className="widget-desc">
            Embedded dynamically from <span className="highlight">port 5174</span> as a custom element.
          </p>

          <div className="widget-controls">
            <button 
              type="button" 
              className="btn-remote"
              onClick={sendEventToHost}
            >
              Increment & Trigger Event (Count: {count})
            </button>
          </div>

          <div className="messages-box">
            <div className="messages-header">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
              </svg>
              <h4>Logs from Host (Microservice-1):</h4>
            </div>
            {hostMessages.length === 0 ? (
              <div className="placeholder-text">Listening for host broadcasts...</div>
            ) : (
              <ul className="message-list">
                {hostMessages.map((msg, idx) => (
                  <li key={idx} className="message-item fade-in">
                    <span className="msg-time">{msg.time}</span>
                    <span className="msg-text">{msg.text}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    )
  }

  // Standalone App View
  return (
    <div className="standalone-container">
      {/* Global Navigation Bar */}
      <nav className="global-nav">
        <div className="nav-brand">
          <span className="nav-logo-dot"></span>
          <span className="nav-title">MFE HUB</span>
        </div>
        <div className="nav-links">
          <a href={import.meta.env.DEV ? "http://localhost:5173/" : "/"} className="nav-link">
            Microservice-1 (Host Shell)
          </a>
          <a href={import.meta.env.DEV ? "http://localhost:5174/microservice-2-app/" : "/microservice-2-app/"} className="nav-link active">
            Microservice-2 (Remote Standalone)
          </a>
        </div>
      </nav>

      <header className="standalone-header">
        <div className="header-logos">
          <img src={viteLogo} className="logo-large" alt="Vite" />
          <img src={reactLogo} className="logo-large spin" alt="React" />
        </div>
        <h1>Microservice-2</h1>
        <p className="subtitle">Running Standalone on Port 5174</p>
      </header>

      <main className="standalone-content">
        <div className="card">
          <h2>Interactive Remote Module</h2>
          <p>This is the standalone view of the remote microfrontend. It can also be loaded inside Microservice-1.</p>
          <button 
            type="button" 
            className="btn btn-secondary"
            onClick={sendEventToHost}
          >
            Increment & Send Custom Event (Count: {count})
          </button>
        </div>

        <div className="card text-left">
          <h3>Host Event Stream</h3>
          {hostMessages.length === 0 ? (
            <p className="placeholder-text">No events received. Mount this app inside Microservice-1 to communicate.</p>
          ) : (
            <ul className="message-list">
              {hostMessages.map((msg, idx) => (
                <li key={idx} className="message-item">
                  <span className="msg-time">{msg.time}</span>
                  <span className="msg-text">{msg.text}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </main>
    </div>
  )
}

export default App

