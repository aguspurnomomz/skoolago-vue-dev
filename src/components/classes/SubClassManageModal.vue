<script>
import { Teleport } from 'vue'
import {
  Square3Stack3DIcon,
  XMarkIcon,
  XCircleIcon,
  ArrowPathIcon,
  PlusIcon,
  TrashIcon,
  UsersIcon,
} from '@heroicons/vue/24/outline'
import api from '@/lib/api'

export default {
  name: 'SubClassManageModal',

  components: {
    Teleport,
    Square3Stack3DIcon,
    XMarkIcon,
    XCircleIcon,
    ArrowPathIcon,
    PlusIcon,
    TrashIcon,
    UsersIcon,
  },

  props: {
    open: { type: Boolean, default: false },
    classGroup: { type: Object, default: null },
    onSchoolInactive: { type: Function, default: null },
  },

  emits: ['close', 'changed'],

  data() {
    return {
      subClasses: [],
      loading: false,
      submitting: false,
      error: '',
      name: '',
      capacity: 0,
      notes: '',
    }
  },

  watch: {
    open: {
      handler(isOpen) {
        if (!isOpen || !this.classGroup) return
        this.resetForm()
        this.error = ''
        this.submitting = false
        this.subClasses = []
        this.fetchSubClasses(this.classGroup.id)
      },
    },
  },

  methods: {
    resetForm() {
      this.name = ''
      this.capacity = 0
      this.notes = ''
    },

    async fetchSubClasses(classGroupId) {
      this.loading = true
      this.error = ''
      try {
        const res = await api.get(`/api/school-admin/classes/${classGroupId}/sub-classes`)
        this.subClasses = res.data?.sub_classes ?? []
      } catch (err) {
        this.subClasses = []
        const status = err?.response?.status
        const msg =
          err?.response?.data?.error ||
          err?.message ||
          'Gagal memuat sub kelas.'
        if (status === 403 && msg.toLowerCase().includes('dinonaktifkan')) {
          if (typeof this.onSchoolInactive === 'function') {
            this.onSchoolInactive()
          }
          this.$emit('close')
        } else {
          this.error = msg
        }
      } finally {
        this.loading = false
      }
    },

    handleClose() {
      if (this.submitting) return
      this.$emit('close')
    },

    async handleSubmit() {
      if (!this.classGroup) return
      if (!this.name.trim()) {
        this.error = 'Nama sub kelas tidak boleh kosong.'
        return
      }
      this.submitting = true
      this.error = ''
      try {
        await api.post('/api/school-admin/sub-classes', {
          class_group_id: this.classGroup.id,
          name: this.name.trim(),
          capacity: Number(this.capacity) || 0,
          notes: this.notes.trim(),
        })
        this.resetForm()
        await this.fetchSubClasses(this.classGroup.id)
        this.$emit('changed', { message: 'Sub kelas berhasil ditambahkan!' })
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
          this.error = 'Gagal menambah sub kelas: ' + msg
        }
      } finally {
        this.submitting = false
      }
    },

    async handleDelete(sub) {
      if (!confirm(`Yakin ingin menghapus sub kelas "${sub.name}"?`)) return
      try {
        await api.delete(`/api/school-admin/sub-classes/${sub.id}`)
        await this.fetchSubClasses(this.classGroup.id)
        this.$emit('changed', { message: 'Sub kelas berhasil dihapus!' })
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
          this.error = 'Gagal menghapus sub kelas: ' + msg
        }
      }
    },
  },
}
</script>

<template>
  <Teleport to="body">
    <div
      v-if="open && classGroup"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      @click.self="handleClose"
      role="dialog"
      aria-modal="true"
    >
      <div class="flex w-full max-w-2xl max-h-[90vh] flex-col overflow-hidden rounded-2xl bg-white shadow-xl">
        <div class="flex shrink-0 items-center justify-between border-b border-gray-200 px-6 py-4">
          <div>
            <h3 class="text-sm font-bold text-gray-800 flex items-center gap-2">
              <Square3Stack3DIcon class="w-4 h-4 text-green-600" />
              Kelola Sub Kelas
            </h3>
            <p class="text-[11px] text-gray-500 mt-0.5">
              {{ classGroup.name }} • {{ classGroup.class_type }} • Semester {{ classGroup.semester }}
            </p>
          </div>
          <button type="button" @click="handleClose" :disabled="submitting" class="text-gray-400 hover:text-gray-600 disabled:opacity-40" aria-label="Tutup">
            <XMarkIcon class="w-5 h-5" />
          </button>
        </div>

        <div class="flex-1 space-y-4 overflow-y-auto px-6 py-5">
          <div v-if="error" class="rounded-xl border border-red-200 bg-red-50 p-3 flex items-center gap-2">
            <XCircleIcon class="w-4 h-4 text-red-500 shrink-0" />
            <span class="text-[11px] text-red-800 font-medium">{{ error }}</span>
          </div>

          <!-- Form tambah -->
          <form @submit.prevent="handleSubmit" class="space-y-3 rounded-xl border border-gray-200 bg-gray-50 p-4">
            <h4 class="text-xs font-bold text-gray-800">Tambah Sub Kelas Baru</h4>
            <div class="grid grid-cols-1 gap-3 md:grid-cols-3">
              <div class="min-w-0 md:col-span-2">
                <label for="sub-name" class="block text-[10px] font-semibold text-gray-600 mb-1">Nama Sub Kelas *</label>
                <input
                  id="sub-name"
                  v-model="name"
                  type="text"
                  placeholder="Contoh: 7 IPA 1, 7A, IPA Unggulan"
                  class="w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-green-500"
                  required
                />
              </div>
              <div class="min-w-0">
                <label for="sub-capacity" class="block text-[10px] font-semibold text-gray-600 mb-1">Kapasitas</label>
                <input
                  id="sub-capacity"
                  v-model.number="capacity"
                  type="number"
                  min="0"
                  placeholder="0"
                  class="w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-green-500"
                />
              </div>
            </div>
            <div>
              <label for="sub-notes" class="block text-[10px] font-semibold text-gray-600 mb-1">Catatan (opsional)</label>
              <input
                id="sub-notes"
                v-model="notes"
                type="text"
                placeholder="Contoh: Kelas unggulan bidang MIPA"
                class="w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-green-500"
              />
            </div>
            <div class="flex justify-end">
              <button
                type="submit"
                :disabled="submitting"
                class="inline-flex items-center gap-2 rounded-xl bg-green-600 px-4 py-2 text-xs font-semibold text-white hover:bg-green-700 disabled:opacity-50"
              >
                <ArrowPathIcon v-if="submitting" class="w-3.5 h-3.5 animate-spin" />
                <PlusIcon v-else class="w-3.5 h-3.5" />
                {{ submitting ? 'Menyimpan...' : 'Tambah Sub Kelas' }}
              </button>
            </div>
          </form>

          <!-- Daftar sub kelas -->
          <div class="space-y-2">
            <div class="flex items-center justify-between">
              <h4 class="text-xs font-bold text-gray-800">Daftar Sub Kelas ({{ subClasses.length }})</h4>
              <button
                type="button"
                @click="fetchSubClasses(classGroup.id)"
                :disabled="loading"
                class="inline-flex items-center gap-1 text-[10px] font-medium text-green-600 hover:underline disabled:opacity-50"
              >
                <ArrowPathIcon :class="['w-3 h-3', loading ? 'animate-spin' : '']" />
                Muat Ulang
              </button>
            </div>

            <div v-if="loading" class="text-center py-8 text-gray-500 text-xs">Memuat sub kelas...</div>
            <div v-else-if="subClasses.length === 0" class="text-center py-8 text-gray-500 text-xs bg-gray-50 rounded-xl">
              Belum ada sub kelas. Silakan tambahkan di atas.
            </div>

            <div v-else class="space-y-2">
              <div
                v-for="sub in subClasses"
                :key="sub.id"
                class="flex items-center justify-between gap-3 rounded-xl border border-gray-200 p-3 hover:bg-gray-50 transition-colors"
              >
                <div class="min-w-0 flex-1">
                  <div class="flex flex-wrap items-center gap-2">
                    <span class="truncate text-sm font-semibold text-gray-800">{{ sub.name }}</span>
                    <span v-if="sub.code" class="text-[10px] px-1.5 py-0.5 bg-gray-100 text-gray-600 rounded">{{ sub.code }}</span>
                    <span v-if="!sub.is_active" class="text-[10px] px-1.5 py-0.5 bg-red-50 text-red-600 rounded">Nonaktif</span>
                  </div>
                  <div class="mt-1 flex flex-wrap items-center gap-3 text-[11px] text-gray-500">
                    <span v-if="sub.capacity > 0" class="inline-flex items-center gap-1">
                      <UsersIcon class="w-3 h-3" />
                      Kapasitas: {{ sub.capacity }}
                    </span>
                    <span v-if="sub.homeroom_teacher_name">Wali: {{ sub.homeroom_teacher_name }}</span>
                    <span v-if="sub.notes" class="italic truncate">"{{ sub.notes }}"</span>
                  </div>
                </div>
                <button
                  @click="handleDelete(sub)"
                  class="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-red-500 hover:bg-red-50 transition-colors"
                  title="Hapus Sub Kelas"
                  aria-label="Hapus Sub Kelas"
                >
                  <TrashIcon class="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>