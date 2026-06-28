import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

class MicroSample2Element extends HTMLElement {
  private reactRoot: ReturnType<typeof createRoot> | null = null;

  connectedCallback() {
    const container = document.createElement('div');
    container.style.width = '100%';
    this.appendChild(container);

    this.reactRoot = createRoot(container);
    this.reactRoot.render(
      <StrictMode>
        <App isEmbedded={true} />
      </StrictMode>
    );
  }

  disconnectedCallback() {
    if (this.reactRoot) {
      const root = this.reactRoot;
      this.reactRoot = null;
      // Allow current render batch to complete before unmounting
      setTimeout(() => {
        root.unmount();
      }, 0);
    }
  }
}

if (!customElements.get('microservice-2-app')) {
  customElements.define('microservice-2-app', MicroSample2Element);
}

const rootEl = document.getElementById('remote-root');
if (rootEl) {
  createRoot(rootEl).render(
    <StrictMode>
      <App isEmbedded={false} />
    </StrictMode>,
  )
}

