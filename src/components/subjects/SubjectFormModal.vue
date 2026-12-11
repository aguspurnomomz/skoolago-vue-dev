<script>
import { nextTick, Teleport } from 'vue'
import {
  BookOpenIcon,
  XMarkIcon,
  XCircleIcon,
  ArrowPathIcon,
} from '@heroicons/vue/24/outline'
import api from '@/lib/api'

const createEmptyForm = () => ({
  name: '',
  code: '',
  description: '',
  category: 'wajib',
})

export default {
  name: 'SubjectFormModal',

  components: {
    Teleport,
    BookOpenIcon,
    XMarkIcon,
    XCircleIcon,
    ArrowPathIcon,
  },

  props: {
    open: { type: Boolean, default: false },
    subject: { type: Object, default: null }, 
  },

  emits: ['close', 'saved'],

  data() {
    return {
      form: createEmptyForm(),
      submitting: false,
      error: '',
    }
  },

  computed: {
    isEditMode() {
      return !!this.subject
    },
  
    codeValue: {
      get() {
        return this.form.code
      },
      set(v) {
        this.form.code = String(v || '').toUpperCase()
      },
    },
  },

  watch: {
    open: {
      async handler(isOpen) {
        if (!isOpen) return

        if (this.subject) {
          this.form = {
            name: this.subject.name || '',
            code: this.subject.code || '',
            description: this.subject.description || '',
            category: this.subject.category || 'wajib',
          }
        } else {
          this.form = createEmptyForm()
        }
        this.error = ''
        this.submitting = false

        await nextTick()
        this.$refs.nameInputRef?.focus()
      },
    },
  },

  methods: {
    handleClose() {
      if (this.submitting) return
      this.$emit('close')
    },

    validate() {
      if (!this.form.name.trim()) {
        return 'Nama mapel wajib diisi.'
      }
      if (this.form.name.trim().length < 2) {
        return 'Nama mapel minimal 2 karakter.'
      }
      return null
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
        const payload = {
          name: this.form.name.trim(),
          code: this.form.code.trim(),
          description: this.form.description.trim(),
          category: this.form.category,
        }

        if (this.isEditMode) {
          await api.put(`/api/school-admin/subjects/${this.subject.id}`, payload)
          this.$emit('saved', { type: 'updated', message: 'Mapel berhasil diperbarui!' })
        } else {
          await api.post('/api/school-admin/subjects', payload)
          this.$emit('saved', { type: 'created', message: 'Mapel berhasil ditambahkan!' })
        }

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
      v-if="open"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      @click.self="handleClose"
      role="dialog"
      aria-modal="true"
      aria-labelledby="subject-form-title"
    >
      <div class="flex w-full max-w-md max-h-[90vh] flex-col overflow-hidden rounded-2xl bg-white shadow-xl">
        <div class="flex shrink-0 items-center justify-between border-b border-gray-200 px-6 py-4">
          <h3 id="subject-form-title" class="text-sm font-bold text-gray-800 flex items-center gap-2">
            <BookOpenIcon class="w-4 h-4 text-green-600" />
            {{ isEditMode ? 'Edit Mapel' : 'Tambah Mapel Baru' }}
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
              <label for="subject-name" class="block text-xs font-semibold text-gray-600 mb-1">
                Nama Mata Pelajaran <span class="text-rose-500">*</span>
              </label>
              <input
                id="subject-name"
                ref="nameInputRef"
                v-model="form.name"
                type="text"
                placeholder="Contoh: Matematika"
                class="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-green-500"
                required
              />
            </div>

            <div>
              <label for="subject-code" class="block text-xs font-semibold text-gray-600 mb-1">
                Kode Mapel
              </label>
              <input
                id="subject-code"
                v-model="codeValue"
                type="text"
                placeholder="Contoh: MTK"
                maxlength="10"
                class="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-green-500 font-mono uppercase"
              />
              <p class="text-[10px] text-gray-500 mt-1">Opsional. Kode singkat untuk laporan/nilai.</p>
            </div>

            <div>
              <label for="subject-category" class="block text-xs font-semibold text-gray-600 mb-1">
                Kategori <span class="text-rose-500">*</span>
              </label>
              <select
                id="subject-category"
                v-model="form.category"
                class="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-green-500 bg-white"
                required
              >
                <option value="wajib">Wajib (Kurikulum Nasional)</option>
                <option value="mulok">Muatan Lokal (Mulok)</option>
                <option value="pilihan">Pilihan (Ekstrakurikuler)</option>
              </select>
              <p class="text-[10px] text-gray-500 mt-1">
                Wajib: Pancasila, Matematika, IPAS, dll. Mulok: Bahasa Daerah, BTQ, PLBJ. Pilihan: Bahasa Inggris, Koding.
              </p>
            </div>

            <div>
              <label for="subject-description" class="block text-xs font-semibold text-gray-600 mb-1">
                Deskripsi
              </label>
              <textarea
                id="subject-description"
                v-model="form.description"
                placeholder="Deskripsi singkat (opsional)"
                rows="3"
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
              {{ submitting
                ? 'Menyimpan...'
                : (isEditMode ? 'Update Mapel' : 'Simpan Mapel')
              }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </Teleport>
</template>