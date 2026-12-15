<script>
import { RouterLink } from 'vue-router'
import {
  EyeIcon,
  EyeSlashIcon,
  ExclamationCircleIcon,
} from '@heroicons/vue/24/outline'
import { supabase } from '@/lib/supabase'
import logoBrand from '@/assets/logo-new-version.png'
import adminIllustration from '@/assets/computer-login-bro.png'

const FORGOT_PASSWORD_PATH = '/forgot-password'

export default {
  name: 'AdminSchoolLoginPage',

  components: {
    RouterLink,
    EyeIcon,
    EyeSlashIcon,
    ExclamationCircleIcon,
  },

  data() {
    return {
      FORGOT_PASSWORD_PATH,
      logoBrand,
      adminIllustration,
      email: '',
      password: '',
      showPassword: false,
      loading: false,
      agreed: false,
      loginError: null,
    }
  },

  methods: {
    async handleEmailLogin() {
      if (!this.agreed) return
      this.loading = true
      this.loginError = null

      try {
        const { error } = await supabase.auth.signInWithPassword({
          email: this.email,
          password: this.password,
        })
        if (error) throw new Error(error.message)

        // Redirect ke dashboard setelah login sukses
        this.$router.push('/dashboard')
      } catch (err) {
        if (err.message === 'Invalid login credentials') {
          this.loginError = 'Email atau kata sandi salah. Silakan coba lagi.'
        } else {
          this.loginError = err.message || 'Terjadi kesalahan'
        }
      } finally {
        this.loading = false
      }
    },

    // Auto-clear error saat user mengetik
    onInput() {
      if (this.loginError) this.loginError = null
    },
  },
}
</script>

<template>
  <div class="login-page">
    <!-- PERBAIKAN: CrispChat di-import dan digunakan -->
    <!-- <CrispChat /> -->

    <div class="login-card">
      <!-- ====== PANEL KIRI ====== -->
      <aside class="aside">
        <img :src="logoBrand" alt="SkoolaGo" class="brand-logo" />

        <div class="illustration-wrapper">
          <img
            :src="adminIllustration"
            alt="Ilustrasi admin sekolah mengelola data"
            class="illustration"
          />
        </div>

        <p class="tagline">
          Kelola data sekolah jadi<br />
          lebih mudah dan terpusat
        </p>
      </aside>

      <!-- ====== PANEL KANAN: form login ====== -->
      <div class="form-panel">
        <!-- Logo mobile -->
        <img
          :src="logoBrand"
          alt="SkoolaGo"
          class="brand-logo brand-logo--mobile"
        />

        <div class="badge">
          <span>Portal Pendidikan Sekolah</span>
        </div>

        <h1 class="title">Masuk</h1>
        <p class="subtitle">
          Gunakan email admin yang diberikan oleh administrator sistem.
        </p>

        <div v-if="loginError" role="alert" class="error-box">
          <ExclamationCircleIcon class="error-icon" aria-hidden="true" />
          <p class="error-text">{{ loginError }}</p>
        </div>

        <form @submit.prevent="handleEmailLogin" class="form" novalidate>
          <div>
            <label for="admin-email" class="sr-only">Email</label>
            <input
              id="admin-email"
              v-model="email"
              type="email"
              inputmode="email"
              autocomplete="username"
              required
              placeholder="nama@sekolah.sch.id"
              class="input"
              @input="onInput"
            />
          </div>

          <div>
            <label for="admin-password" class="sr-only">Password</label>
            <div class="input-wrapper">
              <input
                id="admin-password"
                v-model="password"
                :type="showPassword ? 'text' : 'password'"
                autocomplete="current-password"
                required
                placeholder="Kata sandi"
                class="input input--with-action"
                @input="onInput"
              />
              <button
                type="button"
                :aria-label="showPassword ? 'Sembunyikan password' : 'Tampilkan password'"
                :aria-pressed="showPassword"
                class="eye-btn"
                @click="showPassword = !showPassword"
              >
                <EyeIcon v-if="showPassword" class="eye-icon" aria-hidden="true" />
                <EyeSlashIcon v-else class="eye-icon" aria-hidden="true" />
              </button>
            </div>

            <div class="forgot-row">
              <RouterLink :to="FORGOT_PASSWORD_PATH" class="forgot-link">
                Lupa kata sandi?
              </RouterLink>
            </div>
          </div>

          <div class="terms-row">
            <input
              id="terms-checkbox-admin"
              v-model="agreed"
              type="checkbox"
              class="checkbox"
            />
            <label for="terms-checkbox-admin" class="terms-label">
              Saya telah membaca dan menyetujui
              <RouterLink to="/terms" rel="noopener noreferrer" class="terms-link" @click.stop>
                Syarat &amp; Ketentuan
              </RouterLink>,
              dan
              <RouterLink to="/privacy" rel="noopener noreferrer" class="terms-link" @click.stop>
                Kebijakan Privasi
              </RouterLink>
              SkoolaGo
            </label>
          </div>

          <button
            type="submit"
            :disabled="!agreed || loading"
            class="submit-btn"
          >
            <template v-if="loading">
              <svg
                class="spinner"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <circle
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  stroke-width="4"
                  opacity="0.25"
                />
                <path
                  fill="currentColor"
                  opacity="0.75"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                />
              </svg>
              Memproses...
            </template>
            <template v-else>Masuk ke Portal Admin</template>
          </button>
        </form>

        <div class="info-divider">
          <p class="info-text">
            Tidak punya akses? Hubungi administrator sistem.
          </p>
        </div>

        <div class="back-row">
          <RouterLink to="/pilih-portal" class="back-link">← Kembali</RouterLink>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.login-page {
  display: flex;
  min-height: 100vh;
  align-items: flex-start;
  justify-content: center;
  padding: 0.75rem;
  background-color: #f8fafc;
  background-image:
    radial-gradient(ellipse at 0% 0%, rgba(125, 211, 167, 0.25), transparent 50%),
    radial-gradient(ellipse at 100% 100%, rgba(15, 76, 54, 0.12), transparent 45%);
  font-family: system-ui, sans-serif;
}
@media (min-width: 640px) {
  .login-page {
    align-items: center;
    padding: 1.5rem;
  }
}

.login-card {
  margin: auto 0;
  display: grid;
  width: 100%;
  max-width: 1040px;
  overflow: hidden;
  border-radius: 28px;
  border: 1px solid #e5e7eb;
  background: #ffffff;
  box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.1);
}
@media (min-width: 768px) {
  .login-card {
    min-height: 620px;
    grid-template-columns: 1.05fr 1fr;
  }
}

.aside {
  display: none;
  flex-direction: column;
  padding: 2.5rem;
  background: linear-gradient(to bottom, rgba(16, 185, 129, 0.1), rgba(16, 185, 129, 0.05), transparent);
}
@media (min-width: 768px) {
  .aside {
    display: flex;
  }
}

.brand-logo {
  height: 2.5rem;
  width: auto;
  align-self: flex-start;
  object-fit: contain;
}

.illustration-wrapper {
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  padding: 1.5rem 0;
}
.illustration {
  max-height: 300px;
  width: 100%;
  max-width: 380px;
  object-fit: contain;
}

.tagline {
  text-align: center;
  font-size: 1.125rem;
  font-weight: 600;
  line-height: 1.35;
  color: #111827;
  margin: 0;
}

.form-panel {
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding: 2rem 1.5rem;
}
@media (min-width: 640px) {
  .form-panel {
    padding: 3rem;
  }
}

.brand-logo--mobile {
  margin-bottom: 1.5rem;
  height: 2.25rem;
}
@media (min-width: 768px) {
  .brand-logo--mobile {
    display: none;
  }
}

.badge {
  display: inline-flex;
  align-items: center;
  align-self: flex-start;
  border-radius: 9999px;
  background: rgba(16, 185, 129, 0.1);
  padding: 0.25rem 0.75rem;
  margin-bottom: 1rem;
}
.badge span {
  font-size: 10px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: #059669;
}
@media (min-width: 640px) {
  .badge span {
    font-size: 0.75rem;
  }
}

.title {
  font-size: 1.875rem;
  font-weight: 700;
  letter-spacing: -0.025em;
  color: #111827;
  margin: 0;
}
@media (min-width: 640px) {
  .title {
    font-size: 2.25rem;
  }
}
.subtitle {
  margin: 0.5rem 0 1.5rem;
  font-size: 0.75rem;
  color: #6b7280;
}
@media (min-width: 640px) {
  .subtitle {
    font-size: 0.875rem;
  }
}

.error-box {
  display: flex;
  align-items: flex-start;
  gap: 0.5rem;
  margin-bottom: 1rem;
  padding: 0.625rem 0.75rem;
  border-radius: 0.75rem;
  border: 1px solid #fecaca;
  background: #fef2f2;
}
.error-icon {
  margin-top: 2px;
  width: 1rem;
  height: 1rem;
  flex-shrink: 0;
  color: #ef4444;
}
.error-text {
  font-size: 0.75rem;
  line-height: 1.6;
  color: #dc2626;
  margin: 0;
}
@media (min-width: 640px) {
  .error-text {
    font-size: 0.875rem;
  }
}

.form {
  display: flex;
  flex-direction: column;
  gap: 0.875rem;
}

.input {
  height: 3rem;
  width: 100%;
  border-radius: 0.75rem;
  border: 1px solid #e5e7eb;
  background: #ffffff;
  padding: 0 1rem;
  font-size: 0.875rem;
  color: #111827;
  transition: all 0.15s;
  box-sizing: border-box;
}
.input::placeholder {
  color: #9ca3af;
}
.input:focus {
  outline: none;
  border-color: #10b981;
  box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.2);
}
.input--with-action {
  padding-right: 3rem;
}

.input-wrapper {
  position: relative;
}
.eye-btn {
  position: absolute;
  top: 0;
  bottom: 0;
  right: 0;
  display: flex;
  width: 3rem;
  align-items: center;
  justify-content: center;
  border-radius: 0 0.75rem 0.75rem 0;
  border: none;
  background: transparent;
  color: #6b7280;
  cursor: pointer;
  transition: color 0.15s;
}
.eye-btn:hover {
  color: #059669;
}
.eye-btn:focus-visible {
  outline: none;
  box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.4);
}
.eye-icon {
  width: 1.25rem;
  height: 1.25rem;
}

.forgot-row {
  margin-top: 0.5rem;
  display: flex;
  justify-content: flex-end;
}
.forgot-link {
  font-size: 0.75rem;
  font-weight: 500;
  color: #059669;
  text-decoration: none;
}
.forgot-link:hover {
  text-decoration: underline;
}

.terms-row {
  display: flex;
  align-items: flex-start;
  gap: 0.5rem;
  padding-top: 0.25rem;
}
.checkbox {
  margin-top: 2px;
  height: 1rem;
  width: 1rem;
  flex-shrink: 0;
  cursor: pointer;
  accent-color: #059669;
}
.terms-label {
  cursor: pointer;
  user-select: none;
  font-size: 11px;
  line-height: 1.6;
  color: #6b7280;
}
@media (min-width: 640px) {
  .terms-label {
    font-size: 0.75rem;
  }
}
.terms-link {
  font-weight: 500;
  color: #059669;
  text-decoration: none;
}
.terms-link:hover {
  text-decoration: underline;
}

.submit-btn {
  display: flex;
  height: 3rem;
  width: 100%;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  border-radius: 0.75rem;
  border: none;
  background: #10b981;
  color: #ffffff;
  font-size: 0.875rem;
  font-weight: 600;
  box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05);
  cursor: pointer;
  transition: filter 0.15s;
}
.submit-btn:hover:not(:disabled) {
  filter: brightness(1.1);
}
.submit-btn:focus-visible {
  outline: none;
  box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.6);
}
.submit-btn:disabled {
  cursor: not-allowed;
  opacity: 0.5;
}

.spinner {
  width: 1rem;
  height: 1rem;
  animation: spin 0.8s linear infinite;
}
@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.info-divider {
  margin-top: 1.5rem;
  padding-top: 1rem;
  border-top: 1px solid #e5e7eb;
}
.info-text {
  text-align: center;
  font-size: 11px;
  line-height: 1.6;
  color: #6b7280;
  margin: 0;
}
@media (min-width: 640px) {
  .info-text {
    font-size: 0.75rem;
  }
}

.back-row {
  margin-top: 1rem;
  text-align: center;
}
.back-link {
  font-size: 0.75rem;
  color: #6b7280;
  text-decoration: none;
  transition: color 0.15s;
}
.back-link:hover {
  color: #059669;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}
</style>