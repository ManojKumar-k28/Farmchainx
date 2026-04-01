import { defineConfig } from 'vite';

export default defineConfig({
  base: '/farmchainx/',
  server: {
    host: '0.0.0.0',
    port: 4200,
    strictPort: true, // Fail if port 4200 is busy
  },
  preview: {
    host: '0.0.0.0',
    port: 4200,
  },
  resolve: {
    alias: {
      // Common Angular-to-Vite path mapping if needed
      '@': '/src',
    },
  },
  build: {
    outDir: 'dist/farmchainx-frontend',
    emptyOutDir: true,
  },
});
