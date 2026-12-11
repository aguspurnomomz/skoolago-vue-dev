<script>
import { Teleport } from 'vue'
import {
  BookOpenIcon,
  XMarkIcon,
  XCircleIcon,
  ArrowPathIcon,
} from '@heroicons/vue/24/outline'
import api from '@/lib/api'
import { useToast } from '@/composables/useToast'

export default {
  name: 'RoleManagementModal',

  components: {
    Teleport,
    BookOpenIcon,
    XMarkIcon,
    XCircleIcon,
    ArrowPathIcon,
  },

  props: {
    open: { type: Boolean, required: true },
    teacher: { type: Object, default: null },
    schoolRoles: { type: Array, default: () => [] },
  },

  emits: ['close', 'changed'],

  setup() {
    const toast = useToast()
    return { toast }
  },

  data() {
    return {
      availableSubjects: [],
      selectedSubjectIDs: [],
      primarySubjectID: '',
      loading: false,
      saving: false,
      error: '',
    }
  },

  watch: {
    open: {
      async handler(isOpen) {
        if (!isOpen || !this.teacher) return

        this.availableSubjects = []
        this.selectedSubjectIDs = []
        this.primarySubjectID = ''
        this.error = ''
        this.loading = true

        try {
          const [allRes, assignedRes] = await Promise.all([
            api.get('/api/school-admin/subjects?is_active=true'),
            api.get(`/api/school-admin/teachers/${this.teacher.teacher_id}/subjects`),
          ])
          this.availableSubjects = allRes.data?.subjects ?? []
          const assigned = assignedRes.data?.subjects ?? []
          this.selectedSubjectIDs = assigned.map((s) => s.subject_id)
          const primary = assigned.find((s) => s.is_primary)
          if (primary) this.primarySubjectID = primary.subject_id
        } catch (err) {
          this.error =
            err.response?.data?.error ||
            err.message ||
            'Gagal memuat data mapel.'
        } finally {
          this.loading = false
        }
      },
    },
  },

  methods: {
    handleClose() {
      if (this.saving) return
      this.$emit('close')
    },

    toggleSubject(id) {
      if (this.selectedSubjectIDs.includes(id)) {
        this.selectedSubjectIDs = this.selectedSubjectIDs.filter((s) => s !== id)
        if (this.primarySubjectID === id) this.primarySubjectID = ''
      } else {
        this.selectedSubjectIDs.push(id)
      }
    },

    togglePrimary(id) {
      this.primarySubjectID = this.primarySubjectID === id ? '' : id
    },

    async handleSave() {
      if (!this.teacher) return
      if (this.selectedSubjectIDs.length === 0) {
        this.error = 'Pilih minimal 1 mapel.'
        return
      }

      this.saving = true
      this.error = ''

      try {
        await api.post(`/api/school-admin/teachers/${this.teacher.teacher_id}/subjects`, {
          subject_ids: this.selectedSubjectIDs,
          is_primary: this.primarySubjectID || '',
        })
        this.toast.success(`Mapel untuk ${this.teacher.nama_guru} berhasil disimpan.`)
        this.$emit('changed')
        this.$emit('close')
      } catch (err) {
        this.error =
          err.response?.data?.error ||
          err.message ||
          'Terjadi kesalahan saat menyimpan.'
      } finally {
        this.saving = false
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
      aria-labelledby="subject-modal-title"
    >
      <div class="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl space-y-4 max-h-[90vh] overflow-y-auto">
        <div class="flex items-center justify-between border-b border-gray-200 pb-3">
          <div>
            <h3 id="subject-modal-title" class="text-sm font-bold text-gray-800 flex items-center gap-2">
              <BookOpenIcon class="w-4 h-4 text-purple-500" /> Atur Mata Pelajaran
            </h3>
            <p class="text-[11px] text-gray-500 mt-0.5">{{ teacher.nama_guru }}</p>
          </div>
          <button
            @click="handleClose"
            :disabled="saving"
            class="text-gray-400 hover:text-gray-600 disabled:opacity-40"
            aria-label="Tutup"
          >
            <XMarkIcon class="w-5 h-5" />
          </button>
        </div>

        <div v-if="error" class="rounded-xl border border-red-200 bg-red-50 p-3 flex items-start gap-2">
          <XCircleIcon class="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
          <span class="text-[11px] text-red-800 font-medium">{{ error }}</span>
        </div>

        <div v-if="loading" class="text-center text-xs text-gray-500 py-6">Memuat mapel...</div>

        <div v-else-if="availableSubjects.length === 0" class="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs">
          <p class="font-semibold text-amber-900 mb-1">Belum ada Mata Pelajaran</p>
          <p class="text-amber-800">Tambahkan mapel dulu di menu <strong>Mata Pelajaran</strong>.</p>
        </div>

        <div v-else class="space-y-3">
          <div class="text-[11px] text-gray-500">
            Pilih mapel yang diampu. Centang untuk memilih, klik <strong>Bintang</strong> untuk menandai mapel utama.
          </div>
          <div class="space-y-2 max-h-64 overflow-y-auto pr-1">
            <div
              v-for="sub in availableSubjects"
              :key="sub.id"
              :class="[
                'flex items-center gap-3 p-3 rounded-xl border transition-colors',
                selectedSubjectIDs.includes(sub.id)
                  ? 'border-purple-300 bg-purple-50'
                  : 'border-gray-200 bg-white hover:bg-gray-50',
              ]"
            >
              <input
                type="checkbox"
                :checked="selectedSubjectIDs.includes(sub.id)"
                @change="toggleSubject(sub.id)"
                class="rounded cursor-pointer"
              />
              <div class="flex-1 min-w-0">
                <div class="font-semibold text-sm text-gray-800 truncate">{{ sub.name }}</div>
                <div v-if="sub.code" class="text-[10px] text-gray-500 font-mono">{{ sub.code }}</div>
              </div>
              <button
                v-if="selectedSubjectIDs.includes(sub.id)"
                type="button"
                @click="togglePrimary(sub.id)"
                :class="[
                  'p-1.5 rounded-lg transition-colors',
                  primarySubjectID === sub.id
                    ? 'text-yellow-500 bg-yellow-50'
                    : 'text-gray-300 hover:text-yellow-400 hover:bg-yellow-50',
                ]"
                :title="primarySubjectID === sub.id ? 'Mapel Utama' : 'Jadikan Mapel Utama'"
                :aria-label="primarySubjectID === sub.id ? 'Mapel Utama' : 'Jadikan Mapel Utama'"
              >
                ★
              </button>
            </div>
          </div>
          <div class="text-[10px] text-gray-500 pt-2 border-t border-gray-200">
            {{ selectedSubjectIDs.length }} mapel dipilih
            <span v-if="primarySubjectID"> • 1 mapel utama ditandai</span>
          </div>
          <div class="flex justify-end gap-3 pt-2">
            <button
              type="button"
              @click="handleClose"
              :disabled="saving"
              class="rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-xs font-semibold text-gray-600 hover:bg-gray-50 disabled:opacity-50"
            >
              Batal
            </button>
            <button
              @click="handleSave"
              :disabled="saving || selectedSubjectIDs.length === 0"
              class="inline-flex items-center gap-2 rounded-xl bg-purple-500 px-4 py-2.5 text-xs font-semibold text-white hover:bg-purple-600 disabled:opacity-50"
            >
              <ArrowPathIcon v-if="saving" class="w-4 h-4 animate-spin" />
              {{ saving ? 'Menyimpan...' : 'Simpan' }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>