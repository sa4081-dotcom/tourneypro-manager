import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    base: './',
    build: {
      rollupOptions: {
        input: {
          index: path.resolve(__dirname, 'app.html'),
        },
      },
    },
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ and syncs final built index.html + assets/ to root
      // so GitHub Pages (Branch: main, Folder: / root) works directly without Actions.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }

          const distAppHtml = path.resolve(distDir, 'app.html');
          const distIndexHtml = path.resolve(distDir, 'index.html');
          if (fs.existsSync(distAppHtml)) {
            fs.renameSync(distAppHtml, distIndexHtml);
          }

          // Sync built index.html and assets/ to repository root for zero-build GitHub Pages
          if (fs.existsSync(distIndexHtml)) {
            fs.copyFileSync(distIndexHtml, path.resolve(__dirname, 'index.html'));
          }
          const builtAssets = path.resolve(distDir, 'assets');
          const rootAssets = path.resolve(__dirname, 'assets');
          if (fs.existsSync(builtAssets)) {
            fs.rmSync(rootAssets, {recursive: true, force: true});
            fs.cpSync(builtAssets, rootAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
