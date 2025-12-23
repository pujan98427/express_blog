import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

/**
 * Vite Configuration File
 * 
 * WHAT IS VITE?
 * Vite is a build tool that provides fast development server and optimized production builds.
 * Without Vite, you'd have to manually bundle all your files, which is slow and complex.
 * 
 * WHY DO WE NEED THIS FILE?
 * This tells Vite how to build and serve your Vue application.
 * Without this config, Vite won't know:
 * - How to process .vue files (Vue components)
 * - Where to find your source files
 * - What port to run on
 * - How to proxy API requests to your backend
 */

export default defineConfig({
  // root: path.resolve(__dirname) - Sets root to the directory where this config file is located (frontend/)
  // This ensures Vite looks for index.html in the frontend/ directory
  // Without this, when running from root with --config, Vite might look in the wrong place
  root: path.resolve(__dirname),
  
  // envDir: path.resolve(__dirname, '..') - Tells Vite to look for .env files in the parent directory (root)
  // This allows using a single .env file for both frontend and backend
  envDir: path.resolve(__dirname, '..'),
  
  // plugins: [vue()] - Enables Vue 3 support
  // Without this plugin, Vite won't understand .vue files and will throw errors
  plugins: [vue()],
  
  // CSS configuration - Vite automatically finds postcss.config.js in the root
  // PostCSS will process CSS files, which is required for Tailwind
  // Vite auto-detects postcss.config.js when it's in the same directory as vite.config.ts
  
  resolve: {
    alias: {
      // '@' alias - Lets you import files using @/ instead of relative paths
      // Example: import Component from '@/components/Component.vue' instead of '../../components/Component.vue'
      // This makes imports cleaner and easier to refactor
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 5173, // Frontend runs on port 5173 (backend runs on 3000)
    // proxy - Forwards API requests from frontend to backend
    // Without this, you'd get CORS errors when frontend tries to call backend
    // This is only needed in development - in production, you'd configure your web server differently
    proxy: {
      '/api': {
        target: 'http://localhost:3000', // Backend server
        changeOrigin: true, // Changes the origin header to match target
        rewrite: (path) => path.replace(/^\/api/, ''), // Removes /api prefix before forwarding
      },
    },
  },
})

