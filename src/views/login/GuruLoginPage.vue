<script>
import { RouterLink } from 'vue-router'
import {
  EyeIcon,
  EyeSlashIcon,
  ExclamationCircleIcon,
} from '@heroicons/vue/24/outline'
import { supabase } from '@/lib/supabase'
// import CrispChat from '@/components/CrispChat.vue' // Sesuaikan path jika CrispChat sudah siap

import logoBrand from '@/assets/logo-new-version.png'
import guruIllustration from '@/assets/computer-login-bro.png'

const FORGOT_PASSWORD_PATH = '/forgot-password'

export default {
  name: 'GuruLoginPage',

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
      guruIllustration,
      email: '',
      password: '',
      showPassword: false,
      loading: false,
      agreed: false,
      loginError: null,
    }
  },

  methods: {
    clearError() {
      if (this.loginError) this.loginError = null
    },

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
        // Redirect ditangani oleh App.vue via onAuthStateChange dan check-role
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

    async handleGoogleLogin() {
      if (!this.agreed) return
      this.loginError = null

      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/`,
          queryParams: {
            access_type: 'offline',
            prompt: 'consent',
          },
        },
      })

      if (error) {
        this.loginError = 'Gagal login dengan Google: ' + error.message
      }
    },
  },
}
</script>

<template>
  <div class="login-page">
    <!-- <CrispChat /> -->

    <div class="login-card">
      <!-- ====== PANEL KIRI ====== -->
      <aside class="aside">
        <img :src="logoBrand" alt="SkoolaGo" class="brand-logo" />

        <div class="illustration-wrapper">
          <img
            :src="guruIllustration"
            alt="Ilustrasi guru sedang mengajar"
            class="illustration"
          />
        </div>

        <p class="tagline">
          Guru lebih fokus mengajar,<br />
          administrasi jadi lebih ringan
        </p>
      </aside>

      <!-- ====== PANEL KANAN ====== -->
      <div class="form-panel">
        <img :src="logoBrand" alt="SkoolaGo" class="brand-logo--mobile" />

        <h1 class="title">Portal Guru</h1>
        <p class="subtitle">
          Selamat datang di Portal Guru. Silakan masuk untuk melanjutkan.
        </p>

        <!-- ====== ERROR LOGIN ====== -->
        <div v-if="loginError" role="alert" class="error-box">
          <ExclamationCircleIcon class="error-icon" aria-hidden="true" />
          <p class="error-text">{{ loginError }}</p>
        </div>

        <!-- Form email + password -->
        <form @submit.prevent="handleEmailLogin" class="form" novalidate>
          <div>
            <label for="guru-email" class="sr-only">Email</label>
            <input
              id="guru-email"
              v-model="email"
              type="email"
              inputmode="email"
              autocomplete="username"
              required
              placeholder="nama@gmail.com"
              class="input"
              @input="clearError"
            />
          </div>

          <div>
            <label for="guru-password" class="sr-only">Kata Sandi</label>
            <div class="input-wrapper">
              <input
                id="guru-password"
                v-model="password"
                :type="showPassword ? 'text' : 'password'"
                autocomplete="current-password"
                required
                placeholder="Kata sandi"
                class="input input--with-action"
                @input="clearError"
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

          <!-- T&C Checkbox -->
          <div class="terms-row">
            <input
              id="terms-checkbox-guru"
              v-model="agreed"
              type="checkbox"
              class="checkbox"
            />
            <label for="terms-checkbox-guru" class="terms-label">
              Saya telah membaca dan menyetujui
              <RouterLink to="/terms" class="terms-link" @click.stop>Syarat &amp; Ketentuan</RouterLink>,
              <RouterLink to="/privacy" class="terms-link" @click.stop>Kebijakan Privasi</RouterLink>,
              dan
              <RouterLink to="/disclaimer" class="terms-link" @click.stop>Disclaimer</RouterLink>
              TeachPartner.
            </label>
          </div>

          <button
            type="submit"
            :disabled="!agreed || loading"
            class="submit-btn"
          >
            <template v-if="loading">
              <svg class="spinner" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" opacity="0.25" />
                <path fill="currentColor" opacity="0.75" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              Memproses...
            </template>
            <template v-else>Masuk</template>
          </button>
        </form>

        <!-- Divider -->
        <div class="divider">
          <span>atau</span>
        </div>

        <!-- Google OAuth Button -->
        <button
          type="button"
          :disabled="!agreed"
          class="google-btn"
          @click="handleGoogleLogin"
        >
          <svg viewBox="0 0 24 24" class="google-icon" aria-hidden="true">
            <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47a5.54 5.54 0 0 1-2.4 3.63v3h3.88c2.27-2.09 3.54-5.17 3.54-8.87z" />
            <path fill="#34A853" d="M12 24c3.24 0 5.96-1.07 7.95-2.91l-3.88-3c-1.08.72-2.45 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.96H1.26v3.09A12 12 0 0 0 12 24z" />
            <path fill="#FBBC05" d="M5.27 14.28A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.37-2.28V6.63H1.26A12 12 0 0 0 0 12c0 1.94.46 3.77 1.26 5.37l4.01-3.09z" />
            <path fill="#EA4335" d="M12 4.75c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.26 6.63l4.01 3.09C6.22 6.86 8.87 4.75 12 4.75z" />
          </svg>
          Masuk dengan Google
        </button>

        <div class="back-row">
          <RouterLink to="/pilih-portal" class="back-link">
            ← Kembali
          </RouterLink>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* ========== PAGE ========== */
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

/* ========== CARD ========== */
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
    min-height: 660px;
    grid-template-columns: 1.05fr 1fr;
  }
}

/* ========== PANEL KIRI ========== */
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

/* ========== PANEL KANAN ========== */
.form-panel {
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding: 2rem 1.5rem;
}
@media (min-width: 640px) {
  .form-panel {
    padding: 2.5rem 3rem;
  }
}

.brand-logo--mobile {
  margin-bottom: 1.5rem;
  height: 2.25rem;
  align-self: flex-start;
  object-fit: contain;
}
@media (min-width: 768px) {
  .brand-logo--mobile {
    display: none;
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
  margin: 0.5rem 0 1.25rem;
  font-size: 0.75rem;
  color: #6b7280;
}
@media (min-width: 640px) {
  .subtitle {
    font-size: 0.875rem;
  }
}

/* ========== ERROR ========== */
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

/* ========== FORM ========== */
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

/* ========== TERMS ========== */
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

/* ========== SUBMIT ========== */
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

/* ========== DIVIDER & GOOGLE ========== */
.divider {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin: 1rem 0;
  font-size: 0.75rem;
  color: #9ca3af;
}
.divider::before,
.divider::after {
  content: '';
  flex: 1;
  height: 1px;
  background-color: #e5e7eb;
}

.google-btn {
  display: flex;
  height: 3rem;
  width: 100%;
  align-items: center;
  justify-content: center;
  gap: 0.75rem;
  border-radius: 0.75rem;
  border: 1px solid #e5e7eb;
  background: #ffffff;
  color: #111827;
  font-size: 0.875rem;
  font-weight: 500;
  cursor: pointer;
  transition: background-color 0.15s;
}
.google-btn:hover:not(:disabled) {
  background-color: #f9fafb;
}
.google-btn:focus-visible {
  outline: none;
  box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.4);
}
.google-btn:disabled {
  cursor: not-allowed;
  opacity: 0.5;
}
.google-icon {
  width: 1.25rem;
  height: 1.25rem;
}

/* ========== FOOTER ========== */
.back-row {
  margin-top: 1.5rem;
  border-top: 1px solid #e5e7eb;
  padding-top: 1rem;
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