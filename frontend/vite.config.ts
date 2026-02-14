import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react-swc';

export default defineConfig({
  plugins: [react()],
  base: './', // Relative paths for itch.io iframe deployment
  build: {
    outDir: 'dist',
    sourcemap: false,
    minify: 'esbuild',
    target: 'es2020',
    // Disable crossorigin attributes for itch.io CSP compatibility
    modulePreload: false,
    cssCodeSplit: false,
  },
  server: {
    port: 5173,
  },
});
