import { createApp } from 'vue'
import './style.css'
import App from './App.vue'
import router from './router'

// Create and mount the Vue app
// createApp() - This creates a new Vue application instance
// App - This is our root component (the main component that contains everything)
// .use(router) - This tells Vue to use our router for navigation
// .mount('#app') - This attaches our app to the <div id="app"> in index.html
createApp(App).use(router).mount('#app')

