<script>
import api from '@/lib/api'
import { useToast } from '@/composables/useToast'
import ConfirmDialog from '@/components/ConfirmDialog.vue'
import StatCards from '@/components/StatCards.vue'
import SubjectFilterBar from '@/components/subjects/SubjectFilterBar.vue'
import SubjectTable from '@/components/subjects/SubjectTable.vue'
import SubjectPagination from '@/components/subjects/SubjectPagination.vue'
import SubjectFormModal from '@/components/subjects/SubjectFormModal.vue'
import {
  PlusIcon,
  XCircleIcon,
  ArrowPathIcon,
} from '@heroicons/vue/24/outline'

const ITEMS_PER_PAGE = 10

export default {
  name: 'SubjectManagementPage',

  components: {
    ConfirmDialog,
    StatCards,
    SubjectFilterBar,
    SubjectTable,
    SubjectPagination,
    SubjectFormModal,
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
      subjects: [],
      loading: true,
      fetchError: '',

      searchQuery: '',
      filterCategory: '',
      showInactive: false,
      currentPage: 1,

      isFormOpen: false,
      editingSubject: null,

      confirmState: {
        open: false,
        title: '',
        message: '',
        confirmText: 'Ya, Lanjutkan',
        variant: 'primary',
        onConfirm: null,
        loading: false,
      },
    }
  },

  computed: {
    filteredSubjects() {
      let list = this.subjects

      if (!this.showInactive) {
        list = list.filter((s) => s.is_active)
      }

      if (this.filterCategory) {
        list = list.filter((s) => s.category === this.filterCategory)
      }

      if (this.searchQuery.trim()) {
        const q = this.searchQuery.toLowerCase()
        list = list.filter(
          (s) =>
            (s.name || '').toLowerCase().includes(q) ||
            (s.code || '').toLowerCase().includes(q)
        )
      }

      return list
    },

    statsItems() {
      return [
        { label: 'Total', value: this.subjects.length, variant: 'default' },
        {
          label: 'Aktif',
          value: this.subjects.filter((s) => s.is_active).length,
          variant: 'success',
        },
        {
          label: 'Nonaktif',
          value: this.subjects.filter((s) => !s.is_active).length,
          variant: 'muted',
        },
      ]
    },

    totalPages() {
      return Math.max(1, Math.ceil(this.filteredSubjects.length / this.ITEMS_PER_PAGE))
    },

    startIndex() {
      return (this.currentPage - 1) * this.ITEMS_PER_PAGE
    },

    paginatedSubjects() {
      return this.filteredSubjects.slice(
        this.startIndex,
        this.startIndex + this.ITEMS_PER_PAGE
      )
    },
  },

  watch: {
    searchQuery() {
      this.currentPage = 1
    },
    filterCategory() {
      this.currentPage = 1
    },
    showInactive() {
      this.currentPage = 1
    },
    totalPages(tp) {
      if (this.currentPage > tp) this.currentPage = tp
    },
  },

  mounted() {
    this.fetchSubjects()
  },

  methods: {
    async fetchSubjects() {
      this.loading = true
      this.fetchError = ''
      try {
        const res = await api.get('/api/school-admin/subjects')
        this.subjects = res.data?.subjects ?? []
      } catch (err) {
        console.error('[Subjects] Gagal fetch:', err)
        this.subjects = []
        this.fetchError =
          err.response?.data?.error || 'Gagal memuat data mata pelajaran.'
      } finally {
        this.loading = false
      }
    },

    openAdd() {
      this.editingSubject = null
      this.isFormOpen = true
    },

    openEdit(s) {
      this.editingSubject = s
      this.isFormOpen = true
    },

    handleSaved(payload) {
      this.toast.success(payload.message)
      this.fetchSubjects()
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
        // error sudah di-toast di handler, cukup close
        this.closeConfirm()
      } finally {
        this.confirmState.loading = false
      }
    },

    requestToggleActive(s) {
      const newStatus = !s.is_active
      const action = newStatus ? 'mengaktifkan' : 'menonaktifkan'
      this.askConfirm({
        title: newStatus ? 'Aktifkan Mapel?' : 'Nonaktifkan Mapel?',
        message: `Yakin ingin ${action} mapel "${s.name}"?`,
        confirmText: newStatus ? 'Ya, Aktifkan' : 'Ya, Nonaktifkan',
        variant: newStatus ? 'primary' : 'danger',
        onConfirm: () => this.doToggleActive(s, newStatus),
      })
    },

    async doToggleActive(s, newStatus) {
      try {
        await api.put(`/api/school-admin/subjects/${s.id}`, { is_active: newStatus })
        this.toast.success(
          `Mapel berhasil di${newStatus ? 'aktifkan' : 'nonaktifkan'}.`
        )
        await this.fetchSubjects()
      } catch (err) {
        this.toast.error(
          `Gagal ${newStatus ? 'mengaktifkan' : 'menonaktifkan'} mapel: ` +
            (err.response?.data?.error || err.message || 'Unknown error')
        )
        throw err 
      }
    },

    requestDelete(s) {
      const count = Number(s.teacher_count) || 0
      if (count > 0) {
        this.toast.error(
          `Tidak bisa hapus: masih diampu oleh ${count} guru. Hapus relasi dulu.`
        )
        return
      }

      this.askConfirm({
        title: 'Hapus Mapel?',
        message: `Hapus mapel "${s.name}"? (Akan dinonaktifkan, bukan dihapus permanen)`,
        confirmText: 'Ya, Hapus',
        variant: 'danger',
        onConfirm: () => this.doDeleteSubject(s),
      })
    },

    async doDeleteSubject(s) {
      try {
        await api.delete(`/api/school-admin/subjects/${s.id}`)
        this.toast.success('Mapel berhasil dinonaktifkan.')
        await this.fetchSubjects()
      } catch (err) {
        this.toast.error(
          'Gagal menghapus mapel: ' +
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
    <div class="flex items-start justify-between gap-3">
      <div>
        <h1 class="text-xl font-bold text-gray-800">Mata Pelajaran</h1>
        <p class="text-xs text-gray-500 mt-1">Kelola daftar mata pelajaran.</p>
      </div>
      <button
        @click="openAdd"
        class="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-xl bg-green-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-green-700 transition-colors"
      >
        <PlusIcon class="w-4 h-4" />
        Tambah Mapel
      </button>
    </div>

    <StatCards :items="statsItems" />

    <div class="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm space-y-4">
      <SubjectFilterBar
        v-model:search-query="searchQuery"
        v-model:filter-category="filterCategory"
        v-model:show-inactive="showInactive"
      />

      <div
        v-if="fetchError && !loading"
        class="rounded-2xl border border-red-200 bg-red-50 p-4 text-red-900 flex items-start gap-3"
      >
        <XCircleIcon class="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
        <div class="flex-1">
          <p class="text-xs font-semibold">{{ fetchError }}</p>
          <button
            @click="fetchSubjects"
            class="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-red-700 hover:underline"
          >
            <ArrowPathIcon class="w-3.5 h-3.5" /> Coba lagi
          </button>
        </div>
      </div>

      <template v-else>
        <SubjectTable
          :subjects="paginatedSubjects"
          :total-count="subjects.length"
          :start-index="startIndex"
          :loading="loading"
          :is-searching="!!searchQuery.trim()"
          @edit="openEdit"
          @toggle-active="requestToggleActive"
          @delete="requestDelete"
        />

        <SubjectPagination
          v-if="!loading && filteredSubjects.length > 0"
          v-model:current-page="currentPage"
          :total-pages="totalPages"
          :total-items="filteredSubjects.length"
          :items-per-page="ITEMS_PER_PAGE"
          item-label="mapel"
        />
      </template>
    </div>

    <SubjectFormModal
      :open="isFormOpen"
      :subject="editingSubject"
      @close="isFormOpen = false"
      @saved="handleSaved"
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