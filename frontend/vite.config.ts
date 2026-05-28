import path from 'path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// https://vite.dev/config/
export default defineConfig({
  envDir: path.resolve(__dirname, '..'),
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  // shadcn icons import lucide-react/dist/esm/icons/* directly (bundle-barrel-imports).
  optimizeDeps: {
    include: [
      'lucide-react/dist/esm/icons/loader-2',
      'lucide-react/dist/esm/icons/x',
      'lucide-react/dist/esm/icons/check',
      'lucide-react/dist/esm/icons/chevron-down',
      'lucide-react/dist/esm/icons/chevron-up',
    ],
  },
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
      '/jobs': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
      '/repositories': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) {
            return;
          }
          if (id.includes('react-dom') || id.includes('scheduler')) {
            return 'vendor-react';
          }
          if (id.includes('node_modules/react/')) {
            return 'vendor-react';
          }
        },
      },
    },
  },
});
