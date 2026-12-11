<script>
import { nextTick, Teleport } from 'vue'
import {
  UsersIcon,
  XMarkIcon,
  XCircleIcon,
  ArrowPathIcon,
} from '@heroicons/vue/24/outline'
import api from '@/lib/api'
import GenderToggle from '@/components/GenderToggle.vue'

const createEmptyForm = () => ({
  full_name: '',
  student_number: '',
  nisn: '',
  jenis_kelamin: '',
  class_sub_group_id: '',
})

export default {
  name: 'StudentFormModal',

  components: {
    Teleport,
    UsersIcon,
    XMarkIcon,
    XCircleIcon,
    ArrowPathIcon,
    GenderToggle,
  },

  props: {
    open: { type: Boolean, default: false },
    student: { type: Object, default: null }, 
    subClassOptions: { type: Array, default: () => [] },
    statsMap: { type: Object, default: () => ({}) }, // { [subClassId]: stats }
    defaultSubClassId: { type: [String, Number], default: '' },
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
      return !!this.student
    },
  },

  watch: {
    open: {
      async handler(isOpen) {
        if (!isOpen) return

        if (this.student) {
          this.form = {
            full_name: this.student.full_name || '',
            student_number: this.student.student_number || '',
            nisn: this.student.nisn || '',
            jenis_kelamin: this.student.jenis_kelamin || '',
            class_sub_group_id: this.student.class_sub_group_id ?? '',
          }
        } else {
          this.form = createEmptyForm()
          this.form.class_sub_group_id = this.defaultSubClassId || ''
        }

        this.error = ''
        this.submitting = false

        await nextTick()
        this.$refs.nameInputRef?.focus()
      },
    },
  },

  methods: {
    getStudentCount(subClassId) {
      return Number(this.statsMap?.[subClassId]?.student_count) || 0
    },

    isSubClassFull(sc) {
      const count = this.getStudentCount(sc.id)
      return sc.capacity > 0 && count >= sc.capacity
    },

    getSubClassLabel(sc) {
      const count = this.getStudentCount(sc.id)
      const isFull = this.isSubClassFull(sc)
      const capacityText = sc.capacity > 0 ? ` (${count}/${sc.capacity})` : ''
      return `${sc.class_group_name} - ${sc.name}${capacityText}${isFull ? ' - PENUH' : ''}`
    },

    isOptionDisabled(sc) {
      // Saat edit, sub class saat ini tetap bisa dipilih (walau penuh)
      if (this.student && sc.id === this.student.class_sub_group_id) return false
      return this.isSubClassFull(sc)
    },

    handleClose() {
      if (this.submitting) return
      this.$emit('close')
    },

    validate() {
      if (!this.form.full_name.trim()) return 'Nama murid wajib diisi.'
      if (!this.form.class_sub_group_id) return 'Sub kelas wajib dipilih.'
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
          full_name: this.form.full_name.trim(),
          student_number: (this.form.student_number || '').trim(),
          nisn: (this.form.nisn || '').trim(),
          jenis_kelamin: this.form.jenis_kelamin || '',
          class_sub_group_id: this.form.class_sub_group_id,
        }

        if (this.isEditMode) {
          await api.put(`/api/school-admin/students/${this.student.id}`, payload)
          this.$emit('saved', { type: 'updated', message: 'Data murid berhasil diperbarui!' })
        } else {
          await api.post('/api/school-admin/students', payload)
          this.$emit('saved', { type: 'created', message: 'Murid berhasil ditambahkan!' })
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
      aria-labelledby="student-form-title"
    >
      <div class="flex w-full max-w-md max-h-[90vh] flex-col overflow-hidden rounded-2xl bg-white shadow-xl">
        <div class="flex shrink-0 items-center justify-between border-b border-gray-200 px-6 py-4">
          <h3 id="student-form-title" class="text-sm font-bold text-gray-800 flex items-center gap-2">
            <UsersIcon class="w-4 h-4 text-green-600" />
            {{ isEditMode ? 'Edit Data Siswa' : 'Tambah Siswa Baru' }}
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
              <label for="student-name" class="block text-xs font-semibold text-gray-600 mb-1">
                Nama Lengkap *
              </label>
              <input
                id="student-name"
                ref="nameInputRef"
                v-model="form.full_name"
                type="text"
                placeholder="Contoh: Nama Siswa"
                class="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-green-500"
                required
              />
            </div>

            <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div class="min-w-0">
                <label for="student-nisn" class="block text-xs font-semibold text-gray-600 mb-1">
                  NISN
                </label>
                <input
                  id="student-nisn"
                  v-model="form.nisn"
                  type="text"
                  placeholder="10 digit"
                  maxlength="20"
                  class="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-green-500 font-mono"
                />
              </div>
              <div class="min-w-0">
                <label for="student-number" class="block text-xs font-semibold text-gray-600 mb-1">
                  No. Absen
                </label>
                <input
                  id="student-number"
                  v-model="form.student_number"
                  type="text"
                  placeholder="Opsional"
                  class="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-green-500"
                />
              </div>
            </div>

            <div>
              <label class="block text-xs font-semibold text-gray-600 mb-1">Jenis Kelamin</label>
              <GenderToggle
                v-model="form.jenis_kelamin"
                :labels="{ L: 'Laki-laki', P: 'Perempuan' }"
              />
              <p class="text-[10px] text-gray-500 mt-1">
                Opsional. Bisa diisi nanti untuk data Dapodik.
              </p>
            </div>

            <div>
              <label for="student-subclass" class="block text-xs font-semibold text-gray-600 mb-1">
                Distribusi ke Sub Kelas *
              </label>
              <select
                id="student-subclass"
                v-model="form.class_sub_group_id"
                class="w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-green-500"
                required
              >
                <option value="">-- Pilih Sub Kelas --</option>
                <option
                  v-for="sc in subClassOptions"
                  :key="sc.id"
                  :value="sc.id"
                  :disabled="isOptionDisabled(sc)"
                >
                  {{ getSubClassLabel(sc) }}
                </option>
              </select>
              <p class="text-[10px] text-gray-500 mt-1">
                Hanya sub kelas dengan kapasitas tersedia yang bisa dipilih.
              </p>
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
                : (isEditMode ? 'Update Siswa' : 'Simpan Siswa')
              }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </Teleport>
</template>