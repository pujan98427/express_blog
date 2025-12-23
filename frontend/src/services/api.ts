/**
 * API Service - Centralized Axios Instance
 * 
 * WHAT IS THIS FILE?
 * This creates a configured axios instance that all components use.
 * Instead of importing axios directly, components import this.
 * 
 * WHY IS THIS BETTER?
 * 1. Centralized configuration - Set headers, base URL, interceptors once
 * 2. Consistent behavior - All requests use the same settings
 * 3. Easy to add features - Authentication tokens, error handling, logging
 * 4. Easier testing - Can mock this service instead of axios
 * 
 * WHAT HAPPENS IF WE DON'T USE THIS?
 * - Each component configures axios differently
 * - Hard to add authentication (would need to add token to every request)
 * - Hard to handle errors consistently
 * - Hard to log all API calls for debugging
 */

import axios, { AxiosInstance, AxiosError } from 'axios'
import { apiConfig } from '../config/api'

/**
 * Create a configured axios instance
 * 
 * This is like creating a "customized" version of axios
 * with all your settings pre-configured
 */
const apiClient: AxiosInstance = axios.create({
  // Base URL - All requests will be relative to this
  // Example: baseURL: 'http://localhost:3000'
  //          apiClient.get('/posts') -> http://localhost:3000/posts
  baseURL: apiConfig.baseURL,
  
  // Timeout - How long to wait for response before giving up
  timeout: apiConfig.timeout,
  
  // Default headers - Applied to all requests
  headers: {
    'Content-Type': 'application/json',
    // You can add authentication tokens here later:
    // 'Authorization': `Bearer ${token}`
  },
})

/**
 * Request Interceptor
 * Runs BEFORE every request is sent
 * 
 * Use this to:
 * - Add authentication tokens
 * - Log requests for debugging
 * - Modify request data
 */
apiClient.interceptors.request.use(
  (config) => {
    // Log request in development (helps with debugging)
    if (import.meta.env.DEV) {
      console.log(`🚀 API Request: ${config.method?.toUpperCase()} ${config.url}`)
    }
    
    // Example: Add auth token if available
    // const token = localStorage.getItem('token')
    // if (token) {
    //   config.headers.Authorization = `Bearer ${token}`
    // }
    
    return config
  },
  (error) => {
    // Handle request error (rare, but possible)
    console.error('❌ Request Error:', error)
    return Promise.reject(error)
  }
)

/**
 * Response Interceptor
 * Runs AFTER every response is received
 * 
 * Use this to:
 * - Handle common errors globally
 * - Transform response data
 * - Handle authentication errors
 */
apiClient.interceptors.response.use(
  (response) => {
    // Log successful responses in development
    if (import.meta.env.DEV) {
      console.log(`✅ API Response: ${response.config.method?.toUpperCase()} ${response.config.url}`, response.data)
    }
    
    // Return the response data directly (optional - makes it easier to use)
    return response
  },
  (error: AxiosError) => {
    // Handle response errors globally
    
    if (error.response) {
      // Server responded with error status (4xx, 5xx)
      const status = error.response.status
      const message = (error.response.data as any)?.error || error.message
      
      console.error(`❌ API Error [${status}]:`, message)
      
      // Handle specific error cases
      if (status === 401) {
        // Unauthorized - User needs to login
        // You could redirect to login page here
        console.error('Authentication required')
      } else if (status === 403) {
        // Forbidden - User doesn't have permission
        console.error('Access denied')
      } else if (status === 404) {
        // Not found
        console.error('Resource not found')
      } else if (status >= 500) {
        // Server error
        console.error('Server error - please try again later')
      }
    } else if (error.request) {
      // Request was made but no response received
      // This usually means the server is not running
      console.error('❌ No response from server - Is the backend running?')
    } else {
      // Something else happened
      console.error('❌ Request setup error:', error.message)
    }
    
    // Return the error so components can handle it
    return Promise.reject(error)
  }
)

/**
 * Export the configured axios instance
 * 
 * Components should import this instead of axios directly:
 * 
 * ❌ BAD: import axios from 'axios'
 * ✅ GOOD: import apiClient from '@/services/api'
 */
export default apiClient

/**
 * Helper function to get full URL for an endpoint
 * Useful for debugging or displaying URLs
 */
export const getApiUrl = (endpoint: string): string => {
  return `${apiConfig.baseURL}${endpoint}`
}

