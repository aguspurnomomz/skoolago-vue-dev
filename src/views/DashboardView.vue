<script>
import { ShieldCheckIcon, ExclamationCircleIcon, AcademicCapIcon, UserIcon } from '@heroicons/vue/24/outline'
import axios from 'axios'
import { supabase } from '../lib/supabase'
import StorageUsageCard from '../components/ui/card/StorageUsageCard.vue'

export default {
  name: 'SchoolDashboardOverview',
  components: {
    ShieldCheckIcon,
    ExclamationCircleIcon,
    AcademicCapIcon,
    UserIcon,
    StorageUsageCard,
  },
  data() {
    return {
      stats: {
        students: { total: 0, male: 0, female: 0 },
        teachers: { total: 0, male: 0, female: 0 },
      },
      loading: true,
      apiUrl: import.meta.env.VITE_API_URL,
    }
  },
  mounted() {
    this.fetchStats()
  },
  methods: {
    async fetchStats() {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession()
        if (!session) return

        const res = await axios.get(`${this.apiUrl}/api/school-admin/dashboard-stats`, {
          headers: { Authorization: `Bearer ${session.access_token}` },
        })

        this.stats = {
          students: res.data.students || { total: 0, male: 0, female: 0 },
          teachers: res.data.teachers || { total: 0, male: 0, female: 0 },
        }
      } catch (error) {
        console.error('Gagal memuat statistik:', error)
      } finally {
        this.loading = false
      }
    },
  },
}
</script>

<template>
  <div class="space-y-6">
    <div class="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-5 text-emerald-900 flex items-start gap-3">
      <ExclamationCircleIcon class="w-5 h-5 text-tp-green shrink-0 mt-0.5" />
      <div class="text-sm">
        <p class="font-semibold mb-0.5">Selamat datang di Panel Admin Sekolah</p>
        <p class="text-emerald-700 text-xs leading-relaxed">
          Kelola tahun akademik, jenjang dan kehadiran.
        </p>
      </div>
    </div>

    <div class="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
      <!-- Card Total Guru -->
      <div class="rounded-2xl border border-tp-border bg-white p-6 shadow-sm">
        <div class="flex items-center justify-between mb-4">
          <span class="text-xs font-semibold uppercase text-tp-muted">Total Guru Terdaftar</span>
          <UserIcon class="w-5 h-5 text-tp-green" />
        </div>
        <h2 class="text-3xl font-bold text-tp-text">
          {{ loading ? '...' : stats.teachers.total }}
        </h2>
        <div class="mt-3 flex items-center gap-3 text-[11px] font-medium text-tp-faint">
          <span class="flex items-center gap-1.5">
            <span class="h-2 w-2 rounded-full bg-blue-500"></span>
            L: {{ loading ? '-' : stats.teachers.male }}
          </span>
          <span class="flex items-center gap-1.5">
            <span class="h-2 w-2 rounded-full bg-pink-500"></span>
            P: {{ loading ? '-' : stats.teachers.female }}
          </span>
        </div>
      </div>

      <!-- Card Total Siswa -->
      <div class="rounded-2xl border border-tp-border bg-white p-6 shadow-sm">
        <div class="flex items-center justify-between mb-4">
          <span class="text-xs font-semibold uppercase text-tp-muted">Total Siswa Terdaftar</span>
          <AcademicCapIcon class="w-5 h-5 text-tp-green" />
        </div>
        <h2 class="text-3xl font-bold text-tp-text">
          {{ loading ? '...' : stats.students.total }}
        </h2>
        <div class="mt-3 flex items-center gap-3 text-[11px] font-medium text-tp-faint">
          <span class="flex items-center gap-1.5">
            <span class="h-2 w-2 rounded-full bg-blue-500"></span>
            L: {{ loading ? '-' : stats.students.male }}
          </span>
          <span class="flex items-center gap-1.5">
            <span class="h-2 w-2 rounded-full bg-pink-500"></span>
            P: {{ loading ? '-' : stats.students.female }}
          </span>
        </div>
      </div>

      <!-- Card Status Lisensi -->
      <div class="rounded-2xl border border-tp-border bg-white p-6 shadow-sm">
        <div class="flex items-center justify-between mb-4">
          <span class="text-xs font-semibold uppercase text-tp-muted">Status Lisensi</span>
          <ShieldCheckIcon class="w-5 h-5 text-tp-green" />
        </div>
        <h2 class="text-xl font-bold text-emerald-600">Aktif</h2>
        <p class="text-xs text-tp-muted mt-1">Langganan institusi B2B</p>
      </div>

      <!-- Card Penyimpanan Gambar -->
      <StorageUsageCard variant="card" />
    </div>
  </div>
</template>