import {VitePWA} from 'vite-plugin-pwa';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    build: {
      manifest: true,
      rolldownOptions: {
        output: {
          codeSplitting: {
            includeDependenciesRecursively: false,
            groups: [
              // Keep the SDK together to avoid circular initialization across lazy chunks.
              {name: 'firebase', test: /node_modules[\\/]@?firebase[\\/]/},
              {name: 'three-core', test: /three[\\/]build[\\/]three\.core\.js$/},
              {name: 'three-renderer', test: /three[\\/]build[\\/]three\.module\.js$/},
              {name: 'react-dom', test: /node_modules[\\/]react-dom[\\/]/},
            ],
          },
        },
      },
    },
    // All game art is generated from geometry. Leave legacy reference images out of dist.
    publicDir: 'pwa-public',
    plugins: [react(), tailwindcss(), VitePWA({
      registerType: 'prompt',
      manifest: {
        name: 'สวนผักลูน่า (Luna Garden)',
        short_name: 'สวนผักลูน่า',
        lang: 'th',
        display: 'standalone',
        background_color: '#ece6d8',
        theme_color: '#549266',
        start_url: './',
        scope: './',
        icons: [
          {src: 'icon-192.png', sizes: '192x192', type: 'image/png'},
          {src: 'icon-512.png', sizes: '512x512', type: 'image/png'},
          {src: 'icon-512-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable'},
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        navigateFallbackDenylist: [/^\/__\/auth/],
        // Only precache the build. Firebase and Google requests stay on the network.
        runtimeCaching: [],
      },
    })],
    // Pre-bundle pre-installed React hook libraries at boot so lazy discovery
    // with HMR disabled cannot split React across mismatched .vite/deps hashes.
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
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
