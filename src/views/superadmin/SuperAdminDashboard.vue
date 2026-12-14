<script>
import { api } from '../../lib/axiosSuperadmin.ts'
import teachpartnerIcon from '../../assets/logo-new-version.png'
import SuperAdminEbooks from './SuperAdminEbooks.vue'
import SuperAdminUsers from './SuperAdminUsers.vue'
import SuperAdminSecurity from './SuperAdminSecurity.vue'
import SuperAdminSchools from './SuperAdminSchools.vue'
import SuperAdminRoles from './SuperAdminRoles.vue'
import SuperAdminStorage from './SuperAdminStorage.vue'

import {
  HomeIcon,
  UsersIcon,
  BookOpenIcon,
  ShieldCheckIcon,
  Bars3Icon,
  ArrowRightOnRectangleIcon,
  ArrowPathIcon,
  ShieldExclamationIcon,
  BuildingOffice2Icon,
  ChartBarIcon,
  ServerStackIcon,
} from '@heroicons/vue/24/outline'

const HEADER_TITLES = {
  dashboard: 'Dashboard',
  users: 'User Guru Terdaftar',
  schools: 'Kelola Sekolah',
  storage: 'Penyimpanan Sekolah',
  roles: 'Peran di Sekolah',
  ebooks: 'Kelola E-Book Referensi',
  security: 'Keamanan & Log',
}

function formatIPAddress(ip) {
  if (!ip) return '-'
  if (ip === '::1' || ip === '127.0.0.1') return `${ip} (localhost)`
  return ip
}

export default {
  name: 'SuperAdminDashboard',

  components: {
    SuperAdminEbooks,
    SuperAdminUsers,
    SuperAdminSecurity,
    SuperAdminSchools,
    SuperAdminRoles,
    SuperAdminStorage,
    HomeIcon,
    UsersIcon,
    BookOpenIcon,
    ShieldCheckIcon,
    Bars3Icon,
    ArrowRightOnRectangleIcon,
    ArrowPathIcon,
    ShieldExclamationIcon,
    BuildingOffice2Icon,
    ChartBarIcon,
    ServerStackIcon,
  },

  props: {
    adminName: {
      type: String,
      default: 'Superadmin',
    },
    onLogout: {
      type: Function,
      default: null,
    },
  },

  emits: ['logout'],

  data() {
    return {
      teachpartnerIcon,
      users: [],
      logs: [],
      loading: true,
      errorMsg: '',
      activeView: 'dashboard',
      sidebarOpen: false,
      isMounted: true,
    }
  },

  computed: {
    initial() {
      return (this.adminName?.charAt(0) || 'S').toUpperCase()
    },
    stats() {
      const active = this.users.filter((u) => u.is_active).length
      const blocked = this.users.length - active
      const tokens = this.users.reduce(
        (sum, u) => sum + (Number(u.token_balance) || 0),
        0
      )
      return { total: this.users.length, active, blocked, tokens }
    },
    recentLogs() {
      return this.logs.slice(0, 5)
    },
    menuItems() {
      return [
        { id: 'dashboard', label: 'Dashboard', icon: HomeIcon },
        {
          id: 'users',
          label: 'User Guru',
          icon: UsersIcon,
          badge: String(this.stats.total),
        },
        { id: 'roles', label: 'Peran di Sekolah', icon: ShieldExclamationIcon },
        { id: 'ebooks', label: 'Kelola E-Book', icon: BookOpenIcon },
        { id: 'schools', label: 'Kelola Sekolah', icon: BuildingOffice2Icon },
        { id: 'storage', label: 'Penyimpanan', icon: ServerStackIcon },
        { id: 'security', label: 'Keamanan & Log', icon: ShieldCheckIcon },
      ]
    },
    headerTitle() {
      return HEADER_TITLES[this.activeView] || 'Keamanan & Log'
    },
  },

  mounted() {
    this.isMounted = true
    this.fetchRegisteredUsers()
    this.fetchLogs()
  },

  beforeUnmount() {
    this.isMounted = false
  },

  methods: {
    formatIPAddress,

    authHeaders() {
      const token = localStorage.getItem('superadmin_token')
      return { Authorization: `Bearer ${token}` }
    },

    formatLogDate(dateStr) {
      if (!dateStr) return '-'
      return new Date(dateStr).toLocaleString('id-ID')
    },

    getLogBadgeClass(action) {
      if (action === 'LOGIN_SUCCESS') return 'bg-emerald-100 text-emerald-700'
      if (action === 'CHANGE_PASSWORD') return 'bg-blue-100 text-blue-700'
      return 'bg-rose-100 text-rose-700'
    },

    async fetchRegisteredUsers() {
      try {
        if (this.isMounted) {
          this.loading = true
          this.errorMsg = ''
        }
        const res = await api.get('/api/superadmin/registered-users', {
          headers: this.authHeaders(),
        })
        if (this.isMounted) {
          this.users = res.data?.users || []
        }
      } catch (err) {
        if (
          this.isMounted &&
          err?.name !== 'CanceledError' &&
          err?.code !== 'ERR_CANCELED'
        ) {
          this.errorMsg = 'Gagal memuat data pengguna.'
          console.error(err)
        }
      } finally {
        if (this.isMounted) {
          this.loading = false
        }
      }
    },

    async fetchLogs() {
      try {
        const res = await api.get('/api/superadmin/logs', {
          headers: this.authHeaders(),
        })
        if (this.isMounted) {
          this.logs = res.data?.logs || []
        }
      } catch (err) {
        if (
          this.isMounted &&
          err?.name !== 'CanceledError' &&
          err?.code !== 'ERR_CANCELED'
        ) {
          console.error('Gagal memuat log aktivitas:', err)
          this.errorMsg = 'Gagal memuat log aktivitas terbaru.'
        }
      }
    },

    openView(view) {
      const prevView = this.activeView
      this.activeView = view
      this.sidebarOpen = false

      if (view === 'users' && prevView !== 'users') {
        this.fetchRegisteredUsers()
      }
      if (view === 'security' && prevView !== 'security') {
        this.fetchLogs()
      }
    },

    async handleLogoutClick() {
      const yakin = window.confirm(
        'Apakah Anda yakin ingin keluar dari akun Superadmin?'
      )
      if (!yakin) return

      const token = localStorage.getItem('superadmin_token')

      try {
        // cabut sesi di server; kalau gagal, logout lokal tetap jalan
        await api.post('/api/superadmin/logout', null, {
          headers: { Authorization: `Bearer ${token}` },
        })
      } catch (err) {
        console.warn('Logout server gagal, tetap logout lokal:', err)
      } finally {
        localStorage.removeItem('superadmin_token')
        localStorage.removeItem('superadmin_name')
        localStorage.removeItem('superadmin_token_exp')

        this.$emit('logout')
        if (typeof this.onLogout === 'function') this.onLogout()

        this.$router.replace({ name: 'login-superadmin' })
      }
    },
  },
}
</script>

<template>
  <div class="flex min-h-screen bg-gray-50">
    <!-- Backdrop mobile -->
    <button
      type="button"
      aria-label="Tutup menu"
      @click="sidebarOpen = false"
      class="fixed inset-0 z-40 border-0 bg-slate-900/40 p-0 lg:hidden"
      :class="sidebarOpen ? 'block' : 'hidden'"
    />

    <!-- Sidebar -->
    <aside
      class="fixed inset-y-0 left-0 z-50 flex w-[260px] flex-col border-r border-gray-200/80 bg-white px-5 py-7 transition-transform duration-300 lg:translate-x-0"
      :class="sidebarOpen ? 'translate-x-0' : '-translate-x-full'"
    >
      <div class="mb-9 flex items-center gap-2.5 px-2">
        <img
          :src="teachpartnerIcon"
          alt="TeachPartner"
          class="h-7 w-auto object-contain"
        />
      </div>

      <div class="mb-2.5 px-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-gray-400">
        Menu Superadmin
      </div>

      <nav class="flex flex-1 flex-col gap-1">
        <button
          v-for="item in menuItems"
          :key="item.id"
          type="button"
          @click="openView(item.id)"
          class="relative flex w-full items-center gap-3 rounded-[10px] px-3 py-[11px] text-left text-sm transition-colors"
          :class="
            activeView === item.id
              ? 'font-semibold text-green-700 before:absolute before:bottom-2 before:left-0 before:top-2 before:w-[3px] before:rounded-r before:bg-green-600'
              : 'font-medium text-gray-600 hover:bg-green-50/70 hover:text-gray-900'
          "
        >
          <component :is="item.icon" class="h-[18px] w-[18px] shrink-0" />
          <span>{{ item.label }}</span>
          <span
            v-if="item.badge && item.id === 'users'"
            class="ml-auto rounded-lg bg-green-600 px-[7px] py-0.5 text-[11px] font-bold text-white"
          >
            {{ item.badge }}
          </span>
        </button>
      </nav>

      <div class="mt-auto">
        <button
          type="button"
          @click="handleLogoutClick"
          class="flex w-full items-center justify-start gap-2.5 rounded-[10px] px-3 py-[11px] text-sm font-medium text-gray-600 transition-colors hover:bg-rose-50 hover:text-rose-600"
        >
          <ArrowRightOnRectangleIcon class="h-[18px] w-[18px]" />
          Keluar
        </button>
      </div>
    </aside>

    <!-- Main area -->
    <div class="flex min-h-screen min-w-0 flex-1 flex-col lg:ml-[260px]">
      <header class="flex items-center gap-4 px-4 py-3 sm:px-7 sm:py-4">
        <button
          type="button"
          aria-label="Buka menu"
          @click="sidebarOpen = !sidebarOpen"
          class="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-800 hover:bg-gray-50 lg:hidden"
        >
          <Bars3Icon class="h-5 w-5" />
        </button>

        <div>
          <p class="text-xs font-semibold uppercase tracking-wider text-gray-400">
            Superadmin Panel
          </p>
          <h2 class="text-sm font-bold text-gray-800 sm:text-base">
            {{ headerTitle }}
          </h2>
        </div>

        <div class="ml-auto flex items-center gap-2.5">
          <div class="hidden items-center gap-2.5 sm:flex">
            <div class="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-green-600 text-sm font-bold text-white">
              {{ initial }}
            </div>
            <div class="min-w-0 flex-col">
              <strong class="block max-w-[160px] truncate text-[13px] font-bold text-gray-800">
                {{ adminName || 'Superadmin' }}
              </strong>
              <span class="text-xs text-gray-400">Administrator</span>
            </div>
          </div>
        </div>
      </header>

      <main class="w-full max-w-[1200px] space-y-6 px-4 pb-6 pt-2 sm:px-7 sm:pb-8">
        <div
          v-if="errorMsg"
          class="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600"
        >
          {{ errorMsg }}
        </div>

        <!-- Dashboard Overview -->
        <div v-if="activeView === 'dashboard'" class="space-y-6">
          <div class="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 class="mb-1 text-2xl font-bold tracking-tight text-gray-800 sm:text-[28px]">
                Dashboard
              </h1>
              <p class="text-sm text-gray-500">
                Ringkasan aktivitas dan pengguna sistem TeachPartner.
              </p>
            </div>
            <button
              type="button"
              @click="fetchRegisteredUsers"
              class="inline-flex h-10 items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 text-xs font-semibold text-gray-700 transition-colors hover:bg-gray-50"
            >
              <ArrowPathIcon class="h-3.5 w-3.5" /> Muat Ulang
            </button>
          </div>

          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <div class="flex min-h-[120px] flex-col gap-2 rounded-2xl border border-green-600 bg-green-600 p-5 text-white shadow-sm sm:min-h-[140px]">
              <span class="text-[13px] font-medium text-white/80">
                User Terdaftar
              </span>
              <div class="text-[32px] font-bold leading-none tracking-tight text-white">
                {{ loading ? '—' : stats.total }}
              </div>
              <div class="mt-auto text-xs text-white/70">
                Total guru di sistem
              </div>
            </div>

            <div class="flex min-h-[120px] flex-col gap-2 rounded-2xl border border-gray-200/80 bg-white p-5 shadow-sm sm:min-h-[140px]">
              <span class="text-[13px] font-medium text-gray-500">
                Akun Aktif
              </span>
              <div class="text-[32px] font-bold leading-none tracking-tight text-gray-800">
                {{ loading ? '—' : stats.active }}
              </div>
              <div class="mt-auto text-xs text-gray-400">
                Bisa login ke platform
              </div>
            </div>

            <div class="flex min-h-[120px] flex-col gap-2 rounded-2xl border border-gray-200/80 bg-white p-5 shadow-sm sm:min-h-[140px]">
              <span class="text-[13px] font-medium text-gray-500">
                Total Token
              </span>
              <div class="text-[32px] font-bold leading-none tracking-tight text-gray-800">
                {{ loading ? '—' : stats.tokens }}
              </div>
              <div class="mt-auto text-xs text-gray-400">
                Saldo AI seluruh guru
              </div>
            </div>
          </div>

          <div class="mt-8">
            <div class="mb-4 flex items-center justify-between">
              <h2 class="flex items-center gap-2 text-base font-bold text-gray-800">
                <ChartBarIcon class="h-[18px] w-[18px] text-green-600" />
                Log Keamanan Terbaru
              </h2>
              <button
                type="button"
                @click="openView('security')"
                class="h-8 rounded-xl border border-gray-200 bg-white px-3 text-xs font-semibold text-gray-700 transition-colors hover:bg-gray-50"
              >
                Lihat Semua
              </button>
            </div>

            <div class="overflow-hidden rounded-2xl border border-gray-200/80 bg-white shadow-sm">
              <div class="overflow-x-auto">
                <table class="w-full text-left text-sm">
                  <thead class="border-b border-gray-200/80 bg-gray-50 text-xs font-semibold uppercase tracking-wider text-gray-500">
                    <tr>
                      <th class="px-5 py-3.5">Waktu</th>
                      <th class="px-5 py-3.5">Aksi</th>
                      <th class="px-5 py-3.5">IP Address</th>
                      <th class="px-5 py-3.5">Perangkat</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-gray-200/70">
                    <tr v-if="loading">
                      <td colspan="4" class="px-5 py-6 text-center text-xs text-gray-500">
                        Memuat log...
                      </td>
                    </tr>
                    <tr v-else-if="recentLogs.length === 0">
                      <td colspan="4" class="px-5 py-6 text-center text-xs text-gray-500">
                        Belum ada log aktivitas.
                      </td>
                    </tr>
                    <tr
                      v-for="log in recentLogs"
                      :key="log.id"
                      class="transition-colors hover:bg-gray-50/60"
                    >
                      <td class="whitespace-nowrap px-5 py-3.5 text-xs text-gray-500">
                        {{ formatLogDate(log.created_at) }}
                      </td>
                      <td class="px-5 py-3.5">
                        <span
                          class="inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                          :class="getLogBadgeClass(log.action)"
                        >
                          {{ log.action }}
                        </span>
                      </td>
                      <td class="px-5 py-3.5 font-mono text-xs text-gray-500">
                        {{ formatIPAddress(log.ip_address) }}
                      </td>
                      <td
                        class="max-w-xs truncate px-5 py-3.5 text-xs text-gray-800"
                        :title="log.user_agent"
                      >
                        {{ log.user_agent || '-' }}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>

        <SuperAdminUsers
          v-else-if="activeView === 'users'"
          :users="users"
          :loading="loading"
          @refresh="fetchRegisteredUsers"
        />

        <SuperAdminSchools v-else-if="activeView === 'schools'" />

        <SuperAdminStorage v-else-if="activeView === 'storage'" />

        <SuperAdminRoles v-else-if="activeView === 'roles'" />

        <SuperAdminEbooks v-else-if="activeView === 'ebooks'" />

        <SuperAdminSecurity
          v-else
          :logs="logs"
          @refresh-logs="fetchLogs"
        />
      </main>
    </div>
  </div>
</template>