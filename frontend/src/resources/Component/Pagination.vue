<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{
    currentPage: number;
    totalPages: number;
    totalPosts: number;
    limit: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
}>();

// Define emits for parent component to handle
const emit = defineEmits<{
    (e: 'pageChange', page: number): void;
    (e: 'limitChange', limit: number): void;
    (e: 'nextPage'): void;
    (e: 'previousPage'): void;
}>();

// Calculate display range (e.g., "1 - 10 of 25")
const displayRange = computed(() => {
  const start = (props.currentPage - 1) * props.limit + 1;
  const end = Math.min(props.currentPage * props.limit, props.totalPosts);
  return { start, end };
});

// Check if pagination should be shown
const shouldShowPagination = computed(() => {
  return props.totalPosts > props.limit;
});

// Handle next page click
const handleNextPage = () => {
  if (!props.hasNextPage) return;
  emit('nextPage');
};

// Handle previous page click
const handlePreviousPage = () => {
  if (!props.hasPreviousPage) return;
  emit('previousPage');
};

// Handle rows per page change
const handleRowsPerPageChange = (event: Event) => {
  const target = event.target as HTMLSelectElement;
  const newLimit = parseInt(target.value);
  emit('limitChange', newLimit);
};

// Generate dynamic page numbers with ellipsis
const pageNumbers = computed(() => {
  const pages: (number | 'ellipsis')[] = [];
  const current = props.currentPage;
  const total = props.totalPages;
  
  // If total pages is 1 or less, return empty (pagination hidden)
  if (total <= 1) return [];
  
  // For small number of pages (7 or less), show all pages
  if (total <= 7) {
    for (let i = 1; i <= total; i++) {
      pages.push(i);
    }
    return pages;
  }
  
  // Always show first page
  pages.push(1);
  
  // Calculate page range around current page (show 1 page on each side)
  const startPage = Math.max(2, current - 1);
  const endPage = Math.min(total - 1, current + 1);
  
  // Add ellipsis after first page if there's a gap
  if (startPage > 2) {
    pages.push('ellipsis');
  }
  
  // Add pages in range (excluding first and last as they're handled separately)
  for (let i = startPage; i <= endPage; i++) {
    // Only add if not already included (avoid duplicates with first/last)
    if (i !== 1 && i !== total) {
      pages.push(i);
    }
  }
  
  // Add ellipsis before last page if there's a gap
  if (endPage < total - 1) {
    pages.push('ellipsis');
  }
  
  // Always show last page
  pages.push(total);
  
  return pages;
});

// Handle page number click
const handlePageClick = (page: number) => {
  if (page >= 1 && page <= props.totalPages && page !== props.currentPage) {
    emit('pageChange', page);
  }
};
</script>

<template>
  <div v-if="shouldShowPagination" class="">
    <!-- <fieldset class="flex items-center gap-2 pt-5 flex-shrink-0">
      <label class="text-sm block text-gray-900 font-medium">Rows per page</label>
      <select 
        :value="limit"
        @change="handleRowsPerPageChange"
        class="min-w-[88px] px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none"
      >
        <option :value="10">10</option>
        <option :value="20">20</option>
        <option :value="50">50</option>
        <option :value="100">100</option>
      </select>
      <span class="text-gray-900 text-sm font-medium ml-2">
        <span class="font-bold">{{ displayRange.start }} - {{ displayRange.end }}</span>
        of {{ totalPosts }}
      </span>
    </fieldset>
     -->
    <!-- Pagination buttons -->
    <div class="flex items-center gap-2 pt-5 w-full justify-between">
    
  <button
                @click="handlePreviousPage" 
                :disabled="!hasPreviousPage"
                :class="[
                    'flex items-center gap-2 justify-center font-semibold shadow-1 px-4 py-2.5 h-full',
                    hasPreviousPage 
                        ? 'bg-white cursor-pointer text-base-100 hover:bg-primary-100 hover:text-white' 
                        : 'bg-gray-100 cursor-not-allowed text-gray-400 opacity-50'
                ]"
            >
                <span class="inline-block">
                    <svg
                        width="12"
                        height="12"
                        viewBox="0 0 12 12"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                    >
                        <path
                            d="M10.6668 6.00001H1.3335M1.3335 6.00001L6.00016 10.6667M1.3335 6.00001L6.00016 1.33334"
                            stroke="currentcolor"
                            stroke-width="1.66667"
                            stroke-linecap="round"
                            stroke-linejoin="round"
                        />
                    </svg>
                </span>
                <span class=""> Previous </span>
            </button>

            <div class="flex justify-center items-center divide-x-[1px] divide-base-30">
                <template v-for="(page, index) in pageNumbers" :key="index">
                    <!-- Ellipsis -->
                    <span
                        v-if="page === 'ellipsis'"
                        class="text-base-70 font-medium w-10 h-10 flex justify-center items-center"
                    >
                        ...
                    </span>
                    <!-- Page number -->
                    <a
                        v-else
                        @click="handlePageClick(page)"
                        :class="[
                            'cursor-pointer font-medium w-10 h-10 flex justify-center items-center hover:bg-base-20 hover:text-base-100 hover:shadow-1',
                            page === currentPage 
                                ? 'bg-base-20 text-base-100 shadow-1' 
                                : 'text-base-70'
                        ]"
                    >
                        {{ page }}
                    </a>
                </template>
            </div>
                
    
      <button
                @click="handleNextPage" 
                :disabled="!hasNextPage"
                :class="[
                    'flex items-center gap-2 justify-center font-semibold shadow-1 px-4 py-2.5 h-full',
                    hasNextPage 
                        ? 'bg-white cursor-pointer text-base-100 hover:bg-primary-100 hover:text-white' 
                        : 'bg-gray-100 cursor-not-allowed text-gray-400 opacity-50'
                ]"
            >
                <span class="">Next</span>
                <span class="inline-block">
                    <svg
                        width="12"
                        height="12"
                        viewBox="0 0 12 12"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                    >
                        <path
                            d="M1.3335 6.00001H10.6668M10.6668 6.00001L6.00016 1.33334M10.6668 6.00001L6.00016 10.6667"
                            stroke="currentcolor"
                            stroke-width="1.66667"
                            stroke-linecap="round"
                            stroke-linejoin="round"
                        />
                    </svg>
                </span>
            </button>
    </div>
  </div>
</template>
