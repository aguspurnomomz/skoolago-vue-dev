<script>
export default {
  name: 'Header',

  props: {
    pageTitle: {
      type: String,
      default: null,
    },
    userEmail: {
      type: String,
      default: null,
    },
  },

  emits: ['toggle-sidebar', 'logout'],
}
</script>

<template>
  <header class="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-4 lg:px-8 shrink-0">
    <!-- Kiri: Toggle & Judul -->
    <div class="flex items-center gap-4">
      <button
        @click="$emit('toggle-sidebar')"
        class="lg:hidden p-2 rounded-lg text-gray-500 hover:bg-gray-100 focus:outline-none"
      >
        <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      </button>
      <h1 class="text-lg font-semibold text-gray-800">{{ pageTitle }}</h1>
    </div>

    <!-- Kanan: User Info & Logout -->
    <div class="flex items-center gap-4">
      <span class="hidden sm:block text-sm text-gray-600">{{ userEmail }}</span>
      <button
        @click="$emit('logout')"
        class="px-3 py-1.5 text-sm font-medium text-red-600 bg-red-50 hover:bg-red-100 rounded-lg transition-colors"
      >
        Keluar
      </button>
    </div>
  </header>
</template>