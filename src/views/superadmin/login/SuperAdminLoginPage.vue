<script>
import axios from 'axios'
import {
  ExclamationCircleIcon,
  EyeIcon,
  EyeSlashIcon,
  ArrowPathIcon,
} from '@heroicons/vue/24/outline'
import logoBrand from '@/assets/skoolago_typograph_brand.png'
import superadminIllustration from '@/assets/computer-login-bro.png'

const LOCATION_STORAGE_KEY = 'superadmin_location'

export default {
  name: 'SuperAdminLoginPage',

  components: {
    ExclamationCircleIcon,
    EyeIcon,
    EyeSlashIcon,
    ArrowPathIcon,
  },

  props: {
    onLoginSuccess: {
      type: Function,
      default: null,
    },
  },

  emits: ['login-success'],

  data() {
    return {
      logoBrand,
      superadminIllustration,
      apiUrl: import.meta.env.VITE_API_URL || 'http://localhost:8080',
      email: '',
      password: '',
      showPassword: false,
      loading: false,
      errorMsg: '',
      lockCountdown: 0,
      countdownTimer: null,
    }
  },

  computed: {
    locked() {
      return this.lockCountdown > 0
    },
    submitLabel() {
      if (this.locked) {
        return `Terkunci (${this.lockCountdown}s)`
      }
      if (this.loading) {
        return 'Memverifikasi...'
      }
      return 'Masuk sebagai Superadmin'
    },
  },

  watch: {
    lockCountdown(newVal) {
      this.clearCountdownTimer()
      if (newVal > 0) {
        this.countdownTimer = window.setInterval(() => {
          if (this.lockCountdown <= 1) {
            this.lockCountdown = 0
            this.errorMsg = ''
            this.clearCountdownTimer()
          } else {
            this.lockCountdown -= 1
            this.errorMsg = `Akun dikunci sementara. Coba lagi dalam ${this.lockCountdown} detik.`
          }
        }, 1000)
      }
    },
  },

  mounted() {
    this.requestGeolocation()
  },

  beforeUnmount() {
    this.clearCountdownTimer()
  },

  methods: {
    clearCountdownTimer() {
      if (this.countdownTimer !== null) {
        clearInterval(this.countdownTimer)
        this.countdownTimer = null
      }
    },

    requestGeolocation() {
      if ('geolocation' in navigator) {
        navigator.geolocation.getCurrentPosition(
          (position) => {
            const coords = {
              latitude: position.coords.latitude,
              longitude: position.coords.longitude,
            }
            try {
              localStorage.setItem(LOCATION_STORAGE_KEY, JSON.stringify(coords))
            } catch {
              // Abaikan jika storage penuh atau diblokir
            }
          },
          (error) => {
            console.warn('Izin lokasi ditolak atau tidak tersedia:', error.message)
          },
          { timeout: 10000 }
        )
      }
    },

    getCachedLocation() {
      try {
        const cached = localStorage.getItem(LOCATION_STORAGE_KEY)
        return cached ? JSON.parse(cached) : null
      } catch {
        return null
      }
    },

    togglePasswordVisibility() {
      this.showPassword = !this.showPassword
    },

    async handleAdminLogin() {
      if (this.locked || this.loading) return

      this.loading = true
      this.errorMsg = ''

      const locationData = this.getCachedLocation()

      try {
        const response = await axios.post(
          `${this.apiUrl}/api/superadmin/superadmin-login`,
          {
            email: this.email,
            password: this.password,
            location: locationData,
          }
        )

        const payload = response.data?.data
        const token = payload?.token
        const adminName = payload?.admin?.name

        if (!token || !adminName) {
          this.errorMsg = 'Respons server tidak valid.'
          return
        }

        localStorage.setItem('superadmin_token', token)
        localStorage.setItem('superadmin_name', adminName)

        if (payload?.expires_in) {
          const expAt = Date.now() + payload.expires_in * 1000
          localStorage.setItem('superadmin_token_exp', String(expAt))
        }

        this.$emit('login-success', { token, adminName })
        if (typeof this.onLoginSuccess === 'function') {
          this.onLoginSuccess(token, adminName)
        }

        this.$router.push('/superadmin/dashboard')
      } catch (err) {
        const status = err?.response?.status
        const body = err?.response?.data
        const errCode = body?.error?.code
        const errMessage = body?.error?.message

        if (status === 429 && errCode === 'ACCOUNT_LOCKED') {
          const retryAfter =
            body?.error?.retry_after_seconds ||
            Number(err?.response?.headers?.['retry-after']) ||
            60

          this.lockCountdown = retryAfter
          this.errorMsg =
            errMessage ||
            `Terlalu banyak percobaan gagal. Akun dikunci sementara selama ${retryAfter} detik.`
        } else if (status === 401 && errCode === 'INVALID_CREDENTIALS') {
          this.errorMsg = errMessage || 'Email atau kata sandi salah'
        } else if (status === 400 && errCode === 'INVALID_INPUT') {
          this.errorMsg = errMessage || 'Format input tidak valid'
        } else if (errMessage) {
          this.errorMsg = errMessage
        } else {
          this.errorMsg = 'Gagal terhubung ke server backend.'
        }
      } finally {
        this.loading = false
      }
    },
  },
}
</script>

<template>
  <div class="flex min-h-screen items-start justify-center bg-gray-50 p-3 sm:items-center sm:p-6 bg-[radial-gradient(ellipse_at_0%_0%,rgba(125,211,167,0.25),transparent_50%),radial-gradient(ellipse_at_100%_100%,rgba(15,76,54,0.12),transparent_45%)]">
    <div class="my-auto grid w-full max-w-[1040px] overflow-hidden rounded-[28px] border border-gray-200/80 bg-white shadow-md md:min-h-[600px] md:grid-cols-[1.05fr_1fr]">
      <!-- ====== PANEL KIRI ====== -->
      <aside class="hidden flex-col bg-gradient-to-b from-emerald-500/10 via-emerald-500/5 to-transparent p-10 md:flex">
        <img
          :src="logoBrand"
          alt="SkoolaGo"
          class="h-10 w-auto self-start object-contain"
        />

        <div class="flex flex-1 items-center justify-center py-6">
          <img
            :src="superadminIllustration"
            alt="Ilustrasi pusat kendali sistem"
            class="max-h-[280px] w-full max-w-[360px] object-contain"
          />
        </div>

        <div class="text-center">
          <p class="text-lg font-semibold leading-snug text-gray-800">
            Pusat Kendali Sistem
          </p>
          <p class="mx-auto mt-1.5 max-w-xs text-sm leading-relaxed text-gray-500">
            Akses khusus Role Super Admin internal pengelola sistem SkoolaGo.
          </p>
        </div>

        <p class="mt-6 text-center text-xs text-gray-500">
          Copyright © 2025 - 2026
          <a
            href="https://skoolago.com"
            target="_blank"
            rel="noopener noreferrer"
            class="underline-offset-2 transition-colors hover:text-green-600 hover:underline"
          >
            SkoolaGo. All Rights Reserved.
          </a>
        </p>
      </aside>

      <!-- ====== PANEL KANAN: form login ====== -->
      <div class="flex flex-col justify-center px-6 py-8 sm:px-12 sm:py-12">
        <img
          :src="logoBrand"
          alt="SkoolaGo"
          class="mb-6 h-9 w-auto self-start object-contain md:hidden"
        />

        <div class="mb-4 inline-flex items-center self-start rounded-full bg-emerald-500/10 px-3 py-1">
          <span class="text-[10px] font-semibold uppercase tracking-wide text-green-700 sm:text-xs">
            Portal Superadmin
          </span>
        </div>

        <h1 class="text-3xl font-bold tracking-tight text-gray-800 sm:text-4xl">
          Masuk
        </h1>
        <p class="mb-6 mt-2 text-xs leading-relaxed text-gray-500 sm:text-sm">
          Masukkan kredensial superadmin untuk masuk ke portal superadmin.
        </p>

        <!-- ====== TAMPILAN ERROR LOGIN ====== -->
        <div
          v-if="errorMsg"
          :role="locked ? undefined : 'alert'"
          class="mb-4 flex items-start gap-2 rounded-xl border border-red-200/80 bg-red-50 px-3 py-2.5"
        >
          <ExclamationCircleIcon
            class="mt-0.5 h-4 w-4 shrink-0 text-red-500"
            aria-hidden="true"
          />
          <p class="text-xs font-medium leading-relaxed text-red-600 sm:text-sm">
            {{ errorMsg }}
          </p>
        </div>

        <form class="space-y-3.5" @submit.prevent="handleAdminLogin">
          <div>
            <label for="admin-email" class="sr-only">
              Email Superadmin
            </label>
            <input
              id="admin-email"
              v-model="email"
              type="email"
              inputmode="email"
              autocomplete="email"
              required
              placeholder="superadmin@mail.com"
              class="h-12 w-full rounded-xl border border-gray-200 bg-white px-4 text-sm text-gray-800 placeholder:text-gray-400 transition-colors focus:border-green-500 focus:outline-none focus:ring-2 focus:ring-green-500/20"
            />
          </div>

          <div>
            <label for="admin-password" class="sr-only">
              Kata Sandi
            </label>
            <div class="relative">
              <input
                id="admin-password"
                v-model="password"
                :type="showPassword ? 'text' : 'password'"
                autocomplete="current-password"
                required
                placeholder="Kata sandi"
                class="h-12 w-full rounded-xl border border-gray-200 bg-white pl-4 pr-12 text-sm text-gray-800 placeholder:text-gray-400 transition-colors focus:border-green-500 focus:outline-none focus:ring-2 focus:ring-green-500/20"
              />
              <button
                type="button"
                :aria-label="showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'"
                :aria-pressed="showPassword"
                class="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-r-xl text-gray-500 transition-colors hover:text-green-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-green-500/40"
                @click="togglePasswordVisibility"
              >
                <EyeSlashIcon
                  v-if="showPassword"
                  class="h-5 w-5"
                  aria-hidden="true"
                />
                <EyeIcon
                  v-else
                  class="h-5 w-5"
                  aria-hidden="true"
                />
              </button>
            </div>
          </div>

          <button
            type="submit"
            :disabled="loading || locked"
            class="mt-1 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-green-600 text-sm font-semibold text-white shadow-2xs transition-all hover:bg-green-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-green-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <ArrowPathIcon
              v-if="loading && !locked"
              class="h-4 w-4 animate-spin"
              aria-hidden="true"
            />
            <span>{{ submitLabel }}</span>
          </button>
        </form>

        <div class="mt-6 border-t border-gray-200/80 pt-4 text-center">
          <a
            href="/"
            class="text-xs text-gray-500 transition-colors hover:text-green-600"
          >
            ← Kembali ke Halaman Utama
          </a>
        </div>
      </div>
    </div>
  </div>
</template>