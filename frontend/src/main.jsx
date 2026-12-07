import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { ES } from './shared/i18n/es.js';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <main>
      <h1>{ES.appTitle}</h1>
      <p>{ES.appSubtitle}</p>
    </main>
  </StrictMode>,
);
