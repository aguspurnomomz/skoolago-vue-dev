<script>
import api from '@/lib/api'
import {
  PlusIcon,
  TrashIcon,
  CheckCircleIcon,
  XCircleIcon,
  XMarkIcon,
  ArrowPathIcon,
  Square3Stack3DIcon,
  UsersIcon,
  ExclamationCircleIcon,
} from '@heroicons/vue/24/outline'

const CLASS_OPTIONS = {
  SD: ['KELAS 1', 'KELAS 2', 'KELAS 3', 'KELAS 4', 'KELAS 5', 'KELAS 6'],
  SMP: ['KELAS 7', 'KELAS 8', 'KELAS 9'],
  SMA: ['KELAS 10', 'KELAS 11', 'KELAS 12'],
  SMK: ['KELAS 10', 'KELAS 11', 'KELAS 12'],
}
const CLASS_TYPE_OPTIONS = ['Umum', 'Inklusi']
const ITEMS_PER_PAGE = 10

const getDefaultClassName = (jenjang) => {
  switch (jenjang) {
    case 'SD': return 'KELAS 1'
    case 'SMP': return 'KELAS 7'
    default: return 'KELAS 10'
  }
}

const getDefaultLevel = (jenjang) => {
  switch (jenjang) {
    case 'SD': return '1'
    case 'SMP': return '7'
    default: return '10'
  }
}

const buildPageItems = (current, total) => {
  const pages = Array.from({ length: total }, (_, i) => i + 1).filter(
    (p) => p === 1 || p === total || Math.abs(p - current) <= 1
  )
  const items = []
  pages.forEach((p, i) => {
    if (i > 0) {
      const prev = pages[i - 1]
      if (prev !== undefined && p - prev > 1) items.push('...')
    }
    items.push(p)
  })
  return items
}

export default {
  name: 'ClassManagementPage',

  components: {
    PlusIcon,
    TrashIcon,
    CheckCircleIcon,
    XCircleIcon,
    XMarkIcon,
    ArrowPathIcon,
    Square3Stack3DIcon,
    UsersIcon,
    ExclamationCircleIcon,
  },

  setup() {
    return { ITEMS_PER_PAGE }
  },

  data() {
    return {
      classTypeOptions: CLASS_TYPE_OPTIONS,

      classes: [],
      academicYears: [],
      allSubClasses: [],
      schoolJenjang: '',
      loading: true,
      allSubClassesLoading: false,
      schoolInactive: false,
      activeTab: 'classes',
      successMessage: '',
      errorMessage: '',
      currentPageClasses: 1,
      currentPageSubClasses: 1,

      isModalOpen: false,
      formAcademicYearId: '',
      formName: '',
      formIsCustomName: false,
      formLevel: '',
      formClassType: 'Umum',
      formIsCustomType: false,
      formSubmitting: false,
      formError: '',

      isSubClassModalOpen: false,
      selectedClass: null,
      subClasses: [],
      subClassLoading: false,
      subClassSubmitting: false,
      subClassError: '',
      subName: '',
      subCapacity: 0,
      subNotes: '',
    }
  },

  computed: {
    totalPagesClasses() {
      return Math.ceil(this.classes.length / this.ITEMS_PER_PAGE)
    },
    startIndexClasses() {
      return (this.currentPageClasses - 1) * this.ITEMS_PER_PAGE
    },
    endIndexClasses() {
      return this.startIndexClasses + this.ITEMS_PER_PAGE
    },
    paginatedClasses() {
      return this.classes.slice(this.startIndexClasses, this.endIndexClasses)
    },
    pageItemsClasses() {
      return buildPageItems(this.currentPageClasses, this.totalPagesClasses)
    },

    totalPagesSubClasses() {
      return Math.ceil(this.allSubClasses.length / this.ITEMS_PER_PAGE)
    },
    startIndexSubClasses() {
      return (this.currentPageSubClasses - 1) * this.ITEMS_PER_PAGE
    },
    endIndexSubClasses() {
      return this.startIndexSubClasses + this.ITEMS_PER_PAGE
    },
    paginatedSubClasses() {
      return this.allSubClasses.slice(this.startIndexSubClasses, this.endIndexSubClasses)
    },
    pageItemsSubClasses() {
      return buildPageItems(this.currentPageSubClasses, this.totalPagesSubClasses)
    },

    classNameOptions() {
      return CLASS_OPTIONS[this.schoolJenjang || 'SD'] ?? CLASS_OPTIONS.SMP
    },
  },

  watch: {
    activeTab(tab) {
      this.currentPageClasses = 1
      this.currentPageSubClasses = 1
      if (tab === 'sub-classes') this.fetchAllSubClasses()
    },
   
    totalPagesClasses(total) {
      if (this.currentPageClasses > total) {
        this.currentPageClasses = Math.max(1, total)
      }
    },
    totalPagesSubClasses(total) {
      if (this.currentPageSubClasses > total) {
        this.currentPageSubClasses = Math.max(1, total)
      }
    },
  },

  mounted() {
    this.fetchData()
  },

  methods: {
    showSuccess(msg) {
      this.successMessage = msg
      this.errorMessage = ''
      setTimeout(() => (this.successMessage = ''), 4000)
    },
    showError(msg) {
      this.errorMessage = msg
      this.successMessage = ''
      setTimeout(() => (this.errorMessage = ''), 5000)
    },

    extractErrorMessage(err) {
      return err?.response?.data?.error || err?.message || 'Terjadi kesalahan.'
    },

    isSchoolInactiveError(err) {
      const status = err?.response?.status
      const message = this.extractErrorMessage(err).toLowerCase()
      return status === 403 && message.includes('dinonaktifkan')
    },

    async fetchData() {
      this.loading = true
      this.schoolInactive = false

      try {
        const [classRes, yearRes, profileRes] = await Promise.allSettled([
          api.get('/api/school-admin/classes'),
          api.get('/api/school-admin/academic-years'),
          api.get('/api/school-admin/profile'),
        ])

        // Kelas
        if (classRes.status === 'fulfilled') {
          this.classes = classRes.value.data?.classes ?? []
        } else {
          const err = classRes.reason
          console.error('[Classes] Gagal fetch:', this.extractErrorMessage(err))
          this.classes = []
          if (this.isSchoolInactiveError(err)) {
            this.schoolInactive = true
          } else {
            this.showError(this.extractErrorMessage(err))
          }
        }

        // Tahun akademik
        if (yearRes.status === 'fulfilled') {
          const raw = yearRes.value.data?.academic_years
          this.academicYears = Array.isArray(raw) ? raw : []
        } else {
          console.error('[Academic Years] Gagal fetch:', this.extractErrorMessage(yearRes.reason))
          this.academicYears = []
          if (!this.isSchoolInactiveError(yearRes.reason)) {
            this.showError('Gagal memuat data tahun akademik.')
          }
        }

        // Profil sekolah (jenjang)
        let jenjang = 'SD'
        if (profileRes.status === 'fulfilled') {
          jenjang = profileRes.value.data?.school?.jenjang || 'SD'
        } else {
          console.error('[Profile] Gagal fetch:', this.extractErrorMessage(profileRes.reason))
        }
        this.schoolJenjang = jenjang
      } catch (error) {
        console.error('[fetchData] Unexpected error:', error)
        this.showError('Terjadi kesalahan saat memuat data.')
      } finally {
        this.loading = false
      }
    },

    async fetchAllSubClasses() {
      this.allSubClassesLoading = true
      try {
        const res = await api.get('/api/school-admin/sub-classes')
        this.allSubClasses = res.data?.sub_classes ?? []
      } catch (error) {
        console.error('[All SubClasses] Gagal fetch:', error)
        this.allSubClasses = []
        if (this.isSchoolInactiveError(error)) {
          this.schoolInactive = true
        } else {
          this.showError('Gagal memuat daftar sub kelas.')
        }
      } finally {
        this.allSubClassesLoading = false
      }
    },

    goToClassPage(p) {
      if (typeof p === 'number') this.currentPageClasses = p
    },
    goToSubClassPage(p) {
      if (typeof p === 'number') this.currentPageSubClasses = p
    },

    handleOpenAddModal() {
      const jenjang = this.schoolJenjang || 'SD'
      this.formAcademicYearId = ''
      this.formName = getDefaultClassName(jenjang)
      this.formLevel = getDefaultLevel(jenjang)
      this.formClassType = 'Umum'
      this.formIsCustomName = false
      this.formIsCustomType = false
      this.formError = ''
      this.isModalOpen = true
    },

    toggleCustomName() {
      this.formIsCustomName = !this.formIsCustomName
      this.formName = this.formIsCustomName
        ? ''
        : getDefaultClassName(this.schoolJenjang || 'SD')
    },

    toggleCustomType() {
      this.formIsCustomType = !this.formIsCustomType
      this.formClassType = this.formIsCustomType ? '' : 'Umum'
    },

    handleClassNameChange() {
      const match = this.formName.match(/\d+/)
      if (match) this.formLevel = match[0]
    },

    async handleSubmitClass() {
      if (!this.formAcademicYearId) {
        this.formError = 'Silakan pilih Tahun Akademik terlebih dahulu.'
        return
      }
      if (!this.formName.trim()) {
        this.formError = 'Nama kelas tidak boleh kosong.'
        return
      }
      if (!this.formLevel.trim()) {
        this.formError = 'Tingkatan level tidak boleh kosong.'
        return
      }

      this.formSubmitting = true
      this.formError = ''

      try {
        await api.post('/api/school-admin/classes', {
          name: this.formName.trim(),
          level: this.formLevel.trim(),
          class_type: this.formClassType,
          academic_year_id: this.formAcademicYearId,
        })

        this.showSuccess('Data kelas berhasil ditambahkan!')
        this.isModalOpen = false
        await this.fetchData()
      } catch (error) {
        if (this.isSchoolInactiveError(error)) {
          this.schoolInactive = true
          this.isModalOpen = false
        } else {
          this.formError = 'Gagal menambah kelas: ' + this.extractErrorMessage(error)
        }
      } finally {
        this.formSubmitting = false
      }
    },

    async handleDeleteClass(id) {
      if (!confirm('Apakah Anda yakin ingin menghapus kelas ini? Semua sub kelas di dalamnya juga akan ikut terhapus.')) return

      try {
        await api.delete(`/api/school-admin/classes/${id}`)
        this.showSuccess('Kelas berhasil dihapus!')
        await this.fetchData()
        if (this.activeTab === 'sub-classes') await this.fetchAllSubClasses()
      } catch (error) {
        if (this.isSchoolInactiveError(error)) {
          this.schoolInactive = true
        } else {
          this.showError('Gagal menghapus kelas: ' + this.extractErrorMessage(error))
        }
      }
    },

    async fetchSubClasses(classGroupId) {
      this.subClassLoading = true
      this.subClassError = ''
      try {
        const res = await api.get(`/api/school-admin/classes/${classGroupId}/sub-classes`)
        this.subClasses = res.data?.sub_classes ?? []
      } catch (error) {
        console.error('[SubClass] Gagal fetch:', error)
        this.subClasses = []
        if (this.isSchoolInactiveError(error)) {
          this.schoolInactive = true
          this.isSubClassModalOpen = false
        } else {
          this.subClassError = this.extractErrorMessage(error) || 'Gagal memuat daftar sub kelas.'
        }
      } finally {
        this.subClassLoading = false
      }
    },

    async handleOpenSubClassModal(cls) {
      this.selectedClass = cls
      this.subName = ''
      this.subCapacity = 0
      this.subNotes = ''
      this.subClassError = ''
      this.subClasses = []
      this.isSubClassModalOpen = true
      await this.fetchSubClasses(cls.id)
    },

    async handleSubmitSubClass() {
      if (!this.selectedClass) return
      if (!this.subName.trim()) {
        this.subClassError = 'Nama sub kelas tidak boleh kosong.'
        return
      }

      this.subClassSubmitting = true
      this.subClassError = ''

      try {
        await api.post('/api/school-admin/sub-classes', {
          class_group_id: this.selectedClass.id,
          name: this.subName.trim(),
          capacity: Number(this.subCapacity) || 0,
          notes: this.subNotes.trim(),
        })

        this.subName = ''
        this.subCapacity = 0
        this.subNotes = ''
        await this.fetchSubClasses(this.selectedClass.id)
        if (this.activeTab === 'sub-classes') await this.fetchAllSubClasses()
        this.showSuccess('Sub kelas berhasil ditambahkan!')
      } catch (error) {
        if (this.isSchoolInactiveError(error)) {
          this.schoolInactive = true
          this.isSubClassModalOpen = false
        } else {
          this.subClassError = 'Gagal menambah sub kelas: ' + this.extractErrorMessage(error)
        }
      } finally {
        this.subClassSubmitting = false
      }
    },

    async handleDeleteSubClass(subId) {
      if (!confirm('Yakin ingin menghapus sub kelas ini?')) return

      try {
        await api.delete(`/api/school-admin/sub-classes/${subId}`)

        if (this.selectedClass && this.isSubClassModalOpen) {
          await this.fetchSubClasses(this.selectedClass.id)
        }
        if (this.activeTab === 'sub-classes') await this.fetchAllSubClasses()

        this.showSuccess('Sub kelas berhasil dihapus!')
      } catch (error) {
        if (this.isSchoolInactiveError(error)) {
          this.schoolInactive = true
          this.isSubClassModalOpen = false
        } else {
          this.showError('Gagal menghapus sub kelas: ' + this.extractErrorMessage(error))
        }
      }
    },
  },
}
</script>

<template>
  <div class="space-y-6">
    <div>
      <h1 class="text-xl font-bold text-gray-800">
        Kelola Kelas<span v-if="schoolJenjang"> ({{ schoolJenjang }})</span>
      </h1>
      <p class="text-xs text-gray-500 mt-1">
        Manajemen kelas dan struktur rombongan belajar berdasarkan jenjang.
      </p>
    </div>

    <Teleport to="body">
      <div class="pointer-events-none fixed right-4 top-4 z-[60] w-[calc(100%-2rem)] max-w-sm space-y-2">
        <div v-if="successMessage" class="pointer-events-auto flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-900 shadow-lg">
          <CheckCircleIcon class="w-5 h-5 text-green-600 shrink-0" />
          <span class="text-xs font-semibold">{{ successMessage }}</span>
        </div>
        <div v-if="errorMessage" class="pointer-events-auto flex items-center gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-red-900 shadow-lg">
          <XCircleIcon class="w-5 h-5 text-red-500 shrink-0" />
          <span class="text-xs font-semibold">{{ errorMessage }}</span>
        </div>
      </div>
    </Teleport>

    <div v-if="schoolInactive" class="rounded-2xl border border-red-200 bg-red-50 p-8 text-center">
      <div class="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-full bg-red-100">
        <ExclamationCircleIcon class="w-7 h-7 text-red-600" />
      </div>
      <h3 class="text-base font-bold text-red-900 mb-2">Sekolah Anda Sedang Dinonaktifkan</h3>
      <p class="text-xs text-red-700 mb-1 max-w-md mx-auto">
        Akses ke fitur Kelola Kelas untuk sementara waktu ditutup.
      </p>
      <p class="text-xs text-red-700 max-w-md mx-auto">
        Silakan hubungi administrator untuk informasi lebih lanjut.
      </p>
    </div>

    <div v-else class="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm space-y-4">
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-gray-200">
        <div class="flex gap-2">
          <button
            @click="activeTab = 'classes'"
            :class="[
              'rounded-xl px-4 py-2 text-xs font-semibold transition-colors',
              activeTab === 'classes' ? 'bg-green-600 text-white' : 'border border-gray-200 text-gray-500 hover:bg-gray-50',
            ]"
          >
            Daftar Kelas
          </button>
          <button
            @click="activeTab = 'sub-classes'"
            :class="[
              'rounded-xl px-4 py-2 text-xs font-semibold transition-colors',
              activeTab === 'sub-classes' ? 'bg-green-600 text-white' : 'border border-gray-200 text-gray-500 hover:bg-gray-50',
            ]"
          >
            Daftar Sub Kelas
          </button>
        </div>

        <button
          v-if="activeTab === 'classes'"
          @click="handleOpenAddModal"
          class="inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-green-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-green-700 transition-colors"
        >
          <PlusIcon class="w-4 h-4" />
          Tambah Kelas
        </button>
        <button
          v-else
          @click="fetchAllSubClasses"
          :disabled="allSubClassesLoading"
          class="inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
        >
          <ArrowPathIcon :class="['w-4 h-4', allSubClassesLoading ? 'animate-spin' : '']" />
          Muat Ulang
        </button>
      </div>

      <template v-if="activeTab === 'classes'">
        <div v-if="loading" class="text-center text-xs text-gray-500 py-8">
          Memuat daftar kelas...
        </div>

        <div v-else-if="classes.length === 0" class="text-center py-12 text-gray-500 text-xs">
          Belum ada data kelas yang terdaftar. Silakan buat master kelas baru.
        </div>

        <div v-else class="overflow-x-auto">
          <table class="w-full min-w-[800px] whitespace-nowrap text-left border-collapse text-sm">
            <thead>
              <tr class="border-b border-gray-200 bg-gray-50 text-xs text-gray-500 uppercase tracking-wider">
                <th class="py-3 px-4">No</th>
                <th class="py-3 px-4">Nama Sekolah</th>
                <th class="py-3 px-4">Kelas</th>
                <th class="py-3 px-4">Tipe Kelas</th>
                <th class="py-3 px-4">Tahun Akademik</th>
                <th class="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-200">
              <tr v-for="(cls, index) in paginatedClasses" :key="cls.id" class="hover:bg-gray-50">
                <td class="py-3 px-4 text-gray-500">{{ startIndexClasses + index + 1 }}</td>
                <td class="py-3 px-4 font-medium text-gray-800">{{ cls.school_name || '-' }}</td>
                <td class="py-3 px-4 font-semibold text-gray-800">{{ cls.name }}</td>
                <td class="py-3 px-4">
                  <span class="inline-flex items-center rounded-md bg-emerald-50 px-2 py-1 text-xs font-medium text-emerald-700">
                    {{ cls.class_type }}
                  </span>
                </td>
                <td class="py-3 px-4">{{ cls.academic_year_name }} - Semester {{ cls.semester }}</td>
                <td class="py-3 px-4 text-right">
                  <div class="flex items-center justify-end gap-1">
                    <button
                      @click="handleOpenSubClassModal(cls)"
                      class="inline-flex h-8 w-8 items-center justify-center rounded-lg text-blue-500 hover:bg-blue-50 transition-colors"
                      title="Kelola Sub Kelas"
                    >
                      <Square3Stack3DIcon class="w-4 h-4" />
                    </button>
                    <button
                      @click="handleDeleteClass(cls.id)"
                      class="inline-flex h-8 w-8 items-center justify-center rounded-lg text-red-500 hover:bg-red-50 transition-colors"
                      title="Hapus Kelas"
                    >
                      <TrashIcon class="w-4 h-4" />
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>

          <div class="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-gray-200 mt-4 whitespace-normal">
            <p class="text-[11px] text-gray-500">
              Halaman <strong>{{ currentPageClasses }}</strong> dari <strong>{{ totalPagesClasses || 1 }}</strong>
              · Menampilkan <strong>{{ classes.length === 0 ? 0 : startIndexClasses + 1 }}</strong>–
              <strong>{{ Math.min(endIndexClasses, classes.length) }}</strong> dari
              <strong>{{ classes.length }}</strong> kelas
            </p>
            <div class="flex flex-wrap items-center gap-1">
              <button
                @click="currentPageClasses = Math.max(1, currentPageClasses - 1)"
                :disabled="currentPageClasses === 1"
                class="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                ← Prev
              </button>
              <template v-for="(item, idx) in pageItemsClasses" :key="typeof item === 'number' ? item : `gap-${idx}`">
                <span v-if="typeof item !== 'number'" class="px-1 text-xs text-gray-400">...</span>
                <button
                  v-else
                  @click="goToClassPage(item)"
                  :class="[
                    'min-w-[32px] rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors',
                    currentPageClasses === item ? 'bg-green-600 text-white' : 'border border-gray-200 bg-white text-gray-700 hover:bg-gray-50',
                  ]"
                >
                  {{ item }}
                </button>
              </template>
              <button
                @click="currentPageClasses = Math.min(totalPagesClasses, currentPageClasses + 1)"
                :disabled="currentPageClasses === totalPagesClasses || totalPagesClasses === 0"
                class="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Next →
              </button>
            </div>
          </div>
        </div>
      </template>

      <template v-else>
        <div v-if="allSubClassesLoading && allSubClasses.length === 0" class="text-center text-xs text-gray-500 py-8">
          Memuat daftar sub kelas...
        </div>

        <div v-else-if="allSubClasses.length === 0" class="text-center py-12 text-gray-500 text-xs">
          <Square3Stack3DIcon class="w-8 h-8 mx-auto mb-3 opacity-50" />
          <p class="font-semibold text-gray-800 mb-1">Belum Ada Sub Kelas</p>
          <p>
            Buka tab <strong>Daftar Kelas</strong>, lalu klik ikon
            <Square3Stack3DIcon class="w-3 h-3 inline align-text-bottom" />
            di kolom Aksi untuk mengelola sub kelas.
          </p>
        </div>

        <div v-else class="overflow-x-auto">
          <table class="w-full min-w-[900px] whitespace-nowrap text-left border-collapse text-sm">
            <thead>
              <tr class="border-b border-gray-200 bg-gray-50 text-xs text-gray-500 uppercase tracking-wider">
                <th class="py-3 px-4">No</th>
                <th class="py-3 px-4">Sub Kelas</th>
                <th class="py-3 px-4">Master Kelas</th>
                <th class="py-3 px-4">Tipe</th>
                <th class="py-3 px-4">Tahun Akademik</th>
                <th class="py-3 px-4">Kapasitas</th>
                <th class="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-200">
              <tr v-for="(sub, index) in paginatedSubClasses" :key="sub.id" class="hover:bg-gray-50">
                <td class="py-3 px-4 text-gray-500">{{ startIndexSubClasses + index + 1 }}</td>
                <td class="py-3 px-4">
                  <div class="flex items-center gap-2">
                    <span class="font-semibold text-gray-800">{{ sub.name }}</span>
                    <span v-if="!sub.is_active" class="text-[10px] px-1.5 py-0.5 bg-red-50 text-red-600 rounded">Nonaktif</span>
                  </div>
                  <p v-if="sub.notes" class="text-[10px] text-gray-500 italic mt-0.5">"{{ sub.notes }}"</p>
                </td>
                <td class="py-3 px-4 font-medium text-gray-800">{{ sub.class_group_name }}</td>
                <td class="py-3 px-4">
                  <span class="inline-flex items-center rounded-md bg-emerald-50 px-2 py-1 text-xs font-medium text-emerald-700">
                    {{ sub.class_group_type }}
                  </span>
                </td>
                <td class="py-3 px-4 text-xs text-gray-500">{{ sub.academic_year_name }} - Semester {{ sub.semester }}</td>
                <td class="py-3 px-4">
                  <span v-if="sub.capacity > 0" class="inline-flex items-center gap-1 text-xs">
                    <UsersIcon class="w-3 h-3 text-gray-500" />
                    {{ sub.capacity }}
                  </span>
                  <span v-else class="text-xs text-gray-400">-</span>
                </td>
                <td class="py-3 px-4 text-right">
                  <div class="flex items-center justify-end gap-1">
                    <button
                      @click="handleDeleteSubClass(sub.id)"
                      class="inline-flex h-8 w-8 items-center justify-center rounded-lg text-red-500 hover:bg-red-50 transition-colors"
                      title="Hapus Sub Kelas"
                    >
                      <TrashIcon class="w-4 h-4" />
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>

          <!-- Paginasi Sub Kelas -->
          <div class="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-gray-200 mt-4 whitespace-normal">
            <p class="text-[11px] text-gray-500">
              Halaman <strong>{{ currentPageSubClasses }}</strong> dari <strong>{{ totalPagesSubClasses || 1 }}</strong>
              · Menampilkan <strong>{{ allSubClasses.length === 0 ? 0 : startIndexSubClasses + 1 }}</strong>–
              <strong>{{ Math.min(endIndexSubClasses, allSubClasses.length) }}</strong> dari
              <strong>{{ allSubClasses.length }}</strong> sub kelas
            </p>
            <div class="flex flex-wrap items-center gap-1">
              <button
                @click="currentPageSubClasses = Math.max(1, currentPageSubClasses - 1)"
                :disabled="currentPageSubClasses === 1"
                class="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                ← Prev
              </button>
              <template v-for="(item, idx) in pageItemsSubClasses" :key="typeof item === 'number' ? item : `gap-${idx}`">
                <span v-if="typeof item !== 'number'" class="px-1 text-xs text-gray-400">...</span>
                <button
                  v-else
                  @click="goToSubClassPage(item)"
                  :class="[
                    'min-w-[32px] rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors',
                    currentPageSubClasses === item ? 'bg-green-600 text-white' : 'border border-gray-200 bg-white text-gray-700 hover:bg-gray-50',
                  ]"
                >
                  {{ item }}
                </button>
              </template>
              <button
                @click="currentPageSubClasses = Math.min(totalPagesSubClasses, currentPageSubClasses + 1)"
                :disabled="currentPageSubClasses === totalPagesSubClasses || totalPagesSubClasses === 0"
                class="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Next →
              </button>
            </div>
          </div>
        </div>
      </template>
    </div>


    <div v-if="isModalOpen" class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div class="flex w-full max-w-md max-h-[90vh] flex-col overflow-hidden rounded-2xl bg-white shadow-xl">
        <!-- Header (tetap di atas) -->
        <div class="flex shrink-0 items-center justify-between border-b border-gray-200 px-6 py-4">
          <h3 class="text-sm font-bold text-gray-800">
            Tambah Data Kelas<span v-if="schoolJenjang"> ({{ schoolJenjang }})</span>
          </h3>
          <button type="button" @click="isModalOpen = false" class="text-gray-400 hover:text-gray-600">
            <XMarkIcon class="w-5 h-5" />
          </button>
        </div>

        <form @submit.prevent="handleSubmitClass" class="flex min-h-0 flex-1 flex-col">
          <!-- Body (scroll) -->
          <div class="flex-1 space-y-4 overflow-y-auto px-6 py-5">
            <div v-if="formError" class="rounded-xl border border-red-200 bg-red-50 p-3 flex items-start gap-2">
              <XCircleIcon class="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
              <span class="text-[11px] text-red-800 font-medium">{{ formError }}</span>
            </div>

            <!-- Tahun Akademik -->
            <div>
              <label class="block text-xs font-semibold text-gray-600 mb-1">Tahun Akademik *</label>
              <select
                v-model="formAcademicYearId"
                :disabled="loading"
                class="w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-green-500"
                required
              >
                <option value="">
                  {{
                    loading
                      ? 'Memuat tahun akademik...'
                      : academicYears.length === 0
                        ? '-- Belum ada tahun akademik --'
                        : 'Pilih Tahun Akademik'
                  }}
                </option>
                <option v-for="ay in academicYears" :key="ay.id" :value="ay.id">
                  {{ ay.name }} - Semester {{ ay.semester }}{{ ay.is_active ? ' (Aktif)' : '' }}
                </option>
              </select>
              <p v-if="academicYears.length === 0 && !loading" class="text-[10px] text-amber-600 mt-1">
                Belum ada tahun akademik. Silakan tambahkan terlebih dahulu di menu Tahun Akademik.
              </p>
            </div>

            <template v-if="formAcademicYearId">
              <!-- Nama Kelas -->
              <div>
                <div class="flex items-center justify-between mb-1">
                  <label class="text-xs font-semibold text-gray-600">Pilih atau Ketik Kelas *</label>
                  <button type="button" @click="toggleCustomName" class="text-[10px] font-medium text-green-600 hover:underline">
                    {{ formIsCustomName ? 'Gunakan Pilihan Default' : '+ Ketik Manual' }}
                  </button>
                </div>
                <input
                  v-if="formIsCustomName"
                  v-model="formName"
                  type="text"
                  placeholder="Contoh: KELAS KHUSUS"
                  class="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-green-500"
                  required
                />
                <select
                  v-else
                  v-model="formName"
                  @change="handleClassNameChange"
                  class="w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-green-500"
                  required
                >
                  <option v-for="opt in classNameOptions" :key="opt" :value="opt">{{ opt }}</option>
                </select>
              </div>

              <!-- Level -->
              <div>
                <label class="block text-xs font-semibold text-gray-600 mb-1">Tingkatan Level *</label>
                <input
                  v-model="formLevel"
                  type="text"
                  placeholder="Contoh: 7"
                  class="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-green-500"
                  required
                />
              </div>

              <!-- Tipe Kelas -->
              <div>
                <div class="flex items-center justify-between mb-1">
                  <label class="text-xs font-semibold text-gray-600">Tipe Kelas *</label>
                  <button type="button" @click="toggleCustomType" class="text-[10px] font-medium text-green-600 hover:underline">
                    {{ formIsCustomType ? 'Gunakan Pilihan Default' : '+ Ketik Manual' }}
                  </button>
                </div>
                <input
                  v-if="formIsCustomType"
                  v-model="formClassType"
                  type="text"
                  placeholder="Contoh: Kelas Internasional"
                  class="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-green-500"
                  required
                />
                <select
                  v-else
                  v-model="formClassType"
                  class="w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-green-500"
                  required
                >
                  <option v-for="opt in classTypeOptions" :key="opt" :value="opt">{{ opt }}</option>
                </select>
              </div>
            </template>
          </div>

          <div class="flex shrink-0 justify-end gap-3 border-t border-gray-200 bg-white px-6 py-4">
            <button type="button" @click="isModalOpen = false" class="rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-xs font-semibold text-gray-600 hover:bg-gray-50">Batal</button>
            <button
              type="submit"
              :disabled="formSubmitting || !formAcademicYearId"
              class="inline-flex items-center gap-2 rounded-xl bg-green-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <ArrowPathIcon v-if="formSubmitting" class="w-4 h-4 animate-spin" />
              {{ formSubmitting ? 'Menyimpan...' : 'Simpan Kelas' }}
            </button>
          </div>
        </form>
      </div>
    </div>

    <div v-if="isSubClassModalOpen && selectedClass" class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div class="flex w-full max-w-2xl max-h-[90vh] flex-col overflow-hidden rounded-2xl bg-white shadow-xl">
        <!-- Header (tetap di atas) -->
        <div class="flex shrink-0 items-center justify-between border-b border-gray-200 px-6 py-4">
          <div>
            <h3 class="text-sm font-bold text-gray-800 flex items-center gap-2">
              <Square3Stack3DIcon class="w-4 h-4 text-green-600" />
              Kelola Sub Kelas
            </h3>
            <p class="text-[11px] text-gray-500 mt-0.5">
              {{ selectedClass.name }} • {{ selectedClass.class_type }} • Semester {{ selectedClass.semester }}
            </p>
          </div>
          <button type="button" @click="isSubClassModalOpen = false" class="text-gray-400 hover:text-gray-600">
            <XMarkIcon class="w-5 h-5" />
          </button>
        </div>

        <div class="flex-1 space-y-4 overflow-y-auto px-6 py-5">
          <div v-if="subClassError" class="rounded-xl border border-red-200 bg-red-50 p-3 flex items-center gap-2">
            <XCircleIcon class="w-4 h-4 text-red-500 shrink-0" />
            <span class="text-[11px] text-red-800 font-medium">{{ subClassError }}</span>
          </div>

          <form @submit.prevent="handleSubmitSubClass" class="space-y-3 rounded-xl border border-gray-200 bg-gray-50 p-4">
            <h4 class="text-xs font-bold text-gray-800">Tambah Sub Kelas Baru</h4>

            <div class="grid grid-cols-1 gap-3 md:grid-cols-3">
              <div class="min-w-0 md:col-span-2">
                <label class="block text-[10px] font-semibold text-gray-600 mb-1">Nama Sub Kelas *</label>
                <input
                  v-model="subName"
                  type="text"
                  placeholder="Contoh: 7 IPA 1, 7A, IPA Unggulan"
                  class="w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-green-500"
                  required
                />
              </div>
              <div class="min-w-0">
                <label class="block text-[10px] font-semibold text-gray-600 mb-1">Kapasitas</label>
                <input
                  v-model.number="subCapacity"
                  type="number"
                  min="0"
                  placeholder="0"
                  class="w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-green-500"
                />
              </div>
            </div>

            <div>
              <label class="block text-[10px] font-semibold text-gray-600 mb-1">Catatan (opsional)</label>
              <input
                v-model="subNotes"
                type="text"
                placeholder="Contoh: Kelas unggulan bidang MIPA"
                class="w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-green-500"
              />
            </div>

            <div class="flex justify-end">
              <button
                type="submit"
                :disabled="subClassSubmitting"
                class="inline-flex items-center gap-2 rounded-xl bg-green-600 px-4 py-2 text-xs font-semibold text-white hover:bg-green-700 disabled:opacity-50"
              >
                <ArrowPathIcon v-if="subClassSubmitting" class="w-3.5 h-3.5 animate-spin" />
                <PlusIcon v-else class="w-3.5 h-3.5" />
                {{ subClassSubmitting ? 'Menyimpan...' : 'Tambah Sub Kelas' }}
              </button>
            </div>
          </form>

          <div class="space-y-2">
            <div class="flex items-center justify-between">
              <h4 class="text-xs font-bold text-gray-800">Daftar Sub Kelas ({{ subClasses.length }})</h4>
              <button
                type="button"
                @click="selectedClass && fetchSubClasses(selectedClass.id)"
                class="text-[10px] font-medium text-green-600 hover:underline"
              >
                Muat Ulang
              </button>
            </div>

            <div v-if="subClassLoading" class="text-center py-8 text-gray-500 text-xs">Memuat sub kelas...</div>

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
                  @click="handleDeleteSubClass(sub.id)"
                  class="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-red-500 hover:bg-red-50 transition-colors"
                  title="Hapus Sub Kelas"
                >
                  <TrashIcon class="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>