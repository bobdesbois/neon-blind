import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  // Chemins relatifs : la page marchera aussi dans un sous-dossier de GitHub Pages.
  base: './',
});
