import '@fontsource/oxanium/600.css';
import '@fontsource/oxanium/800.css';
import './styles.css';

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { App } from './App';

const racine = document.getElementById('racine');
if (!racine) {
  throw new Error('Élément #racine introuvable dans index.html');
}

createRoot(racine).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
