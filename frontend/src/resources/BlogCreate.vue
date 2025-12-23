<script setup lang="ts">
    import { ref, reactive, onUnmounted, watch, onMounted } from 'vue'
    import { useRouter, useRoute } from 'vue-router'
    import axios from 'axios'
    import { apiConfig } from '@/config/api'

    const router = useRouter()
    const route = useRoute()
    
    // Check if we're in edit mode
    const isEditMode = ref(false)
    const currentSlug = ref<string | null>(null)
    const loading = ref(false)

    const formData = reactive({
        title: '',
        category: '',
        slug:'',
    })

    const selectedFile = ref<File | null>(null);
    const fileInput = ref<HTMLInputElement | null>(null);
    const previewUrl = ref<string | null>(null);

    const  isSubmitting = ref(false);
    const message = ref('');
    const messageType = ref<'success' | 'error'>('success');
    
    // Field-specific error messages
    const errors = reactive({
      title: '',
      category: '',
      image: '',
      slug: ''
    })

    const isSlugEditing = ref(false);
    const slugBeforeEdit = ref('');

    // Simple debounce function
    function debounce<T extends (...args: any[]) => any>(func: T, wait: number): (...args: Parameters<T>) => void {
      let timeout: NodeJS.Timeout | null = null;
      return function executedFunction(...args: Parameters<T>) {
        const later = () => {
          timeout = null;
          func(...args);
        };
        if (timeout) clearTimeout(timeout);
        timeout = setTimeout(later, wait);
      };
    }

    const enableSlugEdit = () => {
      isSlugEditing.value = true;
      slugBeforeEdit.value = formData.slug;
    }
    const saveSlugEdit = () => {
      // Validate slug before saving
      if (!formData.slug || formData.slug.trim() === '') {
        errors.slug = 'Slug cannot be empty';
        return;
      }
      // Clear any previous errors
      errors.slug = '';
      isSlugEditing.value = false;
      // Keep the current edited value (don't revert)
    }
    const cancelSlugEdit = () => {
      isSlugEditing.value = false;
      formData.slug = slugBeforeEdit.value;
      errors.slug = ''; // Clear any errors when canceling
    }

    const generateSlug = (title: string): string => {
      return title
        .toLowerCase()
        .trim()
        .replace(/[^\w\s-]/g, '')
        .replace(/[\s_-]+/g, '-')
        .replace(/^-+|-+$/g, '');
    }

    // Debounced function to update slug from title
    const updateSlugFromTitle = debounce((title: string) => {
      if (!isSlugEditing.value && title) {
        formData.slug = generateSlug(title);
      }
    }, 500);

    watch(() => formData.title, (newTitle) => {
      if (!isSlugEditing.value) {
        updateSlugFromTitle(newTitle);
      }
    })

    const handleFileChange = (event:Event)=>{
      const target = event.target as HTMLInputElement
      if(target.files && target.files.length > 0){
        const file = target.files[0];
        selectedFile.value = file;
        
        // Clear image error when file is selected
        errors.image = '';
        
        // Create preview URL from the selected file
        // URL.createObjectURL() creates a temporary URL that points to the file in memory
        if (previewUrl.value) {
          URL.revokeObjectURL(previewUrl.value); // Clean up previous preview
        }
        previewUrl.value = URL.createObjectURL(file);
      }
    }
    
    // Clear errors when user starts typing
    const clearError = (field: 'title' | 'category' | 'slug') => {
      errors[field] = '';
    }

    // Load post data if in edit mode
    onMounted(async () => {
      const slug = route.params.slug as string | undefined
      if (slug) {
        isEditMode.value = true
        currentSlug.value = slug
        loading.value = true
        
        try {
          const response = await axios.get(
            `${apiConfig.baseURL}${apiConfig.endpoints.posts.getBySlug(slug)}`
          )
          const post = response.data
          
          // Pre-fill form with post data
          formData.title = post.title
          formData.category = post.category
          formData.slug = post.slug
          
          // Set image preview if exists
          if (post.image_url) {
            // Convert base64 to blob for preview
            const response = await fetch(post.image_url)
            const blob = await response.blob()
            previewUrl.value = URL.createObjectURL(blob)
          }
        } catch (err: any) {
          console.error('Error loading post:', err)
          message.value = 'Failed to load post. Redirecting...'
          messageType.value = 'error'
          setTimeout(() => {
            router.push('/bloglist')
          }, 2000)
        } finally {
          loading.value = false
        }
      }
    })

    // Clean up object URL when component unmounts to prevent memory leaks
    onUnmounted(() => {
      if (previewUrl.value) {
        URL.revokeObjectURL(previewUrl.value);
      }
    })

    const handleSubmit = async () => {
        // Clear previous errors
        errors.title = '';
        errors.category = '';
        errors.image = '';
        errors.slug = '';
        message.value = '';
        isSubmitting.value = true;
        
        try{
            const formDataToSend = new  FormData();
            formDataToSend.append('title', formData.title);
            formDataToSend.append('slug', formData.slug);
            formDataToSend.append('category', formData.category);
            
            // Image is required for create, optional for edit
            if (isEditMode.value) {
              // In edit mode, only append image if a new one is selected
              if(selectedFile.value){
                formDataToSend.append('image', selectedFile.value);
              }
            } else {
              // In create mode, image is required
              if(selectedFile.value){
                formDataToSend.append('image', selectedFile.value);
              } else {
                errors.image = 'Image is required';
                isSubmitting.value = false;
                return;
              }
            }

            if (isEditMode.value && currentSlug.value) {
              // Update existing post
              const response = await axios.put(
                `${apiConfig.baseURL}${apiConfig.endpoints.posts.updateBySlug(currentSlug.value)}`,
                formDataToSend,
                {
                  headers:{
                    'content-Type': 'multipart/form-data',
                  }
                }
              )
              message.value = `Post '${response.data.title}' updated successfully!`
              messageType.value = 'success';
              
              // Redirect to post view after 1 second
              setTimeout(() => {
                if (response.data.slug) {
                  router.push(`/posts/${response.data.slug}`);
                }
              }, 1000);
            } else {
              // Create new post
              const response = await axios.post(
                `${apiConfig.baseURL}${apiConfig.endpoints.posts.create}`,
                formDataToSend,
                {
                  headers:{
                    'content-Type': 'multipart/form-data',
                  }
                }
              )
              message.value = `Post '${response.data.title}' created successfully!`
              messageType.value = 'success';
              
              // Redirect to edit page after 1 second
              setTimeout(() => {
                if (response.data.slug) {
                  router.push(`/posts/${response.data.slug}/edit`);
                } else {
                  // Fallback: reset form if slug is missing
                  handleReset();
                }
              }, 1000);
            }
            
        } catch(error:any){
          console.error(`Error ${isEditMode.value ? 'updating' : 'creating'} post:`, error);
          
          // Handle field-specific validation errors from backend
          if (error.response?.status === 400 && error.response?.data?.errors) {
            const backendErrors = error.response.data.errors;
            if (backendErrors.title) errors.title = backendErrors.title;
            if (backendErrors.category) errors.category = backendErrors.category;
            if (backendErrors.image) errors.image = backendErrors.image;
            if (backendErrors.slug) errors.slug = backendErrors.slug;
          } else {
            // Generic error message
            message.value = error.response?.data?.error || `Failed to ${isEditMode.value ? 'update' : 'create'} post. Please try again.`;
            messageType.value = 'error';
          }
        } finally {
          isSubmitting.value = false;
        }
    }
    const handleReset = ()=>{
      formData.title = '';
      formData.category = '';
      formData.slug = '';
      
      // Clear all errors
      errors.title = '';
      errors.category = '';
      errors.image = '';
      errors.slug = '';
      
      // Reset slug editing state
      isSlugEditing.value = false;
      slugBeforeEdit.value = '';
      
      // Clean up preview URL
      if (previewUrl.value) {
        URL.revokeObjectURL(previewUrl.value);
        previewUrl.value = null;
      }
      
      selectedFile.value = null;
      message.value = '';
      if(fileInput.value){
        fileInput.value.value = '';
      }
    }
</script>

<template>
  <div class="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-12 px-4 sm:px-6 lg:px-8">
    <div class="max-w-2xl mx-auto">
      <!-- Loading State -->
      <div v-if="loading" class="text-center py-20">
        <div class="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
        <p class="mt-4 text-gray-600">Loading post...</p>
      </div>

      <!-- Form Content -->
      <template v-else>
      <!-- Header Section -->
      <div class="text-center mb-8">
        <h1 class="text-4xl font-bold text-gray-900 mb-2">
          {{ isEditMode ? 'Edit Post' : 'Create New Post' }}
        </h1>
        <p class="text-gray-600">
          {{ isEditMode ? 'Update the details below to edit your blog post' : 'Fill in the details below to create a new blog post' }}
        </p>
      </div>

      <!-- Form Card -->
      <div class="bg-white rounded-lg shadow-xl p-8">
        <form class="space-y-6" @submit.prevent=" handleSubmit">
          <!-- Title Input -->
          <div>
            <label 
              for="title" 
              class="block text-sm font-medium text-gray-700 mb-2"
            >
              Post Title
            </label>
            <input
              id="title"
              type="text"
              v-model="formData.title"
              @input="clearError('title')"
              placeholder="Enter post title..."
              :class="[
                'w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all outline-none',
                errors.title ? 'border-red-500 focus:ring-red-500' : 'border-gray-300'
              ]"
            />
            <p v-if="errors.title" class="mt-1 text-sm text-red-600">
              {{ errors.title }}
            </p>
          </div>

          <!-- Slug Input -->
          <div>
            <label 
              for="slug" 
              class="block text-sm font-medium text-gray-700 mb-2"
            >
              Post Slug
            </label>
            <div class="flex items-center gap-2">
              <input
                id="slug"
                type="text"
                v-model="formData.slug"
                @input="clearError('slug')"
                :disabled="!isSlugEditing"
                placeholder="Slug will be auto-generated from title..."
                :class="[
                  'flex-1 px-4 py-3 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all outline-none',
                  errors.slug ? 'border-red-500 focus:ring-red-500' : 'border-gray-300',
                  !isSlugEditing ? 'bg-gray-100 cursor-not-allowed' : 'bg-white'
                ]"
              />
              <!-- Edit/Save/Cancel Buttons -->
              <div class="flex items-center gap-1">
                <!-- Edit Icon (shown when not editing) -->
                <button
                  v-if="!isSlugEditing"
                  type="button"
                  @click="enableSlugEdit"
                  class="p-2 text-gray-600 hover:text-indigo-600 transition-colors"
                  title="Edit slug"
                >
                  <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                  </svg>
                </button>
                <!-- Save and Cancel Icons (shown when editing) -->
                <template v-else>
                  <button
                    type="button"
                    @click="saveSlugEdit"
                    class="p-2 text-green-600 hover:text-green-700 transition-colors"
                    title="Save slug"
                  >
                    <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
                    </svg>
                  </button>
                  <button
                    type="button"
                    @click="cancelSlugEdit"
                    class="p-2 text-red-600 hover:text-red-700 transition-colors"
                    title="Cancel editing"
                  >
                    <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </template>
              </div>
            </div>
            <p v-if="errors.slug" class="mt-1 text-sm text-red-600">
              {{ errors.slug }}
            </p>
            <p v-if="!errors.slug" class="mt-1 text-xs text-gray-500">
              URL-friendly version of your title (auto-generated)
            </p>
          </div>

          <!-- Category Input -->
          <div>
            <label 
              for="category" 
              class="block text-sm font-medium text-gray-700 mb-2"
            >
              Category
            </label>
            <input
              id="category"
              type="text"
              v-model="formData.category"
              @input="clearError('category')"
              placeholder="Enter category (e.g., Technology, Travel, Food)..."
              :class="[
                'w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all outline-none',
                errors.category ? 'border-red-500 focus:ring-red-500' : 'border-gray-300'
              ]"
            />
            <p v-if="errors.category" class="mt-1 text-sm text-red-600">
              {{ errors.category }}
            </p>
          </div>

          <!-- Image Upload -->
          <div>
            <label 
              for="image" 
              class="block text-sm font-medium text-gray-700 mb-2"
            >
              Post Image
            </label>
            <div 
              :class="[
                'mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-dashed rounded-lg transition-colors',
                errors.image ? 'border-red-500 hover:border-red-600' : 'border-gray-300 hover:border-indigo-400'
              ]"
            >
              <div class="space-y-1 text-center w-full">
                <!-- Image Preview -->
                <div v-if="previewUrl" class="mb-4">
                  <img
                    :src="previewUrl"
                    :alt="isEditMode && !selectedFile ? 'Current post image' : 'Selected image preview'"
                    class="mx-auto h-20 w-20 object-contain rounded-full shadow-md border border-gray-200"
                  />
                  <p v-if="isEditMode && !selectedFile" class="text-xs text-gray-500 mt-2">Current image</p>
                  <p v-else-if="selectedFile" class="text-xs text-indigo-600 mt-2">New image selected</p>
                </div>
                <!-- Upload Icon (shown when no image selected) -->
                <svg
                  v-else
                  class="mx-auto h-12 w-12 text-gray-400"
                  stroke="currentColor"
                  fill="none"
                  viewBox="0 0 48 48"
                  aria-hidden="true"
                >
                  <path
                    d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-4h-12m-2-5a9 9 0 11-18 0 9 9 0 0118 0z"
                    stroke-width="2"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  />
                </svg>
                <div class=" text-sm text-gray-600 text-center">
                  <label
                    for="image"
                    class="relative cursor-pointer bg-white rounded-md font-medium text-indigo-600 hover:text-indigo-500 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-indigo-500"
                  >
                    <span>Upload an image</span>
                    <input
                      id="image"
                      type="file"
                      accept="image/*"
                      class="sr-only"
                      @change=" handleFileChange"
                    />
                  </label>
                  <p class="pl-1">or drag and drop</p>
                </div>
                <p class="text-xs text-gray-500">PNG, JPG, GIF up to 10MB</p>
                <p v-if="selectedFile" class="text-sm text-indigo-600 font-medium mt-2">
                  Selected: {{ selectedFile.name }}
                </p>
              </div>
            </div>
            <p v-if="errors.image" class="mt-1 text-sm text-red-600">
              {{ errors.image }}
            </p>
          </div>

          <!-- Submit Button -->
          <div class="flex justify-end space-x-4">
            <button
              type="button"
              @click='handleReset'
              class="px-6 py-3 border border-gray-300 rounded-lg text-gray-700 font-medium hover:bg-gray-50 transition-colors"
            >
              Reset
            </button>
            <button
              type="submit"
              :disabled="isSubmitting"
              class="px-6 py-3 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 transition-colors"
            >
              <span v-if="!isSubmitting">{{ isEditMode ? 'Update Post' : 'Create Post' }}</span>
              <span v-else class="flex items-center">
                <svg class="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                  <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Submitting...
              </span>
            </button>
          </div>
        </form>

        <!-- Success/Error Messages -->
        <div v-if="message" :class="messageType === 'success' ? 'mt-6 p-4 bg-green-50 border border-green-200 rounded-lg text-green-800' : 'mt-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-800'">
          {{ message }}
        </div>
      </div>
      </template>
    </div>
  </div>
</template>