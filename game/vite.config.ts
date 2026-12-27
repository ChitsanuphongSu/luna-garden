import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    build: {
      rolldownOptions: {
        output: {
          codeSplitting: {
            includeDependenciesRecursively: false,
            groups: [
              {name: 'firebase-firestore', test: /@firebase[\\/]firestore[\\/]/},
              {name: 'firebase-auth', test: /@firebase[\\/]auth[\\/]/},
              {name: 'three-core', test: /three[\\/]build[\\/]three\.core\.js$/},
              {name: 'three-renderer', test: /three[\\/]build[\\/]three\.module\.js$/},
              {name: 'react-dom', test: /node_modules[\\/]react-dom[\\/]/},
            ],
          },
        },
      },
    },
    // All game art is generated from geometry. Leave legacy reference images out of dist.
    publicDir: false as const,
    plugins: [react(),tailwindcss()],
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
