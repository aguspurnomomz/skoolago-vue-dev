<script>
import { useAuthStore } from '@/stores/auth'
import Sidebar from '@/components/Sidebar.vue'
import Header from '@/components/Header.vue'

const PAGE_TITLES = {
  '/dashboard': 'Overview',
  '/dashboard/teachers': 'Data Guru',
  '/dashboard/students': 'Data Siswa',
  '/dashboard/subjects': 'Mata Pelajaran',
  '/dashboard/timetables': 'Jadwal Pelajaran',
  '/dashboard/question-bank': 'Bank Soal',
  '/dashboard/exams': 'Kelola Ujian',
  '/dashboard/ebooks': 'E-Book',
}

export default {
  name: 'DashboardLayout',

  components: {
    Sidebar,
    Header,
  },

  setup() {
    // Pinia store tetap perlu dipanggil di setup()
    const auth = useAuthStore()
    return { auth }
  },

  data() {
    return {
      isSidebarOpen: false,
    }
  },

  computed: {
    pageTitle() {
      return PAGE_TITLES[this.$route.path] || 'Dashboard'
    },
  },

  methods: {
    async handleLogout() {
      await this.auth.logout()
      this.$router.push('/pilih-portal')
    },
  },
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