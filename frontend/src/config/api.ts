/**
 * API Configuration
 * 
 * WHAT IS THIS FILE?
 * This file centralizes all API-related configuration in one place.
 * Instead of hardcoding URLs throughout your code, you define them here once.
 * 
 * WHY IS THIS BETTER?
 * 1. Single source of truth - Change URL in one place, affects entire app
 * 2. Environment-specific - Different URLs for development, staging, production
 * 3. Easier maintenance - No need to search and replace URLs everywhere
 * 4. Type safety - TypeScript ensures you use the correct values
 * 
 * WHAT HAPPENS IF WE DON'T USE THIS?
 * - Hardcoded URLs scattered throughout code
 * - Hard to change when deploying to different environments
 * - Risk of forgetting to update URLs in some files
 * - No way to easily switch between dev/staging/production
 */

/**
 * Get API base URL from environment variables
 * 
 * Vite exposes environment variables through import.meta.env
 * Variables starting with VITE_ are exposed to the client
 * 
 * Development: Uses Vite proxy (http://localhost:5173/api -> http://localhost:3000)
 * Production: Uses full backend URL (https://api.yoursite.com)
 */
const getApiBaseUrl = (): string => {
  // Check if we have a custom API URL from environment
  if (import.meta.env.VITE_API_URL) {
    return import.meta.env.VITE_API_URL
  }
  
  // In development, use the proxy (Vite forwards /api to backend)
  // This avoids CORS issues and works seamlessly
  if (import.meta.env.DEV) {
    return '/api' // Vite proxy handles this
  }
  
  // In production, use the full backend URL
  // You'll set this when building for production
  return import.meta.env.VITE_API_URL || 'http://localhost:3000'
}

/**
 * API Configuration Object
 * Export this so other files can use it
 */
export const apiConfig = {
  // Base URL for all API requests
  baseURL: getApiBaseUrl(),
  
  // Timeout for requests (5 seconds)
  // If server doesn't respond in 5 seconds, request fails
  timeout: 5000,
  
  // API endpoints - Define all your endpoints here
  // This makes it easy to see all available endpoints and change them
  endpoints: {
    posts: {
      list: '/posts',           // GET - Get all posts
      categories: '/posts/categories', // GET - Get all unique categories
      create: '/posts',          // POST - Create new post
      get: (id: number) => `/posts/${id}`,    // GET - Get single post (with base64 image)
      getBySlug: (slug: string) => `/posts/slug/${slug}`, // GET - Get single post by slug
      getImage: (id: number) => `/posts/${id}/image`, // GET - Get image binary data
      update: (id: number) => `/posts/${id}`, // PUT - Update post by ID
      updateBySlug: (slug: string) => `/posts/slug/${slug}`, // PUT - Update post by slug
      delete: (id: number) => `/posts/${id}`, // DELETE - Delete post
    },
    // Add more endpoints as your app grows:
    // users: {
    //   list: '/users',
    //   login: '/users/login',
    // },
  },
} as const

/**
 * TypeScript type for API endpoints
 * This ensures type safety when using endpoints
 */
export type ApiEndpoints = typeof apiConfig.endpoints

