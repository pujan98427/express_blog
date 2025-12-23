/// <reference types="vite/client" />

/**
 * Vite Environment Variables Type Definitions
 * 
 * WHAT IS THIS FILE?
 * This tells TypeScript about Vite's environment variables.
 * Without this, TypeScript doesn't know about import.meta.env
 * 
 * WHY DO WE NEED THIS?
 * - TypeScript needs to know what properties exist on import.meta.env
 * - Provides autocomplete for environment variables
 * - Ensures type safety when using environment variables
 * 
 * WHAT HAPPENS IF WE DON'T HAVE THIS?
 * - TypeScript errors: "Property 'env' does not exist on type 'ImportMeta'"
 * - No autocomplete for environment variables
 * - Type checking doesn't work for env variables
 */

interface ImportMetaEnv {
  /**
   * Base URL for API requests
   * Set this in .env file: VITE_API_URL=http://localhost:3000
   * 
   * Development: Leave empty to use Vite proxy (/api)
   * Production: Set to your backend URL
   */
  readonly VITE_API_URL?: string

  /**
 * Number of posts to display per page
 * Set this in .env file: VITE_POSTS_PER_PAGE=10
 */
readonly VITE_POSTS_PER_PAGE: number
  
  /**
   * Development mode flag
   * Automatically set by Vite
   * true in development, false in production
   */
  readonly DEV: boolean
  
  /**
   * Production mode flag
   * Automatically set by Vite
   * true in production, false in development
   */
  readonly PROD: boolean
  
  /**
   * Base URL for the app
   * Automatically set by Vite
   */
  readonly BASE_URL: string
  
  /**
   * Mode (development, production, etc.)
   * Automatically set by Vite
   */
  readonly MODE: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

