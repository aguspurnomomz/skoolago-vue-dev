<script>
import axios from 'axios'
import * as Sentry from '@sentry/vue'
import {
  KeyIcon,
  EyeIcon,
  EyeSlashIcon,
  ComputerDesktopIcon,
  ServerIcon,
  ChartBarIcon,
  ArrowPathIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  MapPinIcon,
} from '@heroicons/vue/24/outline'

const MIN_PASSWORD_LENGTH = 12
const ITEMS_PER_PAGE = 5
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080'

function parseCachedLocation() {
  try {
    const raw = localStorage.getItem('superadmin_location')
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export default {
  name: 'SuperAdminSecurity',

  components: {
    KeyIcon,
    EyeIcon,
    EyeSlashIcon,
    ComputerDesktopIcon,
    ServerIcon,
    ChartBarIcon,
    ArrowPathIcon,
    ChevronLeftIcon,
    ChevronRightIcon,
    MapPinIcon,
  },

  props: {
    logs: {
      type: Array,
      default: () => [],
    },
    onRefreshLogs: {
      type: Function,
      default: null,
    },
  },

  emits: ['refresh-logs'],

  data() {
    return {
      MIN_PASSWORD_LENGTH,
      ITEMS_PER_PAGE,
      oldPassword: '',
      newPassword: '',
      confirmPassword: '',
      showOldPass: false,
      showNewPass: false,
      showConfirmPass: false,
      changingPass: false,

      errorMsg: '',
      successMsg: '',

      showConfirmModal: false,
      currentPage: 1,
    }
  },

  computed: {
    totalPages() {
      return Math.max(1, Math.ceil(this.logs.length / ITEMS_PER_PAGE))
    },
    startIndex() {
      return (this.currentPage - 1) * ITEMS_PER_PAGE
    },
    currentLogs() {
      return this.logs.slice(this.startIndex, this.startIndex + ITEMS_PER_PAGE)
    },
    rangeEnd() {
      return Math.min(this.startIndex + ITEMS_PER_PAGE, this.logs.length)
    },
  },

  watch: {
    totalPages(newTotal) {
      if (this.currentPage > newTotal) {
        this.currentPage = newTotal
      }
    },
  },

  mounted() {
    window.addEventListener('keydown', this.handleKeyDown)
  },

  beforeUnmount() {
    window.removeEventListener('keydown', this.handleKeyDown)
  },

  methods: {
    authHeaders() {
      const token = localStorage.getItem('superadmin_token')
      return { Authorization: `Bearer ${token}` }
    },

    formatIPAddress(ip) {
      if (!ip) return '-'
      if (ip === '::1' || ip === '127.0.0.1') {
        return `${ip} (localhost)`
      }
      return ip
    },

    formatDateTime(dateStr) {
      if (!dateStr) return '-'
      return new Date(dateStr).toLocaleString('id-ID')
    },

    getActionBadgeClass(action) {
      if (action === 'LOGIN_SUCCESS') return 'bg-emerald-100 text-emerald-700'
      if (action === 'CHANGE_PASSWORD') return 'bg-blue-100 text-blue-700'
      if (action === 'CHANGE_PASSWORD_FAILED') return 'bg-amber-100 text-amber-700'
      return 'bg-rose-100 text-rose-700'
    },

    handleKeyDown(e) {
      if (e.key === 'Escape' && this.showConfirmModal && !this.changingPass) {
        this.showConfirmModal = false
      }
    },

    handleTestSentryFrontend() {
      this.errorMsg = ''
      this.successMsg = ''
      try {
        throw new Error('Test Error dari Frontend Vue Superadmin!')
      } catch (err) {
        try {
          Sentry.captureException(err)
        } catch {
          // Sentry belum di-init, abaikan
        }
        this.successMsg =
          'Berhasil! Error tes Frontend telah dikirim ke Sentry.'
      }
    },

    async handleTestSentryBackend() {
      this.errorMsg = ''
      this.successMsg = ''
      try {
        await axios.get(`${API_URL}/debug-sentry`)
        this.errorMsg =
          'Endpoint tidak mengembalikan error. Pastikan route /debug-sentry memicu panic di backend.'
      } catch (err) {
        if (err?.response?.status === 500) {
          this.successMsg =
            'Berhasil! Endpoint tes Backend berhasil dipicu (Status 500). Cek dashboard Sentry Anda.'
        } else {
          this.errorMsg = `Gagal memicu endpoint Sentry: ${
            err?.response?.status || err?.message || 'unknown error'
          }`
        }
      }
    },

    handleFormSubmit() {
      if (this.changingPass) return

      this.errorMsg = ''
      this.successMsg = ''

      if (this.newPassword.length < MIN_PASSWORD_LENGTH) {
        this.errorMsg = `Kata sandi baru minimal ${MIN_PASSWORD_LENGTH} karakter`
        return
      }
      if (this.newPassword === this.oldPassword) {
        this.errorMsg = 'Kata sandi baru tidak boleh sama dengan kata sandi lama'
        return
      }
      if (this.newPassword !== this.confirmPassword) {
        this.errorMsg = 'Konfirmasi kata sandi baru tidak cocok!'
        return
      }
      this.showConfirmModal = true
    },

    async triggerRefreshLogs() {
      this.$emit('refresh-logs')
      if (typeof this.onRefreshLogs === 'function') {
        await Promise.resolve(this.onRefreshLogs()).catch(() => {})
      }
    },

    async executeChangePassword() {
      this.changingPass = true
      this.errorMsg = ''
      this.successMsg = ''

      try {
        const locationData = parseCachedLocation()
        const response = await axios.post(
          `${API_URL}/api/superadmin/change-password`,
          {
            old_password: this.oldPassword,
            new_password: this.newPassword,
            location: locationData,
          },
          { headers: this.authHeaders() }
        )

        if (response.data?.session_ended) {
          this.successMsg =
            'Kata sandi berhasil diubah! Anda akan dialihkan ke halaman login...'
          localStorage.removeItem('superadmin_token')
          localStorage.removeItem('superadmin_name')
          localStorage.removeItem('superadmin_token_exp')
          setTimeout(() => {
            window.location.href = '/superadmin/login'
          }, 2000)
          return
        }

        this.successMsg = 'Kata sandi berhasil diubah!'
        this.oldPassword = ''
        this.newPassword = ''
        this.confirmPassword = ''
        await this.triggerRefreshLogs()
      } catch (err) {
        const errCode = err?.response?.data?.error?.code
        const errMsg = err?.response?.data?.error?.message

        if (errCode === 'INVALID_OLD_PASSWORD') {
          this.errorMsg = 'Kata sandi lama yang Anda masukkan salah'
        } else if (errCode === 'PASSWORD_TOO_SHORT') {
          this.errorMsg = `Kata sandi baru minimal ${MIN_PASSWORD_LENGTH} karakter`
        } else if (errCode === 'PASSWORD_UNCHANGED') {
          this.errorMsg = 'Kata sandi baru tidak boleh sama dengan kata sandi lama'
        } else if (errMsg) {
          this.errorMsg = errMsg
        } else {
          this.errorMsg = 'Gagal mengubah kata sandi. Silakan coba lagi.'
        }
      } finally {
        this.showConfirmModal = false
        this.changingPass = false
      }
    },

    handlePrevPage() {
      this.currentPage = Math.max(this.currentPage - 1, 1)
    },

    handleNextPage() {
      this.currentPage = Math.min(this.currentPage + 1, this.totalPages)
    },
  },
}
</script>

<template>
  <div class="relative flex flex-col gap-6">
    <div>
      <h1 class="mb-1 text-2xl font-bold tracking-tight text-gray-800 sm:text-[28px]">
        Keamanan & Log Aktivitas
      </h1>
      <p class="text-sm text-gray-500">
        Perbarui kata sandi, uji monitoring error, dan pantau riwayat jejak keamanan administrator sistem.
      </p>
    </div>

    <div class="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <!-- 1. Form Ganti Sandi -->
      <div class="rounded-2xl border border-gray-200/80 bg-white p-6 shadow-sm">
        <div class="mb-4 flex items-center gap-2">
          <KeyIcon class="h-4 w-4 text-green-600" />
          <h2 class="text-base font-bold text-gray-800">Ubah Kata Sandi</h2>
        </div>

        <div
          v-if="errorMsg"
          class="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-600"
        >
          {{ errorMsg }}
        </div>
        <div
          v-if="successMsg"
          class="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-700"
        >
          {{ successMsg }}
        </div>

        <form @submit.prevent="handleFormSubmit" class="flex flex-col gap-4">
          <!-- Kata Sandi Lama -->
          <div class="grid gap-1.5">
            <label class="text-xs font-medium text-gray-700">Kata Sandi Lama</label>
            <div class="relative flex items-center">
              <input
                v-model="oldPassword"
                :type="showOldPass ? 'text' : 'password'"
                required
                placeholder="••••••••"
                class="h-10 w-full rounded-xl border border-gray-200 bg-white px-3 pr-10 text-sm text-gray-800 outline-none focus:border-green-500"
              />
              <button
                type="button"
                tabindex="-1"
                :aria-label="showOldPass ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'"
                @click="showOldPass = !showOldPass"
                class="absolute right-3 text-gray-400 hover:text-gray-600 focus:outline-none"
              >
                <EyeSlashIcon v-if="showOldPass" class="h-4 w-4" />
                <EyeIcon v-else class="h-4 w-4" />
              </button>
            </div>
          </div>

          <!-- Kata Sandi Baru -->
          <div class="grid gap-1.5">
            <label class="text-xs font-medium text-gray-700">
              Kata Sandi Baru (Min. {{ MIN_PASSWORD_LENGTH }} Karakter)
            </label>
            <div class="relative flex items-center">
              <input
                v-model="newPassword"
                :type="showNewPass ? 'text' : 'password'"
                required
                :minlength="MIN_PASSWORD_LENGTH"
                placeholder="••••••••"
                class="h-10 w-full rounded-xl border border-gray-200 bg-white px-3 pr-10 text-sm text-gray-800 outline-none focus:border-green-500"
              />
              <button
                type="button"
                tabindex="-1"
                :aria-label="showNewPass ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'"
                @click="showNewPass = !showNewPass"
                class="absolute right-3 text-gray-400 hover:text-gray-600 focus:outline-none"
              >
                <EyeSlashIcon v-if="showNewPass" class="h-4 w-4" />
                <EyeIcon v-else class="h-4 w-4" />
              </button>
            </div>
          </div>

          <!-- Konfirmasi Kata Sandi Baru -->
          <div class="grid gap-1.5">
            <label class="text-xs font-medium text-gray-700">
              Konfirmasi Kata Sandi Baru
            </label>
            <div class="relative flex items-center">
              <input
                v-model="confirmPassword"
                :type="showConfirmPass ? 'text' : 'password'"
                required
                placeholder="••••••••"
                class="h-10 w-full rounded-xl border border-gray-200 bg-white px-3 pr-10 text-sm text-gray-800 outline-none focus:border-green-500"
              />
              <button
                type="button"
                tabindex="-1"
                :aria-label="showConfirmPass ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'"
                @click="showConfirmPass = !showConfirmPass"
                class="absolute right-3 text-gray-400 hover:text-gray-600 focus:outline-none"
              >
                <EyeSlashIcon v-if="showConfirmPass" class="h-4 w-4" />
                <EyeIcon v-else class="h-4 w-4" />
              </button>
            </div>
          </div>

          <div class="mt-2 flex justify-end">
            <button
              type="submit"
              :disabled="changingPass"
              class="rounded-xl bg-green-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-green-700 disabled:opacity-50"
            >
              Perbarui Kata Sandi
            </button>
          </div>
        </form>
      </div>

      <!-- 2. Card Pengujian Sentry -->
      <div class="flex flex-col justify-between rounded-2xl border border-gray-200/80 bg-white p-6 shadow-sm">
        <div>
          <h2 class="flex items-center gap-2 text-base font-bold text-gray-800">
            <span class="flex h-2.5 w-2.5 animate-pulse rounded-full bg-indigo-500" />
            Pengujian Sentry Monitoring
          </h2>
          <p class="mt-1 text-xs text-gray-500">
            Pastikan integrasi pemantau kesalahan (Sentry) berjalan baik pada lingkungan Client maupun Server.
          </p>
        </div>

        <div class="mt-6 space-y-3">
          <button
            type="button"
            @click="handleTestSentryFrontend"
            class="flex h-12 w-full items-center justify-between rounded-xl border border-indigo-200 bg-indigo-50/50 px-4 text-xs font-semibold text-indigo-700 transition-colors hover:bg-indigo-100"
          >
            <span class="flex items-center gap-2">
              <ComputerDesktopIcon class="h-4 w-4" /> Trigger Error Frontend (Vue)
            </span>
            <span class="rounded-md bg-indigo-200/60 px-2 py-0.5 text-[10px] font-bold">
              Client
            </span>
          </button>

          <button
            type="button"
            @click="handleTestSentryBackend"
            class="flex h-12 w-full items-center justify-between rounded-xl border border-rose-200 bg-rose-50/50 px-4 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-100"
          >
            <span class="flex items-center gap-2">
              <ServerIcon class="h-4 w-4" /> Trigger Panic Backend (Golang)
            </span>
            <span class="rounded-md bg-rose-200/60 px-2 py-0.5 text-[10px] font-bold">
              Server
            </span>
          </button>
        </div>
      </div>
    </div>

    <!-- Tabel Riwayat Log Aktivitas -->
    <div class="space-y-3">
      <div class="flex items-center justify-between">
        <h3 class="flex items-center gap-2 text-base font-bold text-gray-800">
          <ChartBarIcon class="h-4 w-4 text-green-600" /> Riwayat Log Keamanan (Audit Trail)
        </h3>
        <button
          type="button"
          @click="triggerRefreshLogs"
          class="inline-flex h-8 items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 text-xs font-semibold text-gray-700 transition-colors hover:bg-gray-50"
        >
          <ArrowPathIcon class="h-3.5 w-3.5" /> Muat Ulang Log
        </button>
      </div>

      <div class="overflow-hidden rounded-2xl border border-gray-200/80 bg-white shadow-sm">
        <div class="overflow-x-auto">
          <table class="w-full text-left text-sm">
            <thead class="border-b border-gray-200/80 bg-gray-50 text-xs font-semibold uppercase tracking-wider text-gray-500">
              <tr>
                <th class="px-5 py-3.5">Waktu</th>
                <th class="px-5 py-3.5">Aksi / Aktivitas</th>
                <th class="px-5 py-3.5">IP Address</th>
                <th class="px-5 py-3.5">Lokasi (Koordinat)</th>
                <th class="px-5 py-3.5">Detail / Perangkat</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-200/70">
              <tr v-if="logs.length === 0">
                <td colspan="5" class="px-5 py-8 text-center text-xs text-gray-500">
                  Belum ada catatan log aktivitas keamanan.
                </td>
              </tr>
              <tr
                v-for="log in currentLogs"
                :key="log.id"
                class="transition-colors hover:bg-gray-50/60"
              >
                <td class="whitespace-nowrap px-5 py-3.5 text-xs text-gray-500">
                  {{ formatDateTime(log.created_at) }}
                </td>
                <td class="px-5 py-3.5">
                  <span
                    class="inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                    :class="getActionBadgeClass(log.action)"
                  >
                    {{ log.action }}
                  </span>
                </td>
                <td class="px-5 py-3.5 font-mono text-xs text-gray-500">
                  {{ formatIPAddress(log.ip_address) }}
                </td>
                <td class="whitespace-nowrap px-5 py-3.5 text-xs text-gray-500">
                  <a
                    v-if="log.location"
                    :href="`https://maps.google.com/?q=${log.location}`"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="inline-flex items-center gap-1 font-mono text-green-700 hover:underline"
                  >
                    <MapPinIcon class="h-3.5 w-3.5" /> {{ log.location }}
                  </a>
                  <span v-else>-</span>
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

        <div
          v-if="logs.length > 0"
          class="flex items-center justify-between border-t border-gray-200/80 bg-gray-50/50 px-5 py-3 text-xs text-gray-500"
        >
          <div>
            Menampilkan
            <span class="font-semibold text-gray-800">{{ startIndex + 1 }}</span> -
            <span class="font-semibold text-gray-800">{{ rangeEnd }}</span>
            dari
            <span class="font-semibold text-gray-800">{{ logs.length }}</span>
            log
          </div>
          <div class="flex items-center gap-2">
            <button
              type="button"
              :disabled="currentPage === 1"
              @click="handlePrevPage"
              class="inline-flex h-8 items-center gap-1 rounded-lg border border-gray-200 bg-white px-2.5 text-xs font-semibold text-gray-700 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ChevronLeftIcon class="h-3.5 w-3.5" /> Sebelumnya
            </button>
            <span class="px-1 font-medium text-gray-800">
              {{ currentPage }} / {{ totalPages }}
            </span>
            <button
              type="button"
              :disabled="currentPage === totalPages"
              @click="handleNextPage"
              class="inline-flex h-8 items-center gap-1 rounded-lg border border-gray-200 bg-white px-2.5 text-xs font-semibold text-gray-700 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Selanjutnya <ChevronRightIcon class="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Modal Konfirmasi Ganti Password -->
    <div
      v-if="showConfirmModal"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
    >
      <div class="relative w-full max-w-md rounded-2xl border border-gray-200/80 bg-white p-6 shadow-2xl">
        <div class="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-rose-50">
          <svg
            class="h-8 w-8 text-rose-600"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
            />
          </svg>
        </div>

        <h3 class="mb-2 text-center text-xl font-bold text-gray-900">
          Perhatian!
        </h3>
        <p class="mb-6 text-center text-sm text-gray-600">
          Apakah Anda yakin ingin memperbarui kata sandi akun Superadmin ini?
          <br />
          <span class="text-xs text-gray-400">
            Pastikan Anda mengingat kata sandi baru yang dimasukkan.
          </span>
        </p>

        <div class="flex gap-3">
          <button
            type="button"
            :disabled="changingPass"
            @click="showConfirmModal = false"
            class="flex-1 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Batal
          </button>
          <button
            type="button"
            :disabled="changingPass"
            @click="executeChangePassword"
            class="flex-1 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <span v-if="changingPass" class="flex items-center justify-center gap-2">
              <ArrowPathIcon class="h-4 w-4 animate-spin" />
              Menyimpan...
            </span>
            <span v-else>Ya, Perbarui</span>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>