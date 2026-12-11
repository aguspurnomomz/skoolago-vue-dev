<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import Sidebar from '@/components/Sidebar.vue'
import Header from '@/components/Header.vue'

const router = useRouter()
const route = useRoute()
const auth = useAuthStore()

// State untuk mobile sidebar
const isSidebarOpen = ref(false)

// Computed title berdasarkan route
const pageTitle = computed(() => {
  const titles: Record<string, string> = {
    '/dashboard': 'Overview',
    '/dashboard/teachers': 'Manajemen Guru',
    '/dashboard/students': 'Manajemen Siswa',
    '/dashboard/subjects': 'Mata Pelajaran',
    '/dashboard/timetables': 'Jadwal Pelajaran',
    '/dashboard/question-bank': 'Bank Soal',
    '/dashboard/exams': 'Kelola Ujian',
    '/dashboard/ebooks': 'E-Book',
  }
  return titles[route.path] || 'Dashboard'
})

async function handleLogout() {
  await auth.logout()
  router.push('/pilih-portal')
}
</script>

<template>
  <div class="min-h-screen bg-gray-50 flex">
    <!-- Sidebar -->
    <Sidebar 
      :role="auth.role ?? undefined" 
      :isOpen="isSidebarOpen" 
      @close="isSidebarOpen = false" 
    />

    <!-- Konten Utama (bergeser ke kanan karena sidebar fixed) -->
    <div class="flex-1 flex flex-col min-w-0 lg:pl-64 transition-all duration-300">
      <!-- Header -->
      <Header 
        :pageTitle="pageTitle" 
        :userEmail="auth.user?.email"
        @toggle-sidebar="isSidebarOpen = !isSidebarOpen"
        @logout="handleLogout"
      />

      <!-- Main Content Area -->
      <main class="flex-1 p-4 lg:p-8 overflow-auto">
        <router-view />
      </main>
    </div>
  </div>
</template>