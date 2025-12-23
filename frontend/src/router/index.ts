import { createRouter, createWebHistory } from 'vue-router'
import BlogList from '../resources/BlogList.vue'
import BlogCreate from '../resources/BlogCreate.vue'
import BlogView from '../resources/BlogView.vue'

// createRouter - Creates a new router instance
// createWebHistory - Uses browser history API (clean URLs like /posts instead of /#/posts)
// Without a router, you can't navigate between pages - everything would be on one page

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'home',
      component: BlogCreate, // Show PostForm on the home page
    },

    {
      path: '/posts/new',
      name: 'blogcreate',
      component: BlogCreate,
    },
    {
      path: '/bloglist',
      name: 'bloglist',
      component: BlogList,
    },
    {
      path: '/posts/:slug',
      name: 'post-view',
      component: BlogView,
    },
    {
      path: '/posts/:slug/edit',
      name: 'post-edit',
      component: BlogCreate,
    },
   
  ],
})

export default router

