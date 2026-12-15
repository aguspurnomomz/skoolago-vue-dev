<script>
import { Teleport } from 'vue'
import { XMarkIcon, XCircleIcon, ArrowPathIcon } from '@heroicons/vue/24/outline'
import api from '@/lib/api'

const CLASS_OPTIONS = {
  SD: ['KELAS 1', 'KELAS 2', 'KELAS 3', 'KELAS 4', 'KELAS 5', 'KELAS 6'],
  SMP: ['KELAS 7', 'KELAS 8', 'KELAS 9'],
  SMA: ['KELAS 10', 'KELAS 11', 'KELAS 12'],
  SMK: ['KELAS 10', 'KELAS 11', 'KELAS 12'],
}
const CLASS_TYPE_OPTIONS = ['Umum', 'Inklusi']

const getDefaultClassName = (jenjang) =>
  jenjang === 'SD' ? 'KELAS 1' : jenjang === 'SMP' ? 'KELAS 7' : 'KELAS 10'
const getDefaultLevel = (jenjang) =>
  jenjang === 'SD' ? '1' : jenjang === 'SMP' ? '7' : '10'

export default {
  name: 'ClassFormModal',

  components: {
    Teleport,
    XMarkIcon,
    XCircleIcon,
    ArrowPathIcon,
  },

  props: {
    open: { type: Boolean, default: false },
    schoolJenjang: { type: String, default: 'SD' },
    academicYears: { type: Array, default: () => [] },
    academicYearsLoading: { type: Boolean, default: false },
    onSchoolInactive: { type: Function, default: null }, // callback
  },

  emits: ['close', 'saved'],

  data() {
    return {
      academicYearId: '',
      name: '',
      isCustomName: false,
      level: '',
      classType: 'Umum',
      isCustomType: false,
      submitting: false,
      error: '',

      // Expose konstanta ke template
      CLASS_TYPE_OPTIONS,
    }
  },

  computed: {
    classNameOptions() {
      return CLASS_OPTIONS[this.schoolJenjang] ?? CLASS_OPTIONS.SMP
    },
  },

  watch: {
    open: {
      handler(isOpen) {
        if (!isOpen) return
        this.academicYearId = ''
        this.name = getDefaultClassName(this.schoolJenjang)
        this.level = getDefaultLevel(this.schoolJenjang)
        this.classType = 'Umum'
        this.isCustomName = false
        this.isCustomType = false
        this.error = ''
        this.submitting = false
      },
    },
  },

  methods: {
    toggleCustomName() {
      this.isCustomName = !this.isCustomName
      this.name = this.isCustomName
        ? ''
        : getDefaultClassName(this.schoolJenjang)
    },

    toggleCustomType() {
      this.isCustomType = !this.isCustomType
      this.classType = this.isCustomType ? '' : 'Umum'
    },

    onNameChange() {
      const match = this.name.match(/\d+/)
      if (match) this.level = match[0]
    },

    handleClose() {
      if (this.submitting) return
      this.$emit('close')
    },

    async handleSubmit() {
      if (!this.academicYearId) {
        this.error = 'Pilih Tahun Akademik dulu.'
        return
      }
      if (!this.name.trim()) {
        this.error = 'Nama kelas wajib diisi.'
        return
      }
      if (!this.level.trim()) {
        this.error = 'Tingkatan level wajib diisi.'
        return
      }

      this.submitting = true
      this.error = ''

      try {
        await api.post('/api/school-admin/classes', {
          name: this.name.trim(),
          level: this.level.trim(),
          class_type: this.classType,
          academic_year_id: this.academicYearId,
        })
        this.$emit('saved', { message: 'Data kelas berhasil ditambahkan!' })
        this.$emit('close')
      } catch (err) {
        const status = err?.response?.status
        const msg =
          err?.response?.data?.error || err?.message || 'Terjadi kesalahan.'
        if (status === 403 && msg.toLowerCase().includes('dinonaktifkan')) {
          if (typeof this.onSchoolInactive === 'function') {
            this.onSchoolInactive()
          }
          this.$emit('close')
        } else {
          this.error = 'Gagal menambah kelas: ' + msg
        }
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
      aria-labelledby="class-form-title"
    >
      <div class="flex w-full max-w-md max-h-[90vh] flex-col overflow-hidden rounded-2xl bg-white shadow-xl">
        <div class="flex shrink-0 items-center justify-between border-b border-gray-200 px-6 py-4">
          <h3 id="class-form-title" class="text-sm font-bold text-gray-800">
            Tambah Data Kelas<span v-if="schoolJenjang"> ({{ schoolJenjang }})</span>
          </h3>
          <button type="button" @click="handleClose" :disabled="submitting" class="text-gray-400 hover:text-gray-600 disabled:opacity-40" aria-label="Tutup">
            <XMarkIcon class="w-5 h-5" />
          </button>
        </div>

        <form @submit.prevent="handleSubmit" class="flex min-h-0 flex-1 flex-col" novalidate>
          <div class="flex-1 space-y-4 overflow-y-auto px-6 py-5">
            <div v-if="error" class="rounded-xl border border-red-200 bg-red-50 p-3 flex items-start gap-2">
              <XCircleIcon class="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
              <span class="text-[11px] text-red-800 font-medium">{{ error }}</span>
            </div>

            <!-- Tahun Akademik -->
            <div>
              <label for="class-year" class="block text-xs font-semibold text-gray-600 mb-1">Tahun Akademik *</label>
              <select
                id="class-year"
                v-model="academicYearId"
                :disabled="academicYearsLoading"
                class="w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-green-500"
                required
              >
                <option value="">
                  {{ academicYearsLoading ? 'Memuat...' : academicYears.length === 0 ? '-- Belum ada tahun akademik --' : 'Pilih Tahun Akademik' }}
                </option>
                <option v-for="ay in academicYears" :key="ay.id" :value="ay.id">
                  {{ ay.name }} - Semester {{ ay.semester }}{{ ay.is_active ? ' (Aktif)' : '' }}
                </option>
              </select>
              <p v-if="academicYears.length === 0 && !academicYearsLoading" class="text-[10px] text-amber-600 mt-1">
                Belum ada tahun akademik. Silakan tambahkan terlebih dahulu.
              </p>
            </div>

            <template v-if="academicYearId">
              <div>
                <div class="flex items-center justify-between mb-1">
                  <label for="class-name" class="text-xs font-semibold text-gray-600">Pilih atau Ketik Kelas *</label>
                  <button type="button" @click="toggleCustomName" class="text-[10px] font-medium text-green-600 hover:underline">
                    {{ isCustomName ? 'Gunakan Pilihan Default' : '+ Ketik Manual' }}
                  </button>
                </div>
                <input
                  v-if="isCustomName"
                  id="class-name"
                  v-model="name"
                  type="text"
                  placeholder="Contoh: KELAS KHUSUS"
                  class="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-green-500"
                  required
                />
                <select
                  v-else
                  id="class-name"
                  v-model="name"
                  @change="onNameChange"
                  class="w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-green-500"
                  required
                >
                  <option v-for="opt in classNameOptions" :key="opt" :value="opt">{{ opt }}</option>
                </select>
              </div>

              <div>
                <label for="class-level" class="block text-xs font-semibold text-gray-600 mb-1">Tingkatan Level *</label>
                <input
                  id="class-level"
                  v-model="level"
                  type="text"
                  placeholder="Contoh: 7"
                  class="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-green-500"
                  required
                />
              </div>

              <div>
                <div class="flex items-center justify-between mb-1">
                  <label for="class-type" class="text-xs font-semibold text-gray-600">Tipe Kelas *</label>
                  <button type="button" @click="toggleCustomType" class="text-[10px] font-medium text-green-600 hover:underline">
                    {{ isCustomType ? 'Gunakan Pilihan Default' : '+ Ketik Manual' }}
                  </button>
                </div>
                <input
                  v-if="isCustomType"
                  id="class-type"
                  v-model="classType"
                  type="text"
                  placeholder="Contoh: Kelas Internasional"
                  class="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-green-500"
                  required
                />
                <select
                  v-else
                  id="class-type"
                  v-model="classType"
                  class="w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-green-500"
                  required
                >
                  <option v-for="opt in CLASS_TYPE_OPTIONS" :key="opt" :value="opt">{{ opt }}</option>
                </select>
              </div>
            </template>
          </div>

          <div class="flex shrink-0 justify-end gap-3 border-t border-gray-200 bg-white px-6 py-4">
            <button type="button" @click="handleClose" :disabled="submitting" class="rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-xs font-semibold text-gray-600 hover:bg-gray-50 disabled:opacity-50">
              Batal
            </button>
            <button
              type="submit"
              :disabled="submitting || !academicYearId"
              class="inline-flex items-center gap-2 rounded-xl bg-green-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-green-700 disabled:opacity-50"
            >
              <ArrowPathIcon v-if="submitting" class="w-4 h-4 animate-spin" />
              {{ submitting ? 'Menyimpan...' : 'Simpan Kelas' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </Teleport>
</template>