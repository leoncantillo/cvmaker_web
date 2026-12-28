import { fileURLToPath } from 'node:url';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/** Puts in the legal pages who is responsible for the site. */
function legalPages(name: string | undefined, email: string | undefined): Plugin {
  return {
    name: 'legal-pages',
    configResolved({ command, logger }) {
      if (command === 'build' && (!name || !email)) {
        logger.warn('VITE_LEGAL_NAME and VITE_LEGAL_EMAIL are missing: the legal pages are not ready to publish.');
      }
    },
    transformIndexHtml: (html) =>
      html
        .replaceAll('{{LEGAL_NAME}}', name || '[FALTA EL NOMBRE DEL RESPONSABLE]')
        .replaceAll('{{LEGAL_EMAIL}}', email || '[FALTA EL CORREO DE CONTACTO]'),
  };
}

const page = (file: string): string => fileURLToPath(new URL(file, import.meta.url));

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_LEGAL_');
  return {
    // Relative paths, so the site also works from a subfolder such as GitHub Pages
    base: './',
    plugins: [react(), legalPages(env['VITE_LEGAL_NAME']?.trim(), env['VITE_LEGAL_EMAIL']?.trim())],
    build: {
      rollupOptions: { input: [page('index.html'), page('terminos.html'), page('privacidad.html')] },
    },
  };
});
