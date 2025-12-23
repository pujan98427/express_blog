<script setup lang="ts">
    import { ref, onMounted } from 'vue';
    import axios from 'axios'
    import { apiConfig } from '@/config/api';
    import DeleteModal from '@/resources/Component/DeleteModal.vue';
    import Pagination from '@/resources/Component/Pagination.vue';
    import MultiDelete from '@/resources/Component/MultiDelete.vue';
    interface Post {
      id: number;
      title: string;
      slug: string;
      category: string;
      image_mime_type: string;
      created_at: string;
    }
    interface PaginatedResponse {
      data: Post[];
      pagination: {
        currentPage: number;
        totalPages:number;
        totalPosts:number;
        limit:number;
        hasNextPage: boolean;
        hasPreviousPage: boolean;
      }
    }
    const showDeleteModal = ref(false);
    const deletePostId = ref<number[]>([]);
    const isAllSelected = ref(false);
    const posts = ref<Post[]>([]);
    const currentPage = ref(1);
    const postsPerPage = ref(parseInt(String(import.meta.env.VITE_POSTS_PER_PAGE || '10'), 10));
    const isLoading = ref(false);
    const categories = ref<string[]>([]);
    const selectedCategory = ref<string>('all');
    const showPosts = ref(false);
    
    // Page cache: Store fetched pages to avoid refetching
    interface CachedPage {
        data: Post[];
        pagination: {
            currentPage: number;
            totalPages: number;
            totalPosts: number;
            limit: number;
            hasNextPage: boolean;
            hasPreviousPage: boolean;
        };
    }
    const pageCache = ref<Map<string, CachedPage>>(new Map());
    
    // Debug: Log the posts per page value
    console.log('Posts per page from env:', import.meta.env.VITE_POSTS_PER_PAGE);
    console.log('Parsed postsPerPage value:', postsPerPage.value);
    const totalPages = ref(1);
    const totalPosts = ref(0);
    const hasNextPage = ref(false);
    const hasPreviousPage = ref(false);
    
    // Clear cache helper function
    const clearCache = () => {
        pageCache.value.clear();
        console.log('Cache cleared');
    };
    
    const getPosts = async (page?: number, forceRefresh: boolean = false) => {
        try{
            // Use provided page or current page
            const pageToFetch = page !== undefined ? page : currentPage.value;
            // Include category in cache key to avoid mixing filtered and unfiltered results
            const cacheKey = `${pageToFetch}-${selectedCategory.value}`;
            
            // Check cache first (unless force refresh is requested)
            if (!forceRefresh && pageCache.value.has(cacheKey)) {
                const cached = pageCache.value.get(cacheKey)!;
                console.log(`Loading page ${cacheKey} from cache`);
                
                // Hide posts first for animation
                showPosts.value = false;
                
                // Small delay for smooth transition
                await new Promise(resolve => setTimeout(resolve, 50));
                
                posts.value = cached.data;
                totalPages.value = cached.pagination.totalPages;
                totalPosts.value = cached.pagination.totalPosts;
                currentPage.value = cached.pagination.currentPage;
                hasNextPage.value = cached.pagination.hasNextPage;
                hasPreviousPage.value = cached.pagination.hasPreviousPage;
                
                // Show posts with animation
                setTimeout(() => {
                    showPosts.value = true;
                }, 100);
                
                return; // Return early, no need to fetch
            }
            
            // Set loading state only if not in cache
            isLoading.value = true;
            
            // Build URL with optional category filter
            let url = `${apiConfig.baseURL}${apiConfig.endpoints.posts.list}?page=${pageToFetch}&limit=${postsPerPage.value}`;
            if (selectedCategory.value && selectedCategory.value !== 'all') {
                url += `&category=${encodeURIComponent(selectedCategory.value)}`;
            }
            console.log(`Fetching page ${pageToFetch} from server:`, url);
            
            const response = await axios.get(url);
            const responseData = {
                data: response.data.data,
                pagination: response.data.pagination
            };
            
            // Hide posts first to trigger animation
            showPosts.value = false;
            
            // Small delay to ensure smooth transition
            await new Promise(resolve => setTimeout(resolve, 50));
            
            // Update state
            posts.value = responseData.data;
            totalPages.value = responseData.pagination.totalPages;
            totalPosts.value = responseData.pagination.totalPosts;
            currentPage.value = responseData.pagination.currentPage;
            hasNextPage.value = responseData.pagination.hasNextPage;
            hasPreviousPage.value = responseData.pagination.hasPreviousPage;
            
            // Store in cache
            pageCache.value.set(cacheKey, responseData);
            console.log(`Cached page ${cacheKey}, total cached pages:`, pageCache.value.size);
            
            // Show posts after a brief moment to trigger staggered animation
            setTimeout(() => {
                showPosts.value = true;
            }, 100);
            
            // Debug: Log pagination values
            console.log('Pagination debug:', {
              totalPosts: totalPosts.value,
              limit: postsPerPage.value,
              shouldShow: totalPosts.value > postsPerPage.value,
              totalPages: totalPages.value
            });
        } catch (error: any) {
            console.error('Error fetching posts:', error);
        } finally {
            isLoading.value = false;
        }
    }
    
    const getCategories = async () => {
        try {
            const response = await axios.get(`${apiConfig.baseURL}${apiConfig.endpoints.posts.categories}`);
            categories.value = response.data.categories || [];
        } catch (error: any) {
            console.error('Error fetching categories:', error);
        }
    }
    
    const handleCategoryChange = (event: Event) => {
        const target = event.target as HTMLSelectElement;
        selectedCategory.value = target.value;
        currentPage.value = 1; // Reset to first page when category changes
        clearCache(); // Clear cache when category changes
        getPosts(1, true); // Force refresh with new category
    }
    
    // Pagination event handlers
    const handleNextPage = () => {
      if (currentPage.value < totalPages.value) {
        currentPage.value++;
        getPosts(currentPage.value);
      }
    };
    
    const handlePreviousPage = () => {
      if (currentPage.value > 1) {
        currentPage.value--;
        getPosts(currentPage.value);
      }
    };
    
    const handleLimitChange = (newLimit: number) => {
      postsPerPage.value = newLimit;
      currentPage.value = 1; // Reset to first page
      clearCache(); // Clear cache when limit changes
      getPosts(1, true); // Force refresh
    };
    
    const handlePageChange = (page: number) => {
      currentPage.value = page;
      getPosts(page);
    };
    const toggleDeleteModal = (id: number) => {
      showDeleteModal.value = true;
      deletePostId.value = [id];
    }
    const toggleDeleteAllModal = () => {
      showDeleteModal.value = true;
      deletePostId.value = posts.value.map(post => post.id);
    }
    const confirmDelete = async () => {
      showDeleteModal.value = false;
      deletePost(deletePostId.value);
    
    }

    const deletePost = async (ids: number[]) => {
      try {
        // Delete all posts in parallel using Promise.all
        const deletePromises = ids.map(id => 
          axios.delete(`${apiConfig.baseURL}${apiConfig.endpoints.posts.delete(id)}`)
        );
        
        await Promise.all(deletePromises);
        
        // Clear cache after deletion (data has changed)
        clearCache();
        
        // Refresh the posts list after all deletions are complete
        const postsAfterDelete = totalPosts.value - ids.length;
        const maxPageAfterDelete = Math.ceil(postsAfterDelete / postsPerPage.value);
        if (currentPage.value > maxPageAfterDelete && maxPageAfterDelete > 0) {
          currentPage.value = maxPageAfterDelete;
          getPosts(maxPageAfterDelete, true);
        } else {
          getPosts(currentPage.value, true);
        }
        
        // Clear the selected IDs and reset checkbox state
        deletePostId.value = [];
        isAllSelected.value = false;
      } catch (error: any) {
        console.error('Error deleting post(s):', error);
        console.error('Error details:', {
          message: error.message,
          response: error.response?.data,
          status: error.response?.status,
          url: error.config?.url
        });
        
        // Show error message to user
        alert(error.response?.data?.error || 'Failed to delete post(s). Please try again.');
      }
    }

    const cancelDeleteSelected = () => {
      deletePostId.value = [];
    }      
    const checkAllPosts = () => {
      isAllSelected.value = !isAllSelected.value;
      if (isAllSelected.value) {
        deletePostId.value = posts.value.map(post => post.id);
      } else {
        deletePostId.value = [];
      }
    }
    const checkPost = (id: number) => {
      const index = deletePostId.value.indexOf(id);
      if (index > -1) {
        // If ID exists, remove it (uncheck)
        deletePostId.value.splice(index, 1);
      } else {
        // If ID doesn't exist, add it (check)
        deletePostId.value.push(id);
      }
    }

    onMounted(() => {
        getCategories();
        getPosts(1);
        // Show posts initially after a brief delay
        setTimeout(() => {
            showPosts.value = true;
        }, 300);
    });
</script>

<template>
  <div class="min-h-screen bg-gray-50">
    <main class="">
      <section class="max-w-[1139px] p-8 pr-16 laptop-md:pr-20 bg-white mx-auto">
        <div class="max-w-[1139px] p-8 pr-16 laptop-md:pr-20 bg-white mx-auto">
          <div>
            <!-- Header Section -->
            <div class="flex items-center justify-between">
              <h2 class="text-3xl">All Posts</h2>
              <div class="flex justify-center items-center gap-3">
                <input
                  type="text"
                  placeholder="Search posts..."
                  class="max-w-[320px] px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none"
                />
                <router-link
                  to="/posts/new"
                  class="py-[11px] gap-2 inline-flex px-6 text-sm bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
                >
                  <span class="inline-flex">+</span>
                  Add New Post
                </router-link>
              </div>
            </div>
            
            <div class="border-b border-gray-300 my-6"></div>
            
            <!-- Filters Section -->
            <div class="flex items-center justify-between gap-2 flex-wrap">
              <div class="flex items-center rounded border border-gray-300 overflow-hidden">
                <label class="flex-1 cursor-pointer border-r border-gray-300 last:border-r-0">
                  <input
                    type="radio"
                    name="status-filter"
                    checked
                    class="sr-only peer"
                  />
                  <span class="flex items-center text-center min-h-11 py-2.5 px-4 text-sm font-semibold whitespace-nowrap text-gray-700 bg-white peer-checked:bg-gray-100 peer-checked:text-gray-900 peer-hover:bg-gray-100 peer-hover:text-gray-900 transition-colors">
                    All
                  </span>
                </label>
                <label class="flex-1 cursor-pointer border-r border-gray-300 last:border-r-0">
                  <input
                    type="radio"
                    name="status-filter"
                    class="sr-only peer"
                  />
                  <span class="flex items-center text-center min-h-11 py-2.5 px-4 text-sm font-semibold whitespace-nowrap text-gray-700 bg-white peer-checked:bg-gray-100 peer-checked:text-gray-900 peer-hover:bg-gray-100 peer-hover:text-gray-900 transition-colors">
                    Published
                  </span>
                </label>
                <label class="flex-1 cursor-pointer border-r border-gray-300 last:border-r-0">
                  <input
                    type="radio"
                    name="status-filter"
                    class="sr-only peer"
                  />
                  <span class="flex items-center text-center min-h-11 py-2.5 px-4 text-sm font-semibold whitespace-nowrap text-gray-700 bg-white peer-checked:bg-gray-100 peer-checked:text-gray-900 peer-hover:bg-gray-100 peer-hover:text-gray-900 transition-colors">
                    Draft
                  </span>
                </label>
              </div>
              
              <div class="flex items-center justify-between gap-2 flex-wrap">
                <fieldset class="grow min-w-[192px]">
                  <label class="sr-only">Category</label>
                  <select 
                    v-model="selectedCategory"
                    @change="handleCategoryChange"
                    class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none font-medium"
                  >
                    <option value="all">All Categories</option>
                    <option v-for="category in categories" :key="category" :value="category">
                      {{ category }}
                    </option>
                  </select>
                </fieldset>
              </div>
            </div>

            <!-- Table Section -->
            <div class="text-left bg-white mt-4 border border-gray-200 rounded-lg  relative">
              <table class="w-full rounded-lg">
                <thead class="w-full">
                  <tr class="rounded-t-2xl bg-gray-50">
                    <th class="px-6 py-3 flex items-center gap-3 border-b border-gray-200 text-gray-700 text-left font-medium text-sm">
                      <span class="inline-flex items-center">
                        <input
                          class="hidden  simple-checkbox {
"
                          type="checkbox"
                          id="checkAll"
                          @change="checkAllPosts"
                        />
                        <label
                          for="checkAll"
                          class="rounded border bg-white border-gray-300 w-5 h-5 cursor-pointer"
                        ></label>
                      </span>
                      <span class="inline-flex items-center">Title</span>
                    </th>
                    <th class="px-6 py-3 border-b text-center border-gray-200 text-gray-700 font-medium text-sm">
                      Category
                    </th>
                    <th class="px-6 py-3 border-b text-center border-gray-200 text-gray-700 font-medium text-sm">
slug                    </th>
                    <th class="px-6 py-3 border-b text-left border-gray-200 text-gray-700 font-medium text-sm">
                      Date Added
                    </th>
                    <th class="px-6 py-3 border-b border-gray-200 text-gray-700 text-center font-medium text-sm">
                      Actions
                    </th>
                  </tr>
                </thead>
                <!-- Skeleton Loaders -->
                <tbody v-if="isLoading" class="w-full">
                  <tr 
                    v-for="n in postsPerPage" 
                    :key="`skeleton-${n}`"
                    class="rounded-2xl border-b border-gray-200 relative last:border-b-0 even:bg-gray-50"
                  >
                    <td class="px-6 py-4 w-[300px] max-[1366px]:whitespace-nowrap tablet-md:w-[600px] font-medium text-sm text-left align-middle">
                      <div class="flex items-center pl-8">
                        <div class="skeleton-box rounded-lg w-10 h-10 mr-3"></div>
                        <div class="flex-1">
                          <div class="skeleton-box h-4 w-3/4 mb-2"></div>
                          <div class="skeleton-box h-3 w-1/2"></div>
                        </div>
                      </div>
                    </td>
                    <td class="px-6 py-4 text-center whitespace-nowrap">
                      <div class="skeleton-box h-4 w-20 mx-auto"></div>
                    </td>
                    <td class="px-6 py-4 text-center whitespace-nowrap">
                      <div class="skeleton-box h-6 w-24 mx-auto rounded-2xl"></div>
                    </td>
                    <td class="px-6 py-4 text-sm whitespace-nowrap">
                      <div class="skeleton-box h-4 w-24"></div>
                    </td>
                    <td class="px-6 py-4 whitespace-nowrap text-center w-[200px]">
                      <div class="flex justify-center gap-4">
                        <div class="skeleton-box h-5 w-5 rounded"></div>
                        <div class="skeleton-box h-5 w-5 rounded"></div>
                      </div>
                    </td>
                  </tr>
                </tbody>
                <!-- Actual Posts -->
                <TransitionGroup name="list" tag="tbody" class="w-full" v-else>
                  <tr 
                    v-for='(post, index) in posts' 
                    :key="post.id" 
                    :style="showPosts ? { 
                      animationDelay: `${index * 0.05}s`,
                      animation: 'smoothReveal 0.7s cubic-bezier(0.25, 0.46, 0.45, 0.94) forwards'
                    } : { opacity: 0, transform: 'translateY(5px)' }"
                    :class="[
                      'post-row rounded-2xl border-b border-gray-200 relative last:border-b-0 even:bg-gray-50',
                      { 'post-visible': showPosts }
                    ]"
                  >
                      <td class="px-6 py-4 w-[300px] max-[1366px]:whitespace-nowrap tablet-md:w-[600px] font-medium text-sm text-gray-900 text-left align-middle">
                        <span class="mr-3 inline-block absolute top-2/4 -translate-y-2/4">
                          <span class="inline-flex items-center">
                            <input
                              class="hidden simple-checkbox"
                              type="checkbox"
                              :id="`post-${post.id}`"
                              @change="checkPost(post.id)"
                              :checked="deletePostId.includes(post.id)"
                            />
                            <label
                              :for="`post-${post.id}`"
                              class="rounded border bg-white border-gray-300 w-5 h-5 cursor-pointer"
                            ></label>
                          </span>
                        </span>
                        <div class="flex items-center pl-8">
                          <span class="align-middle rounded-lg overflow-hidden relative basis-10 inline-block mr-3">
                            <img
                              :src="`${apiConfig.baseURL}${apiConfig.endpoints.posts.getImage(post.id)}`"
                              alt="Post image"
                              class="w-10 h-10 object-cover rounded-lg"
                              @error="(e: any) => { e.target.style.display = 'none' }"
                            />
                          </span>
                          <span class="align-middle inline-block overflow-hidden flex-1">
                            <router-link :to="{ name: 'post-view', params: { slug: post.slug } }" class="line-clamp-2 hover:text-indigo-600">
                              {{post.title}}     
                           </router-link>
                          </span>
                        </div>
                      </td>
                      <td class="px-6 py-4 text-center whitespace-nowrap text-gray-700 text-sm">
                        {{post.category}}
                      </td>
                      <td class="px-6 py-4 text-center whitespace-nowrap">
                        <span class="inline-block text-xs font-medium px-3 py-0.5 whitespace-nowrap rounded-2xl capitalize text-green-600 bg-green-100">
                          {{post.slug}}
                        </span>
                      </td>
                      <td class="px-6 py-4 text-sm whitespace-nowrap text-gray-700">
                        <span class="line-clamp-2">
                          {{ new Date(post.created_at).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) }}
                        </span>
                      </td>
                      <td class="px-6 py-4 whitespace-nowrap text-center w-[200px]">
                        <span class="space-x-4">
                         
                          <router-link  :to="{
                               name: 'post-edit',
                                  params: {
                                      slug: post.slug,
                                  },
                              }" class="inline-block relative group text-gray-500 hover:text-indigo-600 cursor-pointer">
                            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path>
                            </svg>
                            <span class="invisible z-10 absolute opacity-0 origin-[50%_0] group-hover:visible group-hover:opacity-100 scale-[0.75] translate-y-[19px] left-1/2 -translate-x-1/2 w-max max-w-[300px] shadow-lg py-2 px-3 text-white bg-gray-900 text-sm font-normal top-[calc(100%_+_20px)] rounded-lg block transition-all">
                              Edit
                            </span>
                          </router-link>
                          <span class="inline-block relative group text-gray-500 hover:text-red-600 cursor-pointer" @click="toggleDeleteModal(post.id)">
                            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
                            </svg>
                            <span class="invisible z-10 absolute opacity-0 origin-[50%_0] group-hover:visible group-hover:opacity-100 scale-[0.75] translate-y-[19px] left-1/2 -translate-x-1/2 w-max max-w-[300px] shadow-lg py-2 px-3 text-white bg-gray-900 text-sm font-normal top-[calc(100%_+_20px)] rounded-lg block transition-all">
                              Delete
                            </span>
                          </span>
                        </span>
                      </td>
                    </tr>
                </TransitionGroup>
              </table>
            </div>
            
            <!-- Pagination Section -->
            <Pagination 
              :currentPage="currentPage" 
              :totalPages="totalPages" 
              :totalPosts="totalPosts" 
              :limit="postsPerPage" 
              :hasNextPage="hasNextPage" 
              :hasPreviousPage="hasPreviousPage"
              @nextPage="handleNextPage"
              @previousPage="handlePreviousPage"
              @pageChange="handlePageChange"
              @limitChange="handleLimitChange"
            />
          </div>
        </div>
      </section>
      <DeleteModal  v-if="showDeleteModal" @cancelDelete=" showDeleteModal = false"                                 @confirmDelete="confirmDelete"
      />

      <MultiDelete
            v-if="deletePostId.length > 0"
            :imageIds="deletePostId"
            @deleteClicked="toggleDeleteAllModal"
            @deleteCancelled="cancelDeleteSelected"
        ></MultiDelete>
    </main>
  </div>
</template>

<style scoped>
/* Facebook-style skeleton loader */
.skeleton-box {
  background: linear-gradient(
    90deg,
    #f0f0f0 25%,
    #e0e0e0 50%,
    #f0f0f0 75%
  );
  background-size: 200% 100%;
  animation: shimmer 1.5s infinite;
  border-radius: 4px;
}

@keyframes shimmer {
  0% {
    background-position: -200% 0;
  }
  100% {
    background-position: 200% 0;
  }
}

/* Smooth subtle scroll-like animation for posts */
@keyframes smoothReveal {
  0% {
    opacity: 0;
    transform: translateY(5px);
  }
  100% {
    opacity: 1;
    transform: translateY(0);
  }
}

/* List transition for table rows */
.list-enter-active {
  transition: all 0.4s ease;
}

.list-leave-active {
  transition: all 0.3s ease;
}

.list-enter-from {
  opacity: 0;
  transform: translateY(-10px);
}

.list-leave-to {
  opacity: 0;
  transform: translateY(-5px);
}

.list-move {
  transition: transform 0.4s ease;
}

/* Smooth transition for table content */
.post-row {
  transition: background-color 0.2s ease;
  will-change: transform, opacity;
}

/* Ensure posts are visible after animation completes */
.post-visible {
  opacity: 1 !important;
  transform: translateY(0) !important;
}

/* Subtle animation for table container */
.text-left {
  transition: opacity 0.3s ease;
}
</style>
