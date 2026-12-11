<script>
import { nextTick, Teleport } from 'vue'
import {
  UserPlusIcon,
  XMarkIcon,
  XCircleIcon,
  ArrowPathIcon,
} from '@heroicons/vue/24/outline'
import GenderToggle from '../GenderToggle.vue'

const createEmptyForm = () => ({
  full_name: '',
  email: '',
  password: '',
  nip: '',
  jenis_kelamin: '',
  no_whatsapp: '',
  role_in_school: 'teacher',
  notes: '',
})

export default {
  name: 'AddTeacherModal',

  components: {
    Teleport,
    UserPlusIcon,
    XMarkIcon,
    XCircleIcon,
    ArrowPathIcon,
    GenderToggle,
  },

  props: {
    open: { type: Boolean, default: false },
    schoolRoles: { type: Array, default: () => [] },
  },

  emits: ['close', 'created'],

  data() {
    return {
      form: createEmptyForm(),
      submitting: false,
      error: '',
      tempPasswordInfo: null,
    }
  },

  watch: {
    open: {
      async handler(isOpen) {
        if (!isOpen) return

        this.form = createEmptyForm()
        this.error = ''
        this.tempPasswordInfo = null
        this.submitting = false

        if (this.schoolRoles.length > 0) {
          this.form.role_in_school = this.schoolRoles[0].code
        }

        await nextTick()
        this.$refs.nameInputRef?.focus()
      },
    },
  },

  methods: {
    handleClose() {
      if (this.submitting) return
      this.tempPasswordInfo = null
      this.$emit('close')
    },

    validate() {
      if (!this.form.full_name.trim() || !this.form.email.trim()) {
        return 'Nama dan email wajib diisi.'
      }
      if (!this.form.password || this.form.password.length < 6) {
        return 'Password wajib diisi, minimal 6 karakter.'
      }
      return null
    },

    generatePassword() {
      const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789'
      let pwd = ''
      for (let i = 0; i < 10; i++) {
        pwd += chars.charAt(Math.floor(Math.random() * chars.length))
      }
      this.form.password = pwd
    },

    async handleSubmit() {
      const err = this.validate()
      if (err) {
        this.error = err
        return
      }

      this.submitting = true
      this.error = ''

      try {
        const api = (await import('@/lib/api.ts')).default
        const res = await api.post('/api/school-admin/teachers', {
          email: this.form.email.trim().toLowerCase(),
          full_name: this.form.full_name.trim(),
          password: this.form.password,
          nip: this.form.nip.trim(),
          jenis_kelamin: this.form.jenis_kelamin,
          no_whatsapp: this.form.no_whatsapp.trim(),
          role_in_school: this.form.role_in_school,
          notes: this.form.notes.trim(),
        })

        if (res.data?.is_new_user === false) {
          this.$emit('created', {
            type: 'existing_account',
            message: 'Guru sudah punya akun. Berhasil ditambahkan ke sekolah tanpa akun baru.',
          })
          this.$emit('close')
          return
        }

        if (res.data?.password) {
          this.tempPasswordInfo = {
            email: res.data.email,
            password: res.data.password,
          }
          this.$emit('created', {
            type: 'new_account',
            message: 'Guru berhasil ditambahkan. Salin password untuk diberikan ke guru.',
          })
      
        } else {
          this.$emit('created', {
            type: 'success',
            message: 'Guru berhasil ditambahkan ke sekolah.',
          })
          this.$emit('close')
        }
      } catch (err) {
        this.error =
          err.response?.data?.error ||
          err.message ||
          'Terjadi kesalahan saat menyimpan.'
      } finally {
        this.submitting = false
      }
    },

    async copyCredentials() {
      if (!this.tempPasswordInfo) return
      const text = `Halo! Akun SkoolaGo Anda sudah dibuat.\n\nEmail: ${this.tempPasswordInfo.email}\nPassword: ${this.tempPasswordInfo.password}\n\nSilakan login dan ganti password setelah masuk pertama kali.`
      try {
        await navigator.clipboard.writeText(text)
        this.$emit('created', { type: 'copy_success', message: 'Data login tersalin ke clipboard!' })
      } catch {
        this.$emit('created', { type: 'copy_error', message: 'Gagal menyalin. Silakan salin manual.' })
      }
    },

    finishWithTempPassword() {
      this.tempPasswordInfo = null
      this.$emit('close')
    },
  },
}
</script>

<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      @click.self="handleClose"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-teacher-title"
    >
      <div class="flex w-full max-w-md max-h-[90vh] flex-col overflow-hidden rounded-2xl bg-white shadow-xl">
        <div class="flex shrink-0 items-center justify-between border-b border-gray-200 px-6 py-4">
          <h3 id="add-teacher-title" class="text-sm font-bold text-gray-800 flex items-center gap-2">
            <UserPlusIcon class="w-4 h-4 text-green-600" />
            Tambah Guru Baru
          </h3>
          <button
            type="button"
            @click="handleClose"
            :disabled="submitting"
            class="text-gray-400 hover:text-gray-600 disabled:opacity-40"
            aria-label="Tutup"
          >
            <XMarkIcon class="w-5 h-5" />
          </button>
        </div>

        <!-- Temp password view -->
        <div v-if="tempPasswordInfo" class="flex-1 space-y-3 overflow-y-auto px-6 py-5">
          <div class="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
            <p class="text-xs font-bold text-emerald-900 mb-2">✅ Guru Berhasil Ditambahkan</p>
            <p class="text-[11px] text-emerald-800 mb-3">
              Salin data login berikut dan kirim ke guru. Password ini hanya tampil <strong>sekali</strong>.
            </p>
            <div class="bg-white rounded-lg p-3 border border-emerald-300 font-mono text-sm">
              <div class="text-[10px] text-gray-500 mb-1">Email:</div>
              <div class="mb-2 select-all break-all">{{ tempPasswordInfo.email }}</div>
              <div class="text-[10px] text-gray-500 mb-1">Password:</div>
              <div class="select-all font-bold text-green-600 break-all">{{ tempPasswordInfo.password }}</div>
            </div>
          </div>
          <button
            type="button"
            @click="copyCredentials"
            class="w-full rounded-xl bg-blue-500 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-600"
          >
            📋 Copy Email &amp; Password
          </button>
          <button
            type="button"
            @click="finishWithTempPassword"
            class="w-full rounded-xl bg-green-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-green-700"
          >
            Selesai
          </button>
        </div>

        <!-- Form view -->
        <form v-else @submit.prevent="handleSubmit" class="flex min-h-0 flex-1 flex-col" novalidate>
          <div class="flex-1 space-y-4 overflow-y-auto px-6 py-5">
            <div v-if="error" class="rounded-xl border border-red-200 bg-red-50 p-3 flex items-start gap-2">
              <XCircleIcon class="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
              <span class="text-[11px] text-red-800 font-medium">{{ error }}</span>
            </div>

            <div>
              <label for="add-full-name" class="block text-xs font-semibold text-gray-600 mb-1">Nama Lengkap *</label>
              <input
                id="add-full-name"
                ref="nameInputRef"
                v-model="form.full_name"
                type="text"
                placeholder="Contoh: Nama Guru"
                class="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-green-500"
                required
              />
            </div>

            <div>
              <label for="add-email" class="block text-xs font-semibold text-gray-600 mb-1">Email *</label>
              <input
                id="add-email"
                v-model="form.email"
                type="email"
                placeholder="guru@email.com"
                class="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-green-500"
                required
              />
              <p class="text-[10px] text-gray-500 mt-1">Email akan dipakai untuk login.</p>
            </div>

            <div>
              <label for="add-password" class="block text-xs font-semibold text-gray-600 mb-1">Password Awal *</label>
              <div class="flex gap-2">
                <input
                  id="add-password"
                  v-model="form.password"
                  type="text"
                  placeholder="Minimal 6 karakter"
                  minlength="6"
                  class="min-w-0 flex-1 rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-green-500 font-mono"
                  required
                />
                <button
                  type="button"
                  @click="generatePassword"
                  class="shrink-0 rounded-xl border border-gray-300 bg-white px-3 py-2.5 text-xs font-semibold text-gray-600 hover:bg-gray-50 whitespace-nowrap"
                >
                  Generate
                </button>
              </div>
            </div>

            <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div class="min-w-0">
                <label for="add-nip" class="block text-xs font-semibold text-gray-600 mb-1">NIP</label>
                <input
                  id="add-nip"
                  v-model="form.nip"
                  type="text"
                  placeholder="Opsional"
                  class="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-green-500 font-mono"
                />
              </div>
              <div class="min-w-0">
                <label for="add-wa" class="block text-xs font-semibold text-gray-600 mb-1">No. WhatsApp</label>
                <input
                  id="add-wa"
                  v-model="form.no_whatsapp"
                  type="tel"
                  placeholder="08123456789"
                  class="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-green-500 font-mono"
                />
              </div>
            </div>

            <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div class="min-w-0">
                <label class="block text-xs font-semibold text-gray-600 mb-1">Jenis Kelamin</label>
                <GenderToggle v-model="form.jenis_kelamin" />
              </div>
              <div class="min-w-0">
                <label for="add-role" class="block text-xs font-semibold text-gray-600 mb-1">Peran di Sekolah</label>
                <select
                  id="add-role"
                  v-model="form.role_in_school"
                  class="h-[42px] w-full rounded-xl border border-gray-300 px-3.5 text-sm outline-none focus:border-green-500 bg-white"
                >
                  <option v-if="schoolRoles.length === 0" value="">Memuat peran...</option>
                  <option v-for="r in schoolRoles" :key="r.code" :value="r.code">{{ r.label }}</option>
                </select>
              </div>
            </div>

            <div>
              <label for="add-notes" class="block text-xs font-semibold text-gray-600 mb-1">Catatan</label>
              <textarea
                id="add-notes"
                v-model="form.notes"
                rows="2"
                placeholder="Catatan tambahan (opsional)"
                class="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-green-500 resize-none"
              ></textarea>
            </div>
          </div>

          <div class="flex shrink-0 justify-end gap-3 border-t border-gray-200 bg-white px-6 py-4">
            <button
              type="button"
              @click="handleClose"
              :disabled="submitting"
              class="rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-xs font-semibold text-gray-600 hover:bg-gray-50 disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="submit"
              :disabled="submitting"
              class="inline-flex items-center gap-2 rounded-xl bg-green-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-green-700 disabled:opacity-50"
            >
              <ArrowPathIcon v-if="submitting" class="w-4 h-4 animate-spin" />
              {{ submitting ? 'Menyimpan...' : 'Simpan Guru' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </Teleport>
</template>