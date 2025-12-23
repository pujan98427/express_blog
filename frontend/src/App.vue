<template>
  <!-- 
    This is the template section - it defines the HTML structure of your component.
    Vue uses this to render the component on the page.
  -->
  <div id="app">
    <!-- RouterView displays the component that matches the current route -->
    <!-- Without this, Vue Router won't know where to show your pages -->
    <RouterView />
  </div>
</template>

<script setup lang="ts">
// <script setup> is Vue 3's Composition API syntax
// It's simpler than the Options API and works great with TypeScript
// The "lang='ts'" tells Vue this is TypeScript code

// RouterView is automatically imported in <script setup>
// We don't need to import it explicitly when using <script setup>
</script>

<style scoped>
/* 
  Scoped styles only apply to this component
  Without "scoped", these styles would affect ALL components globally
  This prevents CSS conflicts between components
*/
</style>

