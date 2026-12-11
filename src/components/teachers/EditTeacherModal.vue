<script>
import { nextTick, Teleport } from 'vue'
import {
  PencilSquareIcon,
  XMarkIcon,
  XCircleIcon,
  ArrowPathIcon,
} from '@heroicons/vue/24/outline'
import api from '@/lib/api.ts'
import GenderToggle from '../GenderToggle.vue'

export default {
  name: 'EditTeacherModal',

  components: {
    Teleport,
    PencilSquareIcon,
    XMarkIcon,
    XCircleIcon,
    ArrowPathIcon,
    GenderToggle,
  },

  props: {
    open: { type: Boolean, default: false },
    teacher: { type: Object, default: null },
    schoolRoles: { type: Array, default: () => [] },
  },

  emits: ['close', 'updated'],

  data() {
    return {
      form: {
        nama_guru: '',
        nip: '',
        jenis_kelamin: '',
        no_whatsapp: '',
        role_in_school: 'teacher',
      },
      submitting: false,
      error: '',
    }
  },

  watch: {
    open: {
      async handler(isOpen) {
        if (isOpen && this.teacher) {
          this.form = {
            nama_guru: this.teacher.nama_guru || '',
            nip: this.teacher.nip_guru || '',
            jenis_kelamin: this.teacher.jenis_kelamin || '',
            no_whatsapp: this.teacher.no_whatsapp || '',
            role_in_school: this.teacher.role_in_school || 'teacher',
          }
          this.error = ''
          this.submitting = false
          await nextTick()
          this.$refs.nameInputRef?.focus()
        }
      },
    },
  },

  methods: {
    handleClose() {
      if (this.submitting) return
      this.$emit('close')
    },

    async handleSubmit() {
      if (!this.teacher) return
      if (!this.form.nama_guru.trim()) {
        this.error = 'Nama wajib diisi.'
        return
      }

      this.submitting = true
      this.error = ''

      try {
        await api.put(`/api/school-admin/teachers/${this.teacher.teacher_id}`, {
          nama_guru: this.form.nama_guru.trim(),
          nip: this.form.nip.trim(),
          jenis_kelamin: this.form.jenis_kelamin,
          no_whatsapp: this.form.no_whatsapp.trim(),
          role_in_school: this.form.role_in_school,
        })
        this.$emit('updated')
        this.$emit('close')
      } catch (err) {
        this.error =
          err.response?.data?.error ||
          err.message ||
          'Terjadi kesalahan saat menyimpan.'
      } finally {
        this.submitting = false
      }
    },
  },
}
</script>

<template>
  <Teleport to="body">
    <div
      v-if="open && teacher"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      @click.self="handleClose"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-teacher-title"
    >
      <div class="flex w-full max-w-md max-h-[90vh] flex-col overflow-hidden rounded-2xl bg-white shadow-xl">
        <div class="flex shrink-0 items-center justify-between border-b border-gray-200 px-6 py-4">
          <h3 id="edit-teacher-title" class="text-sm font-bold text-gray-800 flex items-center gap-2">
            <PencilSquareIcon class="w-4 h-4 text-blue-500" />
            Edit Data Guru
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

        <form @submit.prevent="handleSubmit" class="flex min-h-0 flex-1 flex-col" novalidate>
          <div class="flex-1 space-y-4 overflow-y-auto px-6 py-5">
            <div v-if="error" class="rounded-xl border border-red-200 bg-red-50 p-3 flex items-start gap-2">
              <XCircleIcon class="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
              <span class="text-[11px] text-red-800 font-medium">{{ error }}</span>
            </div>

            <div>
              <label class="block text-xs font-semibold text-gray-600 mb-1">Email (Tidak dapat diubah)</label>
              <input
                type="text"
                :value="teacher.email"
                disabled
                class="w-full rounded-xl border border-gray-300 bg-gray-100 px-3.5 py-2.5 text-sm outline-none text-gray-500 cursor-not-allowed"
              />
            </div>

            <div>
              <label for="edit-nama" class="block text-xs font-semibold text-gray-600 mb-1">Nama Lengkap *</label>
              <input
                id="edit-nama"
                ref="nameInputRef"
                v-model="form.nama_guru"
                type="text"
                class="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-green-500"
                required
              />
            </div>

            <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div class="min-w-0">
                <label for="edit-nip" class="block text-xs font-semibold text-gray-600 mb-1">NIP</label>
                <input
                  id="edit-nip"
                  v-model="form.nip"
                  type="text"
                  class="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-green-500 font-mono"
                />
              </div>
              <div class="min-w-0">
                <label for="edit-wa" class="block text-xs font-semibold text-gray-600 mb-1">No. WhatsApp</label>
                <input
                  id="edit-wa"
                  v-model="form.no_whatsapp"
                  type="tel"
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
                <label for="edit-role" class="block text-xs font-semibold text-gray-600 mb-1">Peran di Sekolah</label>
                <select
                  id="edit-role"
                  v-model="form.role_in_school"
                  class="h-[42px] w-full rounded-xl border border-gray-300 px-3.5 text-sm outline-none focus:border-green-500 bg-white"
                >
                  <option v-if="schoolRoles.length === 0" value="">Memuat peran...</option>
                  <option v-for="r in schoolRoles" :key="r.code" :value="r.code">{{ r.label }}</option>
                </select>
              </div>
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
              class="inline-flex items-center gap-2 rounded-xl bg-blue-500 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-600 disabled:opacity-50"
            >
              <ArrowPathIcon v-if="submitting" class="w-4 h-4 animate-spin" />
              {{ submitting ? 'Menyimpan...' : 'Simpan Perubahan' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </Teleport>
</template>