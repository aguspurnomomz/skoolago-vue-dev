<script>
import { RouterLink } from 'vue-router'
import { 
  ArrowLeftIcon, 
  CheckCircleIcon, 
  ExclamationCircleIcon 
} from '@heroicons/vue/24/outline'
import { supabase } from '@/lib/supabase'

import logoBrand from '@/assets/logo-new-version.png'
import forgotIllustration from '@/assets/binary-code-bro.png'

const BACK_PATH = '/login'

export default {
  name: 'ForgotPasswordPage',

  components: {
    RouterLink,
    ArrowLeftIcon,
    CheckCircleIcon,
    ExclamationCircleIcon,
  },

  data() {
    return {
      BACK_PATH,
      logoBrand,
      forgotIllustration,
      email: '',
      loading: false,
      sent: false,
      error: null,
    }
  },

  methods: {
    async handleResetRequest() {
      this.loading = true
      this.error = null

      try {
        const { error: resetError } = await supabase.auth.resetPasswordForEmail(this.email, {
          redirectTo: `${window.location.origin}/update-password`,
        })
        if (resetError) throw new Error(resetError.message)
        this.sent = true
      } catch (err) {
        this.error = 'Gagal mengirim email: ' + (err.message || 'Terjadi kesalahan')
      } finally {
        this.loading = false
      }
    },

    onInput() {
      if (this.error) this.error = null
    },

    resendEmail() {
      this.sent = false
      this.error = null
    },
  },
}
</script>

<template>
  <div class="forgot-page">
    <div class="forgot-card">
      <!-- ====== PANEL KIRI ====== -->
      <aside class="aside">
        <img :src="logoBrand" alt="SkoolaGo" class="brand-logo" />

        <div class="illustration-wrapper">
          <img
            :src="forgotIllustration"
            alt="Ilustrasi pemulihan akun"
            class="illustration"
          />
        </div>

        <p class="tagline">
          Lupa kata sandi?<br />
          kami bantu pulihkan akun Anda
        </p>
      </aside>

      <!-- ====== PANEL KANAN ====== -->
      <div class="form-panel">
        <!-- Logo mobile -->
        <img
          :src="logoBrand"
          alt="SkoolaGo"
          class="brand-logo--mobile"
        />

        <div v-if="sent" role="status" class="success-state">
          <span class="success-icon-wrapper">
            <CheckCircleIcon class="success-icon" aria-hidden="true" />
          </span>

          <h1 class="title">Cek email Anda</h1>
          <p class="subtitle">
            Tautan pemulihan kata sandi telah dikirim ke
            <span class="email-bold">{{ email }}</span>. Silakan cek kotak masuk
            dan folder spam pada email Anda.
          </p>

          <RouterLink :to="BACK_PATH" class="submit-btn link-btn">
            Kembali ke halaman masuk
          </RouterLink>

          <p class="resend-text">
            Tidak menerima email?
            <button
              type="button"
              class="resend-link"
              @click="resendEmail"
            >
              Kirim ulang
            </button>
          </p>
        </div>

        <!-- STATE: FORM -->
        <template v-else>
          <h1 class="title">Lupa kata sandi?</h1>
          <p class="subtitle">
            Masukkan email yang terhubung dengan akun Anda untuk menerima tautan pemulihan kata sandi.
          </p>

          <!-- TAMPILAN ERROR -->
          <div v-if="error" role="alert" class="error-box">
            <ExclamationCircleIcon class="error-icon" aria-hidden="true" />
            <p class="error-text">{{ error }}</p>
          </div>

          <form @submit.prevent="handleResetRequest" class="form">
            <div>
              <label for="forgot-email" class="sr-only">Email</label>
              <input
                id="forgot-email"
                v-model="email"
                type="email"
                inputmode="email"
                autocomplete="email"
                required
                placeholder="nama@sekolah.id"
                class="input"
                @input="onInput"
              />
            </div>
            <p class="hint-text">
              Anda akan menerima link tautan untuk membuat kata sandi baru.
            </p>

            <button
              type="submit"
              :disabled="loading"
              class="submit-btn"
            >
              <template v-if="loading">
                <svg class="spinner" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" aria-hidden="true">
                  <circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" opacity="0.25" />
                  <path fill="currentColor" opacity="0.75" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Mengirim...
              </template>
              <template v-else>Kirim Tautan Pemulihan</template>
            </button>
          </form>

          <!-- Back Link -->
          <div class="back-row">
            <RouterLink :to="BACK_PATH" class="back-link">
              <ArrowLeftIcon class="back-icon" aria-hidden="true" />
              Kembali ke portal login
            </RouterLink>
          </div>
        </template>
      </div>
    </div>
  </div>
</template>

<style scoped>
.forgot-page {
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
  .forgot-page {
    align-items: center;
    padding: 1.5rem;
  }
}

/* ========== CARD ========== */
.forgot-card {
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
  .forgot-card {
    min-height: 540px;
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
  max-height: 280px;
  width: 100%;
  max-width: 360px;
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
    padding: 3rem;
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
  margin: 0.5rem 0 1.5rem;
  font-size: 0.75rem;
  line-height: 1.6;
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

.hint-text {
  margin-top: -0.25rem;
  margin-bottom: 0.5rem;
  font-size: 0.75rem;
  line-height: 1.6;
  color: #6b7280;
}
@media (min-width: 640px) {
  .hint-text {
    font-size: 0.875rem;
  }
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
  text-decoration: none;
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
.link-btn {
  display: flex;
  margin-top: 1.5rem;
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

.success-state {
  display: flex;
  flex-direction: column;
}
.success-icon-wrapper {
  display: flex;
  height: 3.5rem;
  width: 3.5rem;
  align-items: center;
  justify-content: center;
  border-radius: 9999px;
  background: rgba(16, 185, 129, 0.1);
  color: #10b981;
  margin-bottom: 0.5rem;
}
.success-icon {
  width: 2rem;
  height: 2rem;
}
.email-bold {
  font-weight: 600;
  color: #111827;
}
.resend-text {
  margin-top: 1.25rem;
  text-align: center;
  font-size: 0.75rem;
  color: #6b7280;
}
.resend-link {
  font-weight: 600;
  color: #10b981;
  background: transparent;
  border: none;
  cursor: pointer;
  padding: 0;
  font-size: inherit;
  font-family: inherit;
}
.resend-link:hover {
  text-decoration: underline;
}

.back-row {
  margin-top: 1.5rem;
  border-top: 1px solid #e5e7eb;
  padding-top: 1rem;
  text-align: center;
}
.back-link {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  font-size: 0.75rem;
  font-weight: 500;
  color: #6b7280;
  text-decoration: none;
  transition: color 0.15s;
}
.back-link:hover {
  color: #10b981;
}
.back-icon {
  width: 0.875rem;
  height: 0.875rem;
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