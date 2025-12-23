<script setup lang="ts">
  import { ref, onMounted } from 'vue'
  import { useRoute, useRouter } from 'vue-router'
  import axios from 'axios'
  import { apiConfig } from '@/config/api'

  const route = useRoute()
  const router = useRouter()
  
  const post = ref<any>(null)
  const loading = ref(true)
  const error = ref('')

  onMounted(async () => {
    const slug = route.params.slug as string
    
    try {
      loading.value = true
      const response = await axios.get(
        `${apiConfig.baseURL}${apiConfig.endpoints.posts.getBySlug(slug)}`
      )
      post.value = response.data
    } catch (err: any) {
      console.error('Error fetching post:', err)
      if (err.response?.status === 404) {
        error.value = 'Post not found'
      } else {
        error.value = 'Failed to load post. Please try again.'
      }
    } finally {
      loading.value = false
    }
  })
</script>

<template>
  <div class="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-12 px-4 sm:px-6 lg:px-8">
    <div class="max-w-4xl mx-auto">
      <!-- Loading State -->
      <div v-if="loading" class="text-center py-20">
        <div class="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
        <p class="mt-4 text-gray-600">Loading post...</p>
      </div>

      <!-- Error State -->
      <div v-else-if="error" class="bg-white rounded-lg shadow-xl p-8 text-center">
        <div class="text-red-600 mb-4">
          <svg class="mx-auto h-16 w-16" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
        </div>
        <h2 class="text-2xl font-bold text-gray-900 mb-2">{{ error }}</h2>
        <button
          @click="router.push('/bloglist')"
          class="mt-4 px-6 py-3 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700 transition-colors"
        >
          Back to Posts
        </button>
      </div>

      <!-- Post Content -->
      <div v-else-if="post" class="bg-white rounded-lg shadow-xl overflow-hidden">
        <!-- Post Image -->
        <div v-if="post.image_url" class="w-full h-96 bg-gray-200">
          <img
            :src="post.image_url"
            :alt="post.title"
            class="w-full h-full object-cover"
          />
        </div>

        <!-- Post Content -->
        <div class="p-8">
          <!-- Category Badge -->
          <div class="mb-4">
            <span class="inline-block px-3 py-1 text-sm font-semibold text-indigo-600 bg-indigo-100 rounded-full">
              {{ post.category }}
            </span>
          </div>

          <!-- Title -->
          <h1 class="text-4xl font-bold text-gray-900 mb-4">
            {{ post.title }}
          </h1>

          <!-- Meta Information -->
          <div class="flex items-center text-sm text-gray-500 mb-6 pb-6 border-b border-gray-200">
            <svg class="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            <span>{{ new Date(post.created_at).toLocaleDateString('en-US', { 
              year: 'numeric', 
              month: 'long', 
              day: 'numeric' 
            }) }}</span>
            <span class="mx-2">•</span>
            <span>Slug: <code class="bg-gray-100 px-2 py-1 rounded text-xs">{{ post.slug }}</code></span>
          </div>

          <!-- Actions -->
          <div class="flex gap-4 mt-8">
            <button
              @click="router.push('/bloglist')"
              class="px-6 py-3 border border-gray-300 rounded-lg text-gray-700 font-medium hover:bg-gray-50 transition-colors"
            >
              ← Back to Posts
            </button>
            <button
              @click="router.push('/blogcreate')"
              class="px-6 py-3 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700 transition-colors"
            >
              Create New Post
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

