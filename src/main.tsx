import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { refreshGuestCV } from './services/guestCv';
import './styles/index.scss';

const ROOT_ELEMENT_ID = 'root';

const rootElement = document.getElementById(ROOT_ELEMENT_ID);

if (rootElement === null) {
  throw new Error(
    `Unable to bootstrap the application: #${ROOT_ELEMENT_ID} was not found.`,
  );
}

// A page opened before a new release asks for files that no longer exist: reload once to update it.
const RELOADED_KEY = 'cvmaker_reloaded_at';
window.addEventListener('vite:preloadError', (event) => {
  if (Date.now() - Number(sessionStorage.getItem(RELOADED_KEY)) < 60_000) return;
  sessionStorage.setItem(RELOADED_KEY, String(Date.now()));
  event.preventDefault();
  window.location.reload();
});

refreshGuestCV();

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
