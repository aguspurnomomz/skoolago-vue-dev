<script>
import axios from 'axios'
import { supabase } from '../../lib/supabase'
import {
  PlusIcon,
  MagnifyingGlassIcon,
  DocumentTextIcon,
  EllipsisVerticalIcon,
  PencilSquareIcon,
  TrashIcon,
  RocketLaunchIcon,
  ArchiveBoxIcon,
  EyeIcon,
  ClockIcon,
  UsersIcon,
  TrophyIcon,
  CheckCircleIcon,
  MinusCircleIcon,
  ExclamationCircleIcon,
} from '@heroicons/vue/24/outline'

const EXAM_TYPE_LABELS = {
  regular: 'Ulangan Harian',
  quiz: 'Quiz',
  uts: 'UTS',
  uas: 'UAS',
  tryout: 'Try Out',
  remedial: 'Remedial',
}

const STATUS_CONFIG = {
  draft: {
    label: 'Draft',
    bg: 'bg-slate-100',
    text: 'text-slate-600',
    icon: MinusCircleIcon,
    dot: 'bg-slate-400',
  },
  published: {
    label: 'Published',
    bg: 'bg-emerald-50',
    text: 'text-emerald-700',
    icon: CheckCircleIcon,
    dot: 'bg-emerald-500',
  },
  archived: {
    label: 'Archived',
    bg: 'bg-amber-50',
    text: 'text-amber-700',
    icon: ArchiveBoxIcon,
    dot: 'bg-amber-500',
  },
}

export default {
  name: 'ExamListPage',

  components: {
    PlusIcon,
    MagnifyingGlassIcon,
    DocumentTextIcon,
    EllipsisVerticalIcon,
    PencilSquareIcon,
    TrashIcon,
    RocketLaunchIcon,
    ArchiveBoxIcon,
    EyeIcon,
    ClockIcon,
    UsersIcon,
    TrophyIcon,
    CheckCircleIcon,
    MinusCircleIcon,
    ExclamationCircleIcon,
  },

  data() {
    return {
      exams: [],
      loading: true,
      error: null,
      statusFilter: 'all',
      search: '',
      openMenuId: null,
      actionLoading: null,
      schoolInactive: false,
      confirmDelete: null,
      confirmArchive: null,

      apiUrl: import.meta.env.VITE_API_URL,
      searchTimeout: null,

      // Konstanta untuk template
      EXAM_TYPE_LABELS,
      STATUS_CONFIG,
    }
  },

  computed: {
    stats() {
      return {
        all: this.exams.length,
        draft: this.exams.filter((e) => e.status === 'draft').length,
        published: this.exams.filter((e) => e.status === 'published').length,
        archived: this.exams.filter((e) => e.status === 'archived').length,
      }
    },
  },

  watch: {
    statusFilter() {
      this.fetchExams()
    },
    search() {
      clearTimeout(this.searchTimeout)
      this.searchTimeout = setTimeout(() => {
        this.fetchExams()
      }, 300)
    },
    openMenuId(newVal) {
      if (newVal) {
        document.addEventListener('click', this.closeMenu)
      } else {
        document.removeEventListener('click', this.closeMenu)
      }
    },
  },

  mounted() {
    this.fetchExams()
  },

  beforeUnmount() {
    document.removeEventListener('click', this.closeMenu)
    clearTimeout(this.searchTimeout)
  },

  methods: {
    // --- Helpers ---
    extractErrorMessage(err) {
      return err?.response?.data?.error || err?.message || 'Terjadi kesalahan.'
    },

    isSchoolInactiveError(err) {
      const status = err?.response?.status
      const message = this.extractErrorMessage(err).toLowerCase()
      return status === 403 && message.includes('dinonaktifkan')
    },

    closeMenu() {
      this.openMenuId = null
    },

    formatDate(iso) {
      const d = new Date(iso)
      return d.toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    },

    getStatusIcon(status) {
      return this.STATUS_CONFIG[status]?.icon || MinusCircleIcon
    },

    // --- Fetch & Actions ---
    async fetchExams() {
      this.loading = true
      this.error = null
      try {
        const { data: { session } } = await supabase.auth.getSession()
        const params = {}
        if (this.statusFilter !== 'all') params.status = this.statusFilter
        if (this.search.trim()) params.search = this.search.trim()

        const res = await axios.get(`${this.apiUrl}/api/school-admin/exams`, {
          params,
          headers: { Authorization: `Bearer ${session?.access_token}` },
        })
        this.exams = res.data.exams || []
        this.schoolInactive = false
      } catch (e) {
        if (this.isSchoolInactiveError(e)) {
          this.schoolInactive = true
        } else {
          this.error = this.extractErrorMessage(e)
        }
      } finally {
        this.loading = false
      }
    },

    async handlePublish(exam) {
      if (!confirm(`Publikasikan ujian "${exam.title}"? Setelah dipublish, ujian tidak bisa diedit.`)) return
      this.actionLoading = exam.id
      try {
        const { data: { session } } = await supabase.auth.getSession()
        await axios.patch(
          `${this.apiUrl}/api/school-admin/exams/${exam.id}/publish`,
          {},
          { headers: { Authorization: `Bearer ${session?.access_token}` } }
        )
        await this.fetchExams()
      } catch (e) {
        if (this.isSchoolInactiveError(e)) {
          this.schoolInactive = true
        } else {
          alert(this.extractErrorMessage(e))
        }
      } finally {
        this.actionLoading = null
      }
    },

    async handleArchive() {
      if (!this.confirmArchive) return
      this.actionLoading = this.confirmArchive.id
      try {
        const { data: { session } } = await supabase.auth.getSession()
        await axios.patch(
          `${this.apiUrl}/api/school-admin/exams/${this.confirmArchive.id}/archive`,
          {},
          { headers: { Authorization: `Bearer ${session?.access_token}` } }
        )
        this.confirmArchive = null
        await this.fetchExams()
      } catch (e) {
        if (this.isSchoolInactiveError(e)) {
          this.schoolInactive = true
          this.confirmArchive = null
        } else {
          alert(this.extractErrorMessage(e))
        }
      } finally {
        this.actionLoading = null
      }
    },

    async handleDelete() {
      if (!this.confirmDelete) return
      this.actionLoading = this.confirmDelete.id
      try {
        const { data: { session } } = await supabase.auth.getSession()
        await axios.delete(
          `${this.apiUrl}/api/school-admin/exams/${this.confirmDelete.id}`,
          { headers: { Authorization: `Bearer ${session?.access_token}` } }
        )
        this.confirmDelete = null
        await this.fetchExams()
      } catch (e) {
        if (this.isSchoolInactiveError(e)) {
          this.schoolInactive = true
          this.confirmDelete = null
        } else {
          alert(this.extractErrorMessage(e))
        }
      } finally {
        this.actionLoading = null
      }
    },

    // --- Navigations ---
    goToCreate() {
      this.$router.push('/exam-create')
    },
    goToEdit(exam) {
      this.$router.push(`/school-admin/dashboard/exams/${exam.id}/edit`)
    },
    goToDetail(exam) {
      this.$router.push(`/exam-list/${exam.id}`)
    },
  },
}
</script>

<template>
  <!-- State: Sekolah Nonaktif -->
  <div v-if="schoolInactive" class="space-y-6">
    <div>
      <h1 class="text-xl font-bold text-gray-800">Kelola Soal Ujian</h1>
      <p class="mt-1 text-xs text-gray-500">Buat dan kelola soal ujian untuk siswa di sekolah Anda</p>
    </div>
    <div class="rounded-2xl border border-rose-200/80 bg-rose-50 p-8 text-center shadow-2xs">
      <div class="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-full bg-rose-100">
        <ExclamationCircleIcon class="h-7 w-7 text-rose-600" />
      </div>
      <h3 class="mb-2 text-base font-bold text-rose-900">Sekolah Anda Sedang Dinonaktifkan</h3>
      <p class="mx-auto mb-1 max-w-md text-xs text-rose-700">
        Akses ke fitur Kelola Soal Ujian untuk sementara waktu ditutup.
      </p>
      <p class="mx-auto max-w-md text-xs text-rose-700">
        Silakan hubungi administrator untuk informasi lebih lanjut.
      </p>
    </div>
  </div>

  <!-- Main Page -->
  <div v-else class="space-y-6">
    <!-- Header -->
    <div class="flex items-start justify-between gap-4">
      <div class="min-w-0 flex-1">
        <h1 class="text-xl font-bold text-gray-800">Kelola Soal Ujian</h1>
        <p class="mt-1 text-xs text-gray-500">Buat dan kelola soal ujian untuk siswa di sekolah Anda</p>
      </div>
      <button
        type="button"
        @click="goToCreate"
        class="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-xl bg-green-600 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-green-700"
      >
        <PlusIcon class="h-4 w-4" />
        Buat Soal Ujian
      </button>
    </div>

    <!-- Filter & Search Card -->
    <div class="space-y-4 rounded-2xl border border-gray-200/80 bg-white p-5 shadow-sm">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <!-- Filter Tabs -->
        <div class="flex flex-wrap items-center gap-1.5">
          <button
            v-for="(label, key) in { all: 'Semua', draft: STATUS_CONFIG.draft.label, published: STATUS_CONFIG.published.label, archived: STATUS_CONFIG.archived.label }"
            :key="key"
            type="button"
            @click="statusFilter = key"
            class="inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors"
            :class="statusFilter === key ? 'bg-green-600 text-white' : 'bg-gray-100/80 text-gray-600 hover:bg-gray-100'"
          >
            {{ label }}
            <span
              class="rounded-md px-1.5 py-0.5 text-[10px] font-bold"
              :class="statusFilter === key ? 'bg-white/20 text-white' : 'bg-white text-gray-600'"
            >
              {{ stats[key] }}
            </span>
          </button>
        </div>

        <!-- Search -->
        <div class="relative w-full sm:w-72">
          <MagnifyingGlassIcon class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            v-model="search"
            type="text"
            placeholder="Cari judul ujian atau deskripsi..."
            class="w-full rounded-xl border border-gray-200 bg-white py-2 pl-9 pr-3 text-xs text-gray-700 outline-none transition-colors focus:border-green-500"
          />
        </div>
      </div>
    </div>

    <!-- Error -->
    <div
      v-if="error && !schoolInactive"
      class="flex items-start gap-2 rounded-xl border border-rose-200/80 bg-rose-50 p-3.5 text-xs text-rose-700"
    >
      <ExclamationCircleIcon class="mt-0.5 h-4 w-4 shrink-0" />
      <span>{{ error }}</span>
    </div>

    <!-- Loading Skeleton -->
    <div v-if="loading" class="space-y-3">
      <div
        v-for="i in 3"
        :key="i"
        class="h-32 animate-pulse rounded-2xl border border-gray-200/75 bg-white shadow-2xs"
      />
    </div>

    <!-- Empty State -->
    <div
      v-else-if="exams.length === 0"
      class="rounded-2xl border border-dashed border-gray-200 bg-white p-12 text-center shadow-2xs"
    >
      <div class="mx-auto mb-3 grid h-14 w-14 place-items-center rounded-2xl bg-gray-50 border border-gray-200/60">
        <DocumentTextIcon class="h-6 w-6 text-gray-400" />
      </div>
      <p class="mb-1 text-sm font-bold text-gray-800">
        {{ search ? 'Tidak ada ujian yang cocok' : (statusFilter === 'all' ? 'Belum ada ujian' : `Belum ada ujian berstatus ${STATUS_CONFIG[statusFilter].label}`) }}
      </p>
      <p class="mb-5 text-xs text-gray-500">
        {{ search ? 'Coba kata kunci lain atau reset filter.' : 'Mulai buat ujian pertama Anda dengan klik tombol di bawah.' }}
      </p>
      <button
        v-if="!search && statusFilter === 'all'"
        type="button"
        @click="goToCreate"
        class="inline-flex items-center gap-2 rounded-xl bg-green-600 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-green-700"
      >
        <PlusIcon class="h-4 w-4" /> Buat Ujian Pertama
      </button>
    </div>

    <!-- Exam Cards -->
    <div v-else class="space-y-3">
      <div
        v-for="exam in exams"
        :key="exam.id"
        class="group relative rounded-2xl border border-gray-200/80 bg-white p-5 shadow-2xs transition-all hover:border-green-500/40 hover:shadow-sm"
      >
        <div class="flex flex-wrap items-start justify-between gap-4">
          <!-- Left: Info -->
          <div class="min-w-0 flex-1">
            <div class="mb-2 flex flex-wrap items-center gap-2">
              <h3 class="truncate text-base font-bold text-gray-800">{{ exam.title }}</h3>
              <span
                class="inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[10px] font-bold uppercase"
                :class="[STATUS_CONFIG[exam.status]?.bg, STATUS_CONFIG[exam.status]?.text]"
              >
                <component :is="getStatusIcon(exam.status)" class="h-3 w-3" />
                {{ STATUS_CONFIG[exam.status]?.label }}
              </span>
            </div>

            <p v-if="exam.description" class="mb-3 line-clamp-2 text-xs text-gray-500">{{ exam.description }}</p>

            <div class="mb-3 flex flex-wrap items-center gap-1.5">
              <span class="rounded-md bg-green-50 px-2 py-0.5 text-[10px] font-semibold text-green-700">
                {{ exam.subject }}
              </span>
              <span class="rounded-md bg-gray-100 px-2 py-0.5 text-[10px] font-semibold text-gray-600">
                {{ EXAM_TYPE_LABELS[exam.exam_type] || exam.exam_type }}
              </span>
              <span v-if="exam.grade_level" class="rounded-md bg-gray-100 px-2 py-0.5 text-[10px] font-semibold text-gray-600">
                Kelas {{ exam.grade_level }}
              </span>
              <span v-if="exam.phase" class="rounded-md bg-gray-100 px-2 py-0.5 text-[10px] font-semibold text-gray-600">
                {{ exam.phase }}
              </span>
            </div>

            <div class="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-gray-500">
              <span class="inline-flex items-center gap-1">
                <DocumentTextIcon class="h-3.5 w-3.5 text-gray-400" />
                <b class="text-gray-800">{{ exam.total_questions }}</b> soal
              </span>
              <span class="inline-flex items-center gap-1">
                <ClockIcon class="h-3.5 w-3.5 text-gray-400" />
                <b class="text-gray-800">{{ exam.duration_minutes }}</b> menit
              </span>
              <span class="inline-flex items-center gap-1">
                <TrophyIcon class="h-3.5 w-3.5 text-gray-400" />
                KKM <b class="text-gray-800">{{ exam.passing_score }}</b>
              </span>
              <span class="inline-flex items-center gap-1">
                <UsersIcon class="h-3.5 w-3.5 text-gray-400" />
                <b class="text-gray-800">{{ exam.targets?.length || 0 }}</b> sub kelas
                <span v-if="exam.targets?.length" class="text-gray-400">
                  ({{ new Set(exam.targets.map(t => t.class_group_id)).size }} kelas)
                </span>
              </span>
            </div>

            <div class="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-gray-400">
              <span>Dibuat: {{ formatDate(exam.created_at) }}</span>
              <template v-if="exam.published_at">
                <span>•</span>
                <span>Dipublish: {{ formatDate(exam.published_at) }}</span>
              </template>
            </div>
          </div>

          <!-- Right: Actions -->
          <div class="flex shrink-0 items-center gap-1.5">
            <button
              v-if="exam.status === 'draft'"
              type="button"
              @click="goToEdit(exam)"
              class="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-700 transition-colors hover:bg-gray-50"
            >
              <PencilSquareIcon class="h-3.5 w-3.5" /> Edit
            </button>

            <button
              v-if="exam.status === 'draft'"
              type="button"
              :disabled="actionLoading === exam.id"
              @click="handlePublish(exam)"
              class="inline-flex items-center gap-1.5 rounded-xl bg-green-600 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-green-700 disabled:opacity-50"
            >
              <RocketLaunchIcon class="h-3.5 w-3.5" />
              {{ actionLoading === exam.id ? 'Loading...' : 'Publish' }}
            </button>

            <!-- Dropdown Menu -->
            <div class="relative">
              <button
                type="button"
                @click.stop="openMenuId = openMenuId === exam.id ? null : exam.id"
                class="grid h-9 w-9 place-items-center rounded-xl border border-gray-200 bg-white text-gray-500 transition-colors hover:bg-gray-50 hover:text-gray-700"
              >
                <EllipsisVerticalIcon class="h-4 w-4" />
              </button>

              <div
                v-if="openMenuId === exam.id"
                class="absolute right-0 top-full z-20 mt-1 w-48 overflow-hidden rounded-xl border border-gray-200/80 bg-white shadow-lg"
                @click.stop
              >
                <button
                  type="button"
                  @click="openMenuId = null; goToDetail(exam)"
                  class="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left text-xs font-medium text-gray-700 transition-colors hover:bg-gray-50"
                >
                  <EyeIcon class="h-3.5 w-3.5 text-gray-400" /> Lihat Detail
                </button>
                <button
                  v-if="exam.status === 'draft'"
                  type="button"
                  @click="openMenuId = null; goToEdit(exam)"
                  class="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left text-xs font-medium text-gray-700 transition-colors hover:bg-gray-50"
                >
                  <PencilSquareIcon class="h-3.5 w-3.5 text-gray-400" /> Edit Ujian
                </button>
                <button
                  v-if="exam.status === 'published' || exam.status === 'draft'"
                  type="button"
                  @click="openMenuId = null; confirmArchive = exam"
                  class="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left text-xs font-medium text-gray-700 transition-colors hover:bg-gray-50"
                >
                  <ArchiveBoxIcon class="h-3.5 w-3.5 text-gray-400" /> Arsipkan
                </button>
                <div class="border-t border-gray-100"></div>
                <button
                  type="button"
                  @click="openMenuId = null; confirmDelete = exam"
                  class="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left text-xs font-medium text-rose-600 transition-colors hover:bg-rose-50"
                >
                  <TrashIcon class="h-3.5 w-3.5" /> Hapus
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Modal Delete -->
    <div v-if="confirmDelete" class="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div class="absolute inset-0 bg-black/40 backdrop-blur-xs" @click="!actionLoading && (confirmDelete = null)"></div>
      <div class="relative w-full max-w-md rounded-2xl border border-gray-200/80 bg-white p-6 shadow-xl">
        <h3 class="mb-2 text-base font-bold text-gray-800">Hapus Ujian</h3>
        <p class="mb-6 text-xs leading-relaxed text-gray-500">
          Yakin hapus ujian "<strong class="text-gray-700">{{ confirmDelete.title }}</strong>"? Tindakan ini tidak bisa dibatalkan.
        </p>
        <div class="flex gap-3">
          <button
            type="button"
            :disabled="actionLoading === confirmDelete.id"
            @click="confirmDelete = null"
            class="flex-1 rounded-xl border border-gray-200 bg-white px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-50 disabled:opacity-50"
          >
            Batal
          </button>
          <button
            type="button"
            :disabled="actionLoading === confirmDelete.id"
            @click="handleDelete"
            class="flex-1 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-rose-700 disabled:opacity-50"
          >
            {{ actionLoading === confirmDelete.id ? 'Menghapus...' : 'Ya, Hapus' }}
          </button>
        </div>
      </div>
    </div>

    <!-- Modal Archive -->
    <div v-if="confirmArchive" class="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div class="absolute inset-0 bg-black/40 backdrop-blur-xs" @click="!actionLoading && (confirmArchive = null)"></div>
      <div class="relative w-full max-w-md rounded-2xl border border-gray-200/80 bg-white p-6 shadow-xl">
        <h3 class="mb-2 text-base font-bold text-gray-800">Arsipkan Ujian</h3>
        <p class="mb-6 text-xs leading-relaxed text-gray-500">
          Arsipkan ujian "<strong class="text-gray-700">{{ confirmArchive.title }}</strong>"? Ujian tidak akan tampil untuk siswa, tapi data tetap tersimpan.
        </p>
        <div class="flex gap-3">
          <button
            type="button"
            :disabled="actionLoading === confirmArchive.id"
            @click="confirmArchive = null"
            class="flex-1 rounded-xl border border-gray-200 bg-white px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-50 disabled:opacity-50"
          >
            Batal
          </button>
          <button
            type="button"
            :disabled="actionLoading === confirmArchive.id"
            @click="handleArchive"
            class="flex-1 rounded-xl bg-amber-500 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-amber-600 disabled:opacity-50"
          >
            {{ actionLoading === confirmArchive.id ? 'Memproses...' : 'Ya, Arsipkan' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>