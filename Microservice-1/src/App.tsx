import React, { useState, useEffect, useRef } from 'react'
import reactLogo from './assets/react.svg'
import viteLogo from './assets/vite.svg'
import './App.css'

// Declare custom element for TS compiler under react module
declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      'microservice-2-app': React.DetailedHTMLProps<React.HTMLAttributes<HTMLElement>, HTMLElement>;
    }
  }
}


interface EventLog {
  id: string;
  source: 'Host' | 'Remote';
  message: string;
  time: string;
  data?: any;
}

function App() {
  const [hostCount, setHostCount] = useState(0)
  const [logs, setLogs] = useState<EventLog[]>([])
  const [remoteStatus, setRemoteStatus] = useState<'loading' | 'connected' | 'error'>('loading')
  const logEndRef = useRef<HTMLDivElement>(null)

  // Listen to remote events
  useEffect(() => {
    const handleRemoteEvent = (e: Event) => {
      const customEvent = e as CustomEvent;
      if (customEvent.detail) {
        const newLog: EventLog = {
          id: Math.random().toString(36).substr(2, 9),
          source: 'Remote',
          message: customEvent.detail.message || 'Custom Event triggered by Remote',
          time: customEvent.detail.timestamp || new Date().toLocaleTimeString(),
          data: customEvent.detail.data
        };
        setLogs(prev => [...prev, newLog]);
      }
    };

    window.addEventListener('remote-to-host', handleRemoteEvent);
    return () => {
      window.removeEventListener('remote-to-host', handleRemoteEvent);
    };
  }, []);

  // Scroll to bottom of log stream
  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  // Load Remote Microfrontend Script Dynamically
  useEffect(() => {
    if (customElements.get('microservice-2-app')) {
      setRemoteStatus('connected');
      return;
    }

    const scriptUrl = import.meta.env.DEV
      ? 'http://localhost:5174/microservice-2-app/src/main.tsx'
      : '/microservice-2-app/assets/main.js';

    const script = document.createElement('script');
    script.type = 'module';
    script.src = scriptUrl;
    script.async = true;

    script.onload = () => {
      setTimeout(() => {
        if (customElements.get('microservice-2-app')) {
          setRemoteStatus('connected');
          const newLog: EventLog = {
            id: 'init-success-' + Math.random().toString(36).substr(2, 9),
            source: 'Host',
            message: 'Successfully loaded remote microfrontend bundle!',
            time: new Date().toLocaleTimeString()
          };
          setLogs(prev => [...prev, newLog]);
        } else {
          setRemoteStatus('error');
        }
      }, 200);
    };

    script.onerror = () => {
      setRemoteStatus('error');
      const newLog: EventLog = {
        id: 'init-failed-' + Math.random().toString(36).substr(2, 9),
        source: 'Host',
        message: 'Failed to load remote microfrontend bundle from ' + scriptUrl,
        time: new Date().toLocaleTimeString()
      };
      setLogs(prev => [...prev, newLog]);
    };

    document.head.appendChild(script);
  }, []);

  // Broadcast event to remote application
  const broadcastEvent = () => {
    const nextCount = hostCount + 1;
    const msg = `Host Broadcast Event #${nextCount}`;
    const timestamp = new Date().toLocaleTimeString();

    const event = new CustomEvent('host-to-remote', {
      detail: {
        message: msg,
        timestamp: timestamp,
        data: { hostCount: nextCount }
      }
    });

    window.dispatchEvent(event);
    setHostCount(nextCount);

    const newLog: EventLog = {
      id: Math.random().toString(36).substr(2, 9),
      source: 'Host',
      message: `Broadcasted event to Remote App: "${msg}"`,
      time: timestamp
    };
    setLogs(prev => [...prev, newLog]);
  };

  const clearLogs = () => {
    setLogs([]);
  };

  return (
    <div className="dashboard-container">
      {/* Dynamic Glassmorphic Background Shapes */}
      <div className="bg-glow bg-glow-1"></div>
      <div className="bg-glow bg-glow-2"></div>

      {/* Global Navigation Bar */}
      <nav className="global-nav">
        <div className="nav-brand">
          <span className="nav-logo-dot"></span>
          <span className="nav-title">MFE HUB</span>
        </div>
        <div className="nav-links">
          <a href={import.meta.env.DEV ? "http://localhost:5173/" : "/"} className="nav-link active">
            Microservice-1 (Host Shell)
          </a>
          <a href={import.meta.env.DEV ? "http://localhost:5174/microservice-2-app/" : "/microservice-2-app/"} className="nav-link">
            Microservice-2 (Remote Standalone)
          </a>
        </div>
      </nav>

      <header className="dashboard-header">
        <div className="header-brand">
          <div className="logo-assembly">
            <img src={viteLogo} className="logo-pulse" alt="Vite logo" />
            <img src={reactLogo} className="logo-spin" alt="React logo" />
          </div>
          <div className="brand-text">
            <h1>Microservice Control Center</h1>
            <p>React 19 & Vite 8 Federated Shell</p>
          </div>
        </div>

        {/* Microfrontend Connection Status Indicators */}
        <div className="status-board">
          <div className="status-card">
            <span className="dot dot-active"></span>
            <div className="status-info">
              <span className="status-label">Microservice-1 (Host)</span>
              <span className="status-value">Active (Port 5173)</span>
            </div>
          </div>
          <div className="status-card">
            <span className={`dot ${remoteStatus === 'connected' ? 'dot-active' : remoteStatus === 'loading' ? 'dot-pending' : 'dot-error'}`}></span>
            <div className="status-info">
              <span className="status-label">Microservice-2 Component</span>
              <span className="status-value">
                {remoteStatus === 'connected' && 'Connected (Port 5174)'}
                {remoteStatus === 'loading' && 'Connecting...'}
                {remoteStatus === 'error' && 'Offline / Error'}
              </span>
            </div>
          </div>
        </div>
      </header>

      <main className="dashboard-grid">
        {/* Left Control Panel & Logs Column */}
        <section className="panel-col control-panel">
          <div className="glass-card panel-card">
            <h3>Microservice-1 Host Shell</h3>
            <p className="card-desc">
              Control interactions and monitor event communications between both applications.
            </p>

            <div className="action-row">
              <button
                type="button"
                className="btn btn-primary btn-glow"
                onClick={broadcastEvent}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
                  <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
                </svg>
                Broadcast Event to Microservice-2
              </button>
            </div>

            <div className="meta-stats">
              <div className="stat-item">
                <span className="stat-num">{hostCount}</span>
                <span className="stat-label">Host Clicks</span>
              </div>
              <div className="stat-item">
                <span className="stat-num">{logs.length}</span>
                <span className="stat-label">Events Logged</span>
              </div>
            </div>
          </div>

          <div className="glass-card panel-card log-panel">
            <div className="log-panel-header">
              <h3>Live Event Stream</h3>
              <button type="button" className="btn-clear" onClick={clearLogs}>
                Clear
              </button>
            </div>
            
            <div className="log-stream">
              {logs.length === 0 ? (
                <div className="no-logs">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path>
                  </svg>
                  <p>No active event transmissions detected.</p>
                </div>
              ) : (
                <div className="log-list">
                  {logs.map((log) => (
                    <div key={log.id} className={`log-item ${log.source.toLowerCase()}-log`}>
                      <div className="log-meta">
                        <span className="log-badge">{log.source}</span>
                        <span className="log-time">{log.time}</span>
                      </div>
                      <p className="log-msg">{log.message}</p>
                      {log.data && (
                        <pre className="log-data">
                          {JSON.stringify(log.data)}
                        </pre>
                      )}
                    </div>
                  ))}
                  <div ref={logEndRef} />
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Right Embedded Remote App Column */}
        <section className="panel-col remote-panel">
          <div className="glass-card remote-container-card">
            <h3>Microservice-2 Sandbox Container</h3>
            <p className="card-desc">
              The card below renders the custom element exported by Microservice-2.
            </p>

            <div className="remote-embed-area">
              {remoteStatus === 'connected' && (
                <div className="remote-mount-wrapper fade-in">
                  <microservice-2-app />
                </div>
              )}

              {remoteStatus === 'loading' && (
                <div className="loading-state">
                  <div className="spinner"></div>
                  <p>Loading remote bundle from port 5174...</p>
                </div>
              )}

              {remoteStatus === 'error' && (
                <div className="error-state">
                  <div className="error-icon">⚠️</div>
                  <h4>Remote Connection Failed</h4>
                  <p>
                    Could not establish connection to the remote microfrontend. Make sure Microservice-2 is running.
                  </p>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => window.location.reload()}
                  >
                    Retry Connection
                  </button>
                </div>
              )}
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}

export default App

