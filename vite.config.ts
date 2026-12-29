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

/** The image of a shared link needs the full address of the site. */
function linkPreview(siteUrl: string | undefined): Plugin {
  return {
    name: 'link-preview',
    configResolved({ command, logger }) {
      if (command === 'build' && !siteUrl) {
        logger.warn('VITE_SITE_URL is missing: shared links will not show an image.');
      }
    },
    transformIndexHtml: (html) => html.replaceAll('{{SITE_URL}}', siteUrl?.replace(/\/$/, '') ?? ''),
  };
}

const page = (file: string): string => fileURLToPath(new URL(file, import.meta.url));

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  // Render sets the second one by itself; the first is for a site with its own domain
  const siteUrl = env['VITE_SITE_URL']?.trim() || process.env['RENDER_EXTERNAL_URL'];
  return {
    // Relative paths, so the site also works from a subfolder such as GitHub Pages
    base: './',
    plugins: [react(), legalPages(env['VITE_LEGAL_NAME']?.trim(), env['VITE_LEGAL_EMAIL']?.trim()), linkPreview(siteUrl)],
    build: {
      rollupOptions: { input: [page('index.html'), page('terminos.html'), page('privacidad.html')] },
    },
  };
});
