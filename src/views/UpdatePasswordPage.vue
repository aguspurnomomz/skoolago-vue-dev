<script>
import axios from 'axios'
import { 
  ExclamationCircleIcon, 
  CheckCircleIcon, 
  EyeIcon, 
  EyeSlashIcon 
} from '@heroicons/vue/24/outline'
import { supabase } from '@/lib/supabase'

import logoBrand from '@/assets/logo-new-version.png'
import updateIllustration from '@/assets/rest-password-bro.png'

const AFTER_UPDATE_PATH = '/'

export default {
  name: 'UpdatePasswordPage',

  components: {
    ExclamationCircleIcon,
    CheckCircleIcon,
    EyeIcon,
    EyeSlashIcon,
  },

  data() {
    return {
      AFTER_UPDATE_PATH,
      logoBrand,
      updateIllustration,
      newPassword: '',
      confirmPassword: '',
      showPassword: false,
      showConfirm: false,
      loading: false,
      error: null,
      done: false,
      notified: false,
      apiUrl: import.meta.env.VITE_API_URL,
    }
  },

  computed: {
    // Computed properties untuk validasi form
    passwordsMatch() {
      return this.newPassword === this.confirmPassword
    },
    showMismatch() {
      return this.confirmPassword.length > 0 && !this.passwordsMatch
    },
    canSubmit() {
      return (
        this.newPassword.length >= 6 &&
        this.confirmPassword.length > 0 &&
        this.passwordsMatch
      )
    },
  },

  methods: {
    clearError() {
      if (this.error) this.error = null
    },

    async handleUpdate() {
      if (!this.canSubmit) return
      this.loading = true
      this.error = null

      const { data, error: updateError } = await supabase.auth.updateUser({
        password: this.newPassword,
      })

      if (updateError) {
        this.error = 'Gagal memperbarui password: ' + updateError.message
        this.loading = false
        return
      }

      let emailSent = false
      try {
        let token = data?.session?.access_token

        if (!token) {
          const sessionRes = await supabase.auth.getSession()
          token =
            sessionRes.data.session?.access_token ||
            localStorage.getItem('token') ||
            localStorage.getItem('access_token') ||
            ''
        }

        if (token) {
          await axios.post(
            `${this.apiUrl}/api/auth/notify-password-changed`,
            {},
            {
              headers: { Authorization: `Bearer ${token}` },
            }
          )
          emailSent = true
        }
      } catch (err) {
        console.error('Gagal mengirim trigger email notifikasi:', err)
      }

      this.notified = emailSent
      await supabase.auth.signOut()
      this.done = true
      this.loading = false
    },
  },
}
</script>

<template>
  <div class="update-page">
    <div class="update-card">
      <!-- ====== PANEL KIRI ====== -->
      <aside class="aside">
        <img :src="logoBrand" alt="SkoolaGo" class="brand-logo" />

        <div class="illustration-wrapper">
          <img
            :src="updateIllustration"
            alt="Ilustrasi membuat password baru"
            class="illustration"
          />
        </div>

        <p class="tagline">
          Satu langkah lagi,<br />
          buat kata sandi baru untuk akun Anda
        </p>
      </aside>

      <!-- ====== PANEL KANAN ====== -->
      <div class="form-panel">
        <img
          :src="logoBrand"
          alt="SkoolaGo"
          class="brand-logo--mobile"
        />

        <div v-if="done" role="status" class="success-state">
          <span class="success-icon-wrapper">
            <CheckCircleIcon class="success-icon" aria-hidden="true" />
          </span>

          <h1 class="title">Kata sandi diperbarui</h1>
          <p class="subtitle">
            Kata sandi Anda berhasil diperbarui.
            <template v-if="notified">Email pemberitahuan telah dikirim.</template>
            Silakan masuk kembali dengan kata sandi terbaru.
          </p>

          <a :href="AFTER_UPDATE_PATH" class="submit-btn link-btn">
            Masuk sekarang
          </a>
        </div>

        <template v-else>
          <h1 class="title">Kata sandi baru</h1>
          <p class="subtitle">
            Masukkan kata sandi baru untuk akun Anda.
          </p>

          <!-- TAMPILAN ERROR -->
          <div v-if="error" role="alert" class="error-box">
            <ExclamationCircleIcon class="error-icon" aria-hidden="true" />
            <p class="error-text">{{ error }}</p>
          </div>

          <form @submit.prevent="handleUpdate" class="form">
            <div>
              <label for="new-password" class="sr-only">Kata sandi baru</label>
              <div class="input-wrapper">
                <input
                  id="new-password"
                  v-model="newPassword"
                  :type="showPassword ? 'text' : 'password'"
                  autocomplete="new-password"
                  minlength="6"
                  required
                  placeholder="Kata sandi baru"
                  aria-describedby="new-password-hint"
                  class="input input--with-action"
                  @input="clearError"
                />
                <button
                  type="button"
                  :aria-label="showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'"
                  :aria-pressed="showPassword"
                  class="eye-btn"
                  @click="showPassword = !showPassword"
                >
                  <EyeIcon v-if="showPassword" class="eye-icon" aria-hidden="true" />
                  <EyeSlashIcon v-else class="eye-icon" aria-hidden="true" />
                </button>
              </div>
              <p id="new-password-hint" class="hint-text">
                Minimal 6 karakter.
              </p>
            </div>

            <div>
              <label for="confirm-password" class="sr-only">Konfirmasi kata sandi baru</label>
              <div class="input-wrapper">
                <input
                  id="confirm-password"
                  v-model="confirmPassword"
                  :type="showConfirm ? 'text' : 'password'"
                  autocomplete="new-password"
                  required
                  placeholder="Konfirmasi kata sandi baru"
                  :aria-invalid="showMismatch"
                  aria-describedby="confirm-password-hint"
                  :class="['input', 'input--with-action', { 'input--error': showMismatch }]"
                  @input="clearError"
                />
                <button
                  type="button"
                  :aria-label="showConfirm ? 'Sembunyikan konfirmasi kata sandi' : 'Tampilkan konfirmasi kata sandi'"
                  :aria-pressed="showConfirm"
                  class="eye-btn"
                  @click="showConfirm = !showConfirm"
                >
                  <EyeIcon v-if="showConfirm" class="eye-icon" aria-hidden="true" />
                  <EyeSlashIcon v-else class="eye-icon" aria-hidden="true" />
                </button>
              </div>
              <p
                id="confirm-password-hint"
                aria-live="polite"
                class="mismatch-text"
              >
                {{ showMismatch ? 'Kata sandi tidak sama.' : '' }}
              </p>
            </div>

            <button
              type="submit"
              :disabled="loading || !canSubmit"
              class="submit-btn"
            >
              <template v-if="loading">
                <svg class="spinner" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" aria-hidden="true">
                  <circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" opacity="0.25" />
                  <path fill="currentColor" opacity="0.75" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Menyimpan...
              </template>
              <template v-else>Simpan kata sandi baru</template>
            </button>
          </form>
        </template>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* ========== PAGE ========== */
.update-page {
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
  .update-page {
    align-items: center;
    padding: 1.5rem;
  }
}

/* ========== CARD ========== */
.update-card {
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
  .update-card {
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
.input--error {
  border-color: #f87171 !important;
}
.input--error:focus {
  border-color: #ef4444 !important;
  box-shadow: 0 0 0 3px rgba(239, 68, 68, 0.2) !important;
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

.hint-text {
  margin-top: 0.5rem;
  font-size: 0.75rem;
  color: #6b7280;
}
.mismatch-text {
  margin-top: 0.5rem;
  min-height: 1rem;
  font-size: 0.75rem;
  color: #dc2626;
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

/* ========== SUCCESS STATE ========== */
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

/* Utility */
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