<script>
import api from '@/lib/api'
import { useToast } from '@/composables/useToast'
import ConfirmDialog from '@/components/ConfirmDialog.vue'
import ReasonPromptModal from '@/components/teachers/ReasonPromptModal.vue'
import TeacherStatsCards from '@/components/teachers/TeacherStatsCards.vue'
import TeacherTable from '@/components/teachers/TeacherTable.vue'
import TeacherPagination from '@/components/teachers/TeacherPagination.vue'
import AddTeacherModal from '@/components/teachers/AddTeacherModal.vue'
import EditTeacherModal from '@/components/teachers/EditTeacherModal.vue'
import RoleManagementModal from '@/components/teachers/RoleManagementModal.vue'
import SubjectManagementModal from '@/components/teachers/SubjectManagementModal.vue'
import {
  UserPlusIcon,
  MagnifyingGlassIcon,
  XCircleIcon,
  ArrowPathIcon,
} from '@heroicons/vue/24/outline'

const ITEMS_PER_PAGE = 10

export default {
  name: 'TeacherManagementPage',

  components: {
    ConfirmDialog,
    ReasonPromptModal,
    TeacherStatsCards,
    TeacherTable,
    TeacherPagination,
    AddTeacherModal,
    EditTeacherModal,
    RoleManagementModal,
    SubjectManagementModal,
    UserPlusIcon,
    MagnifyingGlassIcon,
    XCircleIcon,
    ArrowPathIcon,
  },

  setup() {
    const toast = useToast()
    return { toast, ITEMS_PER_PAGE }
  },

  data() {
    return {
      teachers: [],
      schoolRoles: [],
      loading: true,
      fetchError: '',
      searchQuery: '',
      currentPage: 1,

      isAddOpen: false,
      isEditOpen: false,
      editTeacher: null,
      isRoleOpen: false,
      roleTeacher: null,
      isSubjectOpen: false,
      subjectTeacher: null,

      removeTarget: null,
      removeLoading: false,
      reasonState: {
        open: false,
        onConfirm: null,
      },
    }
  },

  computed: {
    filteredTeachers() {
      if (!this.searchQuery.trim()) return this.teachers
      const q = this.searchQuery.toLowerCase()
      return this.teachers.filter(
        (t) =>
          (t.nama_guru || '').toLowerCase().includes(q) ||
          (t.email || '').toLowerCase().includes(q) ||
          (t.nip_guru || '').toLowerCase().includes(q)
      )
    },

    totalPages() {
      return Math.max(1, Math.ceil(this.filteredTeachers.length / this.ITEMS_PER_PAGE))
    },

    startIndex() {
      return (this.currentPage - 1) * this.ITEMS_PER_PAGE
    },

    paginatedTeachers() {
      return this.filteredTeachers.slice(
        this.startIndex,
        this.startIndex + this.ITEMS_PER_PAGE
      )
    },

    activeTeachers() {
      return this.teachers.filter((t) => t.is_active)
    },

    inactiveTeachers() {
      return this.teachers.filter((t) => !t.is_active)
    },
  },

  watch: {
    searchQuery() {
      this.currentPage = 1
    },
    totalPages(tp) {
      if (this.currentPage > tp) this.currentPage = tp
    },
  },

  mounted() {
    this.fetchTeachers()
    this.fetchSchoolRoles()
  },

  methods: {
    async fetchTeachers() {
      this.loading = true
      this.fetchError = ''
      try {
        const res = await api.get('/api/school-admin/teachers')
        this.teachers = res.data?.teachers ?? []
      } catch (err) {
        console.error('[Teachers] Gagal fetch:', err)
        this.teachers = []
        this.fetchError =
          err.response?.data?.error || 'Gagal memuat data guru. Periksa koneksi Anda.'
      } finally {
        this.loading = false
      }
    },

    async fetchSchoolRoles() {
      try {
        const res = await api.get('/api/school-admin/school-roles')
        this.schoolRoles = res.data?.roles ?? []
      } catch (err) {
        console.error('[Roles] Gagal fetch:', err)
        // Fallback minimal
        this.schoolRoles = [
          { code: 'teacher', label: 'Guru' },
          { code: 'homeroom_teacher', label: 'Wali Kelas' },
          { code: 'vice_principal', label: 'Wakil Kepala Sekolah' },
        ]
      }
    },

    openAdd() {
      this.isAddOpen = true
    },

    openEdit(t) {
      this.editTeacher = t
      this.isEditOpen = true
    },

    openRole(t) {
      this.roleTeacher = t
      this.isRoleOpen = true
    },

    openSubject(t) {
      this.subjectTeacher = t
      this.isSubjectOpen = true
    },

    requestRemove(teacher) {
      this.removeTarget = teacher
      this.reasonState = {
        open: true,
        onConfirm: (reason) => this.performRemove(teacher, reason),
      }
    },

    closeReason() {
      this.reasonState.open = false
      this.reasonState.onConfirm = null
      this.removeTarget = null
    },

    async performRemove(teacher, reason) {
      this.removeLoading = true
      try {
        await api.delete(`/api/school-admin/teachers/${teacher.teacher_id}`, {
          data: { reason },
        })
        this.toast.success('Guru berhasil dikeluarkan dari sekolah.')
        await this.fetchTeachers()
        this.closeReason()
      } catch (err) {
        this.toast.error(
          'Gagal mengeluarkan guru: ' +
            (err.response?.data?.error || err.message || 'Unknown error')
        )
      } finally {
        this.removeLoading = false
      }
    },

    handleRemoveConfirm(reason) {
      this.reasonState.onConfirm?.(reason)
    },

    handleCreated(payload) {
      if (payload.type === 'new_account') {
        this.toast.success(payload.message)
      } else if (payload.type === 'existing_account' || payload.type === 'success') {
        this.toast.success(payload.message)
        this.fetchTeachers()
      } else if (payload.type === 'copy_success') {
        this.toast.success(payload.message)
      } else if (payload.type === 'copy_error') {
        this.toast.error(payload.message)
      }
    },

    handleAddClose() {
      this.isAddOpen = false
      this.fetchTeachers() 
    },

    handleTeacherUpdated() {
      this.fetchTeachers()
      this.toast.success('Data guru berhasil diperbarui.')
    },
  },
}
</script>

<template>
  <div class="space-y-6">
    <!-- Header -->
    <div class="flex items-start justify-between gap-3">
      <div>
        <h1 class="text-xl font-bold text-gray-800">Manajemen Guru</h1>
        <p class="text-xs text-gray-500 mt-1">Kelola guru yang terdaftar di sekolah Anda.</p>
      </div>
      <button
        @click="openAdd"
        class="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-xl bg-green-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-green-700 transition-colors"
      >
        <UserPlusIcon class="w-4 h-4" />
        Tambah Guru
      </button>
    </div>

    <!-- Statistik -->
    <TeacherStatsCards
      :total="teachers.length"
      :active="activeTeachers.length"
      :inactive="inactiveTeachers.length"
    />


    <div class="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm space-y-4">
      <div class="flex items-center gap-2 pb-4 border-b border-gray-200">
        <div class="relative w-full sm:w-auto">
          <MagnifyingGlassIcon class="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            v-model="searchQuery"
            type="text"
            placeholder="Cari nama / email / NIP..."
            class="pl-9 pr-3 py-2 rounded-xl border border-gray-200 text-xs outline-none focus:border-green-500 w-full sm:w-72"
          />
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
            @click="fetchTeachers"
            class="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-red-700 hover:underline"
          >
            <ArrowPathIcon class="w-3.5 h-3.5" /> Coba lagi
          </button>
        </div>
      </div>

      <template v-else>
        <TeacherTable
          :teachers="paginatedTeachers"
          :total-count="teachers.length"
          :start-index="startIndex"
          :loading="loading"
          :search-query="searchQuery"
          @edit="openEdit"
          @manage-roles="openRole"
          @manage-subjects="openSubject"
          @remove="requestRemove"
        />

        <TeacherPagination
          v-if="!loading && filteredTeachers.length > 0"
          v-model:current-page="currentPage"
          :total-pages="totalPages"
          :total-items="filteredTeachers.length"
          :items-per-page="ITEMS_PER_PAGE"
        />
      </template>
    </div>

    <!-- Modals -->
    <AddTeacherModal
      :open="isAddOpen"
      :school-roles="schoolRoles"
      @close="handleAddClose"
      @created="handleCreated"
    />

    <EditTeacherModal
      :open="isEditOpen"
      :teacher="editTeacher"
      :school-roles="schoolRoles"
      @close="isEditOpen = false"
      @updated="handleTeacherUpdated"
    />

    <RoleManagementModal
      :open="isRoleOpen"
      :teacher="roleTeacher"
      :school-roles="schoolRoles"
      @close="isRoleOpen = false"
    />

    <SubjectManagementModal
      :open="isSubjectOpen"
      :teacher="subjectTeacher"
      @close="isSubjectOpen = false"
    />

    <ReasonPromptModal
      :open="reasonState.open"
      title="Keluarkan Guru?"
      :message="removeTarget ? `Yakin ingin mengeluarkan ${removeTarget.nama_guru} dari sekolah?` : ''"
      confirm-text="Ya, Keluarkan"
      :reason-required="true"
      :loading="removeLoading"
      reason-placeholder="Contoh: Pindah tugas, pensiun, dll."
      @confirm="handleRemoveConfirm"
      @cancel="closeReason"
    />
  </div>
</template>