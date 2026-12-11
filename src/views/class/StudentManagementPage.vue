<script>
import api from '@/lib/api'
import { useToast } from '@/composables/useToast'
import ConfirmDialog from '@/components/ConfirmDialog.vue'
import StudentSubClassStats from '@/components/students/StudentSubClassStats.vue'
import StudentFilterBar from '@/components/students/StudentFilterBar.vue'
import StudentTable from '@/components/students/StudentTable.vue'
import StudentPagination from '@/components/subjects/SubjectPagination.vue' // reuse generic
import StudentFormModal from '@/components/students/StudentFormModal.vue'
import StudentMoveModal from '@/components/students/StudentMoveModal.vue'
import {
  PlusIcon,
  XCircleIcon,
  ArrowPathIcon,
} from '@heroicons/vue/24/outline'

const ITEMS_PER_PAGE = 10

export default {
  name: 'StudentManagementPage',

  components: {
    ConfirmDialog,
    StudentSubClassStats,
    StudentFilterBar,
    StudentTable,
    StudentPagination,
    StudentFormModal,
    StudentMoveModal,
    PlusIcon,
    XCircleIcon,
    ArrowPathIcon,
  },

  setup() {
    const toast = useToast()
    return { toast, ITEMS_PER_PAGE }
  },

  data() {
    return {
      students: [],
      subClassOptions: [],
      stats: [],

      loading: true,
      fetchError: '',
      subClassError: '',
      statsError: '',

      searchQuery: '',
      filterSubClassId: '',
      currentPage: 1,

      isFormOpen: false,
      editingStudent: null,
      defaultSubClassId: '',

      isMoveOpen: false,
      movingStudent: null,

      confirmState: {
        open: false,
        title: '',
        message: '',
        confirmText: 'Ya, Lanjutkan',
        variant: 'primary',
        onConfirm: null,
        loading: false,
      },

      studentsRequestId: 0,
    }
  },

  computed: {
    statsMap() {
      return Object.fromEntries(this.stats.map((s) => [s.id, s]))
    },

    filteredStudents() {
      let list = this.students

      if (this.searchQuery.trim()) {
        const q = this.searchQuery.toLowerCase()
        list = list.filter(
          (s) =>
            (s.full_name || '').toLowerCase().includes(q) ||
            (s.nisn || '').toLowerCase().includes(q)
        )
      }

      return list
    },

    totalPages() {
      return Math.max(1, Math.ceil(this.filteredStudents.length / this.ITEMS_PER_PAGE))
    },
    startIndex() {
      return (this.currentPage - 1) * this.ITEMS_PER_PAGE
    },
    paginatedStudents() {
      return this.filteredStudents.slice(
        this.startIndex,
        this.startIndex + this.ITEMS_PER_PAGE
      )
    },
  },

  watch: {
    filterSubClassId() {
      this.currentPage = 1
      this.fetchStudents()
    },
  
    searchQuery() {
      this.currentPage = 1
    },
    totalPages(tp) {
      if (this.currentPage > tp) this.currentPage = tp
    },
  },

  mounted() {
    this.fetchSubClassOptions()
    this.fetchStudents()
    this.fetchStats()
  },

  methods: {
    async fetchSubClassOptions() {
      this.subClassError = ''
      try {
        const res = await api.get('/api/school-admin/sub-classes')
        const raw = res.data?.sub_classes ?? []
        this.subClassOptions = raw.map((sc) => ({
          id: sc.id,
          name: sc.name,
          class_group_id: sc.class_group_id,
          class_group_name: sc.class_group_name,
          class_group_level: sc.class_group_level,
          class_group_type: sc.class_group_type,
          capacity: sc.capacity ?? 0,
        }))
      } catch (err) {
        console.error('[SubClassOptions] Gagal fetch:', err)
        this.subClassOptions = []
        this.subClassError =
          err.response?.data?.error || 'Gagal memuat sub kelas. Coba lagi.'
      }
    },

    async fetchStudents() {
      const requestId = ++this.studentsRequestId
      this.loading = true
      this.fetchError = ''
      try {
        const res = await api.get('/api/school-admin/students', {
          params: this.filterSubClassId
            ? { sub_class_id: this.filterSubClassId }
            : {},
        })
        if (requestId !== this.studentsRequestId) return
        this.students = res.data?.students ?? []
      } catch (err) {
        if (requestId !== this.studentsRequestId) return
        console.error('[Students] Gagal fetch:', err)
        this.students = []
        this.fetchError =
          err.response?.data?.error || 'Gagal memuat data siswa.'
      } finally {
        if (requestId === this.studentsRequestId) this.loading = false
      }
    },

    async fetchStats() {
      this.statsError = ''
      try {
        const res = await api.get('/api/school-admin/students/stats')
        this.stats = res.data?.stats ?? []
      } catch (err) {
        console.error('[Stats] Gagal fetch:', err)
        this.stats = []
        this.statsError =
          err.response?.data?.error || 'Gagal memuat statistik sub kelas.'
      }
    },

    resetFilter() {
      this.filterSubClassId = ''
      this.searchQuery = ''
      this.currentPage = 1
    },

    onSelectSubClass(id) {
      this.filterSubClassId = id === this.filterSubClassId ? '' : id
    },

    openAdd() {
      this.editingStudent = null
      this.defaultSubClassId = this.filterSubClassId || ''
      this.isFormOpen = true
    },

    openEdit(std) {
      this.editingStudent = std
      this.defaultSubClassId = ''
      this.isFormOpen = true
    },

    async handleSaved(payload) {
      this.toast.success(payload.message)
      await Promise.all([this.fetchStudents(), this.fetchStats()])
    },

  
    openMove(std) {
      this.movingStudent = std
      this.isMoveOpen = true
    },

    async handleMoved(payload) {
      this.toast.success(payload.message)
      await Promise.all([this.fetchStudents(), this.fetchStats()])
    },

    askConfirm({ title, message, confirmText, variant, onConfirm }) {
      this.confirmState = {
        open: true,
        title,
        message,
        confirmText: confirmText || 'Ya, Lanjutkan',
        variant: variant || 'primary',
        onConfirm,
        loading: false,
      }
    },

    closeConfirm() {
      if (this.confirmState.loading) return
      this.confirmState.open = false
      this.confirmState.onConfirm = null
    },

    async handleConfirm() {
      const fn = this.confirmState.onConfirm
      if (!fn) return this.closeConfirm()
      this.confirmState.loading = true
      try {
        await fn()
        this.closeConfirm()
      } catch {
        this.closeConfirm()
      } finally {
        this.confirmState.loading = false
      }
    },

    requestDelete(std) {
      this.askConfirm({
        title: 'Hapus Siswa?',
        message: `Hapus siswa "${std.full_name}"? Tindakan ini tidak bisa dibatalkan.`,
        confirmText: 'Ya, Hapus',
        variant: 'danger',
        onConfirm: () => this.doDeleteStudent(std),
      })
    },

    async doDeleteStudent(std) {
      try {
        await api.delete(`/api/school-admin/students/${std.id}`)
        this.toast.success('Siswa berhasil dihapus.')
        await Promise.all([this.fetchStudents(), this.fetchStats()])
      } catch (err) {
        this.toast.error(
          'Gagal menghapus siswa: ' +
            (err.response?.data?.error || err.message || 'Unknown error')
        )
        throw err
      }
    },
  },
}
</script>

<template>
  <div class="space-y-6">
    <!-- Header -->
    <div class="flex items-start justify-between gap-3">
      <div>
        <h1 class="text-xl font-bold text-gray-800">Data Siswa</h1>
        <p class="text-xs text-gray-500 mt-1">
          Kelola data dan distribusi siswa ke sub kelas.
        </p>
      </div>
      <button
        @click="openAdd"
        class="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-xl bg-green-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-green-700 transition-colors"
      >
        <PlusIcon class="w-4 h-4" />
        Tambah Siswa
      </button>
    </div>

    <!-- Statistik per Sub Kelas -->
    <div v-if="statsError && !loading" class="rounded-2xl border border-red-200 bg-red-50 p-4 text-red-900 flex items-start gap-3">
      <XCircleIcon class="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
      <div class="flex-1">
        <p class="text-xs font-semibold">{{ statsError }}</p>
        <button
          @click="fetchStats"
          class="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-red-700 hover:underline"
        >
          <ArrowPathIcon class="w-3.5 h-3.5" /> Coba lagi
        </button>
      </div>
    </div>
    <StudentSubClassStats
      v-else
      :stats="stats"
      :active-sub-class-id="filterSubClassId"
      @select="onSelectSubClass"
    />

    <div class="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm space-y-4">
      <StudentFilterBar
        v-model:search-query="searchQuery"
        v-model:filter-sub-class-id="filterSubClassId"
        :sub-class-options="subClassOptions"
        @reset-filter="resetFilter"
      />

      <div
        v-if="subClassError && !loading"
        class="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-amber-900 flex items-start gap-3"
      >
        <XCircleIcon class="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
        <div class="flex-1">
          <p class="text-xs font-semibold">{{ subClassError }}</p>
          <button
            @click="fetchSubClassOptions"
            class="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 hover:underline"
          >
            <ArrowPathIcon class="w-3.5 h-3.5" /> Coba lagi
          </button>
        </div>
      </div>

      <div
        v-if="fetchError && !loading"
        class="rounded-2xl border border-red-200 bg-red-50 p-4 text-red-900 flex items-start gap-3"
      >
        <XCircleIcon class="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
        <div class="flex-1">
          <p class="text-xs font-semibold">{{ fetchError }}</p>
          <button
            @click="fetchStudents"
            class="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-red-700 hover:underline"
          >
            <ArrowPathIcon class="w-3.5 h-3.5" /> Coba lagi
          </button>
        </div>
      </div>

      <template v-else>
        <StudentTable
          :students="paginatedStudents"
          :total-count="students.length"
          :start-index="startIndex"
          :loading="loading"
          @move="openMove"
          @edit="openEdit"
          @delete="requestDelete"
        />

        <StudentPagination
          v-if="!loading && filteredStudents.length > 0"
          v-model:current-page="currentPage"
          :total-pages="totalPages"
          :total-items="filteredStudents.length"
          :items-per-page="ITEMS_PER_PAGE"
          item-label="siswa"
        />
      </template>
    </div>

    <StudentFormModal
      :open="isFormOpen"
      :student="editingStudent"
      :sub-class-options="subClassOptions"
      :stats-map="statsMap"
      :default-sub-class-id="defaultSubClassId"
      @close="isFormOpen = false"
      @saved="handleSaved"
    />

    <StudentMoveModal
      :open="isMoveOpen"
      :student="movingStudent"
      :sub-class-options="subClassOptions"
      :stats-map="statsMap"
      @close="isMoveOpen = false"
      @moved="handleMoved"
    />

    <ConfirmDialog
      :open="confirmState.open"
      :title="confirmState.title"
      :message="confirmState.message"
      :confirm-text="confirmState.confirmText"
      :variant="confirmState.variant"
      :loading="confirmState.loading"
      @confirm="handleConfirm"
      @cancel="closeConfirm"
    />
  </div>
</template>