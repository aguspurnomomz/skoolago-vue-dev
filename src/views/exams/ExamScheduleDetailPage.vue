<script>
import axios from 'axios'
import { supabase } from '@/lib/supabase'
import ExamAccessPanel from './components/ExamAccessPanel.vue'
import {
  ArrowLeftIcon,
  PencilSquareIcon,
  PlayCircleIcon,
  TrashIcon,
  EllipsisVerticalIcon,
  CalendarIcon,
  ClockIcon,
  MapPinIcon,
  UserIcon,
  ExclamationCircleIcon,
  ArrowPathIcon,
  DocumentTextIcon,
  TrophyIcon,
  UsersIcon,
  BookOpenIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  CheckCircleIcon,
  MinusCircleIcon,
  ChartBarIcon,
  LockClosedIcon,
  LockOpenIcon,
  EyeIcon,
  PrinterIcon,
  ArrowRightOnRectangleIcon,
} from '@heroicons/vue/24/outline'

const STATUS_CONFIG = {
  scheduled: {
    label: 'Terjadwal',
    bg: 'bg-blue-50',
    text: 'text-blue-700',
    dot: 'bg-blue-500',
    desc: 'Ujian belum dimulai. Siswa menunggu waktu mulai.',
  },
  ongoing: {
    label: 'Berlangsung',
    bg: 'bg-emerald-50',
    text: 'text-emerald-700',
    dot: 'bg-emerald-500 animate-pulse',
    desc: 'Ujian sedang berlangsung. Siswa dapat mengerjakan.',
  },
  completed: {
    label: 'Selesai',
    bg: 'bg-slate-100',
    text: 'text-slate-600',
    dot: 'bg-slate-400',
    desc: 'Ujian sudah selesai. Nilai tersedia.',
  },
  cancelled: {
    label: 'Dibatalkan',
    bg: 'bg-rose-50',
    text: 'text-rose-700',
    dot: 'bg-rose-500',
    desc: 'Ujian dibatalkan. Tidak ada aktivitas.',
  },
}

const STUDENT_STATUS_CONFIG = {
  not_started: {
    label: 'Belum Mulai',
    bg: 'bg-slate-100',
    text: 'text-slate-600',
    icon: 'MinusCircleIcon',
  },
  in_progress: {
    label: 'Mengerjakan',
    bg: 'bg-blue-50',
    text: 'text-blue-700',
    icon: 'ClockIcon',
  },
  submitted: {
    label: 'Selesai',
    bg: 'bg-emerald-50',
    text: 'text-emerald-700',
    icon: 'CheckCircleIcon',
  },
  graded: {
    label: 'Dinilai',
    bg: 'bg-green-50',
    text: 'text-green-700',
    icon: 'CheckCircleIcon',
  },
  graded_with_pending: {
    label: 'Parsial',
    bg: 'bg-amber-50',
    text: 'text-amber-700',
    icon: 'ExclamationCircleIcon',
  },
}

export default {
  name: 'ExamScheduleDetailPage',

  components: {
    ExamAccessPanel,
    ArrowLeftIcon,
    PencilSquareIcon,
    PlayCircleIcon,
    TrashIcon,
    EllipsisVerticalIcon,
    CalendarIcon,
    ClockIcon,
    MapPinIcon,
    UserIcon,
    ExclamationCircleIcon,
    ArrowPathIcon,
    DocumentTextIcon,
    TrophyIcon,
    UsersIcon,
    BookOpenIcon,
    ChevronDownIcon,
    ChevronUpIcon,
    CheckCircleIcon,
    MinusCircleIcon,
    ChartBarIcon,
    LockClosedIcon,
    LockOpenIcon,
    EyeIcon,
    PrinterIcon,
    ArrowRightOnRectangleIcon,
  },

  data() {
    return {
      schedule: null,
      students: [],
      loading: true,
      error: null,
      showStudents: true,
      openMenu: false,
      actionLoading: null,
      confirmDelete: false,
      confirmCancel: false,
      apiUrl: import.meta.env.VITE_API_URL,
      STATUS_CONFIG,
      STUDENT_STATUS_CONFIG,
    }
  },

  computed: {
    scheduleId() {
      return this.$route.params.scheduleId
    },
    statusCfg() {
      return this.schedule ? this.STATUS_CONFIG[this.schedule.status] : null
    },
    progress() {
      if (!this.schedule?.total_students) return 0
      return Math.round(
        (this.schedule.total_submitted / this.schedule.total_students) * 100
      )
    },
  },

  watch: {
    openMenu(newVal) {
      if (newVal) {
        document.addEventListener('click', this.closeMenu)
      } else {
        document.removeEventListener('click', this.closeMenu)
      }
    },
  },

  mounted() {
    this.fetchDetail()
  },

  beforeUnmount() {
    document.removeEventListener('click', this.closeMenu)
  },

  methods: {
    // ============ Helpers ============
    closeMenu() {
      this.openMenu = false
    },

    getErrorMessage(e) {
      if (axios.isAxiosError(e)) {
        return e.response?.data?.error || e.message
      }
      if (e instanceof Error) return e.message
      return String(e)
    },

    formatWeekday(dateStr) {
      const d = new Date(dateStr)
      return d.toLocaleDateString('id-ID', { weekday: 'long' })
    },
    formatDay(dateStr) {
      const d = new Date(dateStr)
      return d.toLocaleDateString('id-ID', { day: 'numeric' })
    },
    formatMonthYear(dateStr) {
      const d = new Date(dateStr)
      return d.toLocaleDateString('id-ID', { month: 'short', year: 'numeric' })
    },

    // ============ Fetch ============
    async fetchDetail() {
      if (!this.scheduleId) return
      this.loading = true
      this.error = null
      try {
        const { data: { session } } = await supabase.auth.getSession()
        const res = await axios.get(
          `${this.apiUrl}/api/school-admin/exam-schedules/${this.scheduleId}`,
          { headers: { Authorization: `Bearer ${session?.access_token}` } }
        )
        this.schedule = res.data.schedule
        this.students = res.data.students || []
      } catch (e) {
        this.error = this.getErrorMessage(e)
      } finally {
        this.loading = false
      }
    },

    // ============ Actions ============
    async handleDelete() {
      if (!this.scheduleId) return
      this.actionLoading = 'delete'
      try {
        const { data: { session } } = await supabase.auth.getSession()
        await axios.delete(
          `${this.apiUrl}/api/school-admin/exam-schedules/${this.scheduleId}`,
          { headers: { Authorization: `Bearer ${session?.access_token}` } }
        )
        this.$router.push('/exam-schedules')
      } catch (e) {
        alert(this.getErrorMessage(e))
      } finally {
        this.actionLoading = null
      }
    },

    async handleCancel() {
      if (!this.scheduleId) return
      this.actionLoading = 'cancel'
      try {
        const { data: { session } } = await supabase.auth.getSession()
        await axios.patch(
          `${this.apiUrl}/api/school-admin/exam-schedules/${this.scheduleId}/cancel`,
          {},
          { headers: { Authorization: `Bearer ${session?.access_token}` } }
        )
        this.confirmCancel = false
        await this.fetchDetail()
      } catch (e) {
        alert(this.getErrorMessage(e))
      } finally {
        this.actionLoading = null
      }
    },

    // ============ Navigasi ============
    goBack() {
      this.$router.push('/exam-schedules')
    },
    goToEdit() {
      this.$router.push(`/exam-schedules/${this.schedule.id}/edit`)
    },
    goToMonitor() {
      this.$router.push(`/exam-schedules/${this.schedule.id}/monitor`)
    },
    goToPlacement() {
      this.$router.push(`/exam-schedules/${this.schedule.id}/placement`)
    },
    goToCards() {
      this.$router.push(`/exam-schedules/${this.schedule.id}/cards`)
    },
    goToGrades() {
      this.$router.push(`/exam-schedules/${this.schedule.id}/grades`)
    },
    goToExamDetail() {
      this.$router.push(`/exam-list/${this.schedule.exam_id}`)
    },
  },
}
</script>

<template>
  <!-- Loading -->
  <div v-if="loading" class="mx-auto max-w-5xl space-y-5">
    <div class="flex items-center gap-3">
      <button
        type="button"
        @click="goBack"
        class="grid h-9 w-9 place-items-center rounded-xl bg-white text-gray-500 shadow-2xs transition-colors hover:bg-gray-50 hover:text-gray-700"
      >
        <ArrowLeftIcon class="h-4 w-4" />
      </button>
      <h1 class="text-sm font-medium text-gray-500">Memuat jadwal...</h1>
    </div>
    <div class="flex h-64 items-center justify-center rounded-2xl bg-white shadow-2xs">
      <ArrowPathIcon class="h-6 w-6 animate-spin text-green-600" />
    </div>
  </div>

  <!-- Error -->
  <div v-else-if="error || !schedule" class="mx-auto max-w-5xl space-y-5">
    <div class="flex items-center gap-3">
      <button
        type="button"
        @click="goBack"
        class="grid h-9 w-9 place-items-center rounded-xl bg-white text-gray-500 shadow-2xs transition-colors hover:bg-gray-50 hover:text-gray-700"
      >
        <ArrowLeftIcon class="h-4 w-4" />
      </button>
      <h1 class="text-sm font-medium text-gray-500">Gagal Memuat</h1>
    </div>
    <div class="flex items-start gap-2 rounded-2xl bg-rose-50 p-4 text-sm text-rose-700 shadow-2xs">
      <ExclamationCircleIcon class="mt-0.5 h-4 w-4 shrink-0" />
      <span>{{ error || 'Jadwal tidak ditemukan' }}</span>
    </div>
  </div>

  <!-- Main -->
  <div v-else class="mx-auto max-w-5xl space-y-5">
    <!-- Header -->
    <div class="flex flex-wrap items-center gap-3">
      <button
        type="button"
        @click="goBack"
        class="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white text-gray-500 shadow-2xs transition-colors hover:bg-gray-50 hover:text-gray-700"
      >
        <ArrowLeftIcon class="h-4 w-4" />
      </button>
      <div class="min-w-0 flex-1">
        <h1 class="truncate text-sm font-medium text-gray-500">Detail Jadwal</h1>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <!-- Penempatan Ruangan -->
        <button
          type="button"
          @click="goToPlacement"
          class="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-semibold text-gray-700 shadow-2xs transition-colors hover:bg-gray-50"
        >
          <ArrowRightOnRectangleIcon class="h-3.5 w-3.5 text-gray-500" /> Penempatan Ruangan
        </button>

        <!-- Cetak Kartu -->
        <button
          type="button"
          @click="goToCards"
          class="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-semibold text-gray-700 shadow-2xs transition-colors hover:bg-gray-50"
        >
          <PrinterIcon class="h-3.5 w-3.5 text-gray-500" /> Cetak Kartu
        </button>

        <!-- Monitor -->
        <button
          v-if="schedule.status === 'scheduled' || schedule.status === 'ongoing'"
          type="button"
          @click="goToMonitor"
          class="inline-flex items-center gap-1.5 rounded-xl bg-green-600 px-3.5 py-2 text-xs font-semibold text-white shadow-2xs transition-colors hover:bg-green-700"
        >
          <PlayCircleIcon class="h-3.5 w-3.5" /> Monitor
        </button>

        <!-- Edit -->
        <button
          v-if="schedule.status === 'scheduled'"
          type="button"
          @click="goToEdit"
          class="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-semibold text-gray-700 shadow-2xs transition-colors hover:bg-gray-50"
        >
          <PencilSquareIcon class="h-3.5 w-3.5 text-gray-500" /> Edit
        </button>

        <!-- Refresh -->
        <button
          type="button"
          @click="fetchDetail"
          class="grid h-9 w-9 place-items-center rounded-xl bg-white text-gray-500 shadow-2xs transition-colors hover:bg-gray-50 hover:text-gray-700"
          title="Refresh"
        >
          <ArrowPathIcon class="h-4 w-4" />
        </button>

        <!-- Menu -->
        <div class="relative">
          <button
            type="button"
            @click.stop="openMenu = !openMenu"
            class="grid h-9 w-9 place-items-center rounded-xl bg-white text-gray-500 shadow-2xs transition-colors hover:bg-gray-50 hover:text-gray-700"
          >
            <EllipsisVerticalIcon class="h-4 w-4" />
          </button>
          <div
            v-if="openMenu"
            class="absolute right-0 top-full z-20 mt-1 w-52 overflow-hidden rounded-xl bg-white py-1 shadow-lg ring-1 ring-black/5"
            @click.stop
          >
            <button
              type="button"
              @click="openMenu = false; goToExamDetail()"
              class="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left text-xs font-medium text-gray-700 transition-colors hover:bg-gray-50"
            >
              <EyeIcon class="h-3.5 w-3.5 text-gray-400" /> Lihat Soal Ujian
            </button>
            <button
              v-if="schedule.status === 'completed'"
              type="button"
              @click="openMenu = false; goToGrades()"
              class="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left text-xs font-medium text-gray-700 transition-colors hover:bg-gray-50"
            >
              <ChartBarIcon class="h-3.5 w-3.5 text-gray-400" /> Rekap Nilai
            </button>
            <template v-if="schedule.status === 'scheduled' || schedule.status === 'ongoing'">
              <div class="my-1 h-px bg-gray-100" />
              <button
                type="button"
                @click="openMenu = false; confirmCancel = true"
                class="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left text-xs font-medium text-amber-600 transition-colors hover:bg-amber-50"
              >
                <LockClosedIcon class="h-3.5 w-3.5" /> Batalkan Jadwal
              </button>
            </template>
            <div class="my-1 h-px bg-gray-100" />
            <button
              type="button"
              @click="openMenu = false; confirmDelete = true"
              class="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left text-xs font-medium text-rose-600 transition-colors hover:bg-rose-50"
            >
              <TrashIcon class="h-3.5 w-3.5" /> Hapus Permanen
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Hero Card (Tanpa Border) -->
    <div class="overflow-hidden rounded-2xl bg-white shadow-2xs">
      <div class="p-6">
        <div class="mb-4 flex flex-wrap items-start gap-4">
          <!-- Date block -->
          <div class="shrink-0 rounded-2xl bg-gradient-to-br from-green-600 to-emerald-600 p-4 text-white shadow-sm">
            <div class="text-center">
              <div class="text-[10px] font-bold uppercase tracking-wider opacity-90">
                {{ formatWeekday(schedule.schedule_date) }}
              </div>
              <div class="mt-0.5 text-3xl font-bold">
                {{ formatDay(schedule.schedule_date) }}
              </div>
              <div class="text-[11px] font-semibold opacity-90">
                {{ formatMonthYear(schedule.schedule_date) }}
              </div>
            </div>
          </div>

          <!-- Title + meta -->
          <div class="min-w-0 flex-1">
            <div class="mb-3 flex flex-wrap items-center gap-2">
              <span
                class="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[10px] font-bold uppercase"
                :class="[statusCfg.bg, statusCfg.text]"
              >
                <span class="h-1.5 w-1.5 rounded-full" :class="statusCfg.dot" />
                {{ statusCfg.label }}
              </span>
              <span class="text-[11px] text-gray-500">{{ statusCfg.desc }}</span>
            </div>

            <h2 class="mb-2 text-xl font-bold text-gray-800">{{ schedule.exam_title }}</h2>

            <p v-if="schedule.exam_description" class="mb-3 text-xs text-gray-500">
              {{ schedule.exam_description }}
            </p>

            <div class="flex flex-wrap items-center gap-1.5">
              <span class="inline-flex items-center gap-1 rounded-md bg-green-50 px-2 py-0.5 text-[10px] font-semibold text-green-700">
                <BookOpenIcon class="h-3 w-3" /> {{ schedule.subject }}
              </span>
              <span
                v-if="schedule.class_sub_group_name"
                class="inline-flex items-center gap-1 rounded-md bg-gray-100 px-2 py-0.5 text-[10px] font-semibold text-gray-600"
              >
                <UsersIcon class="h-3 w-3" /> {{ schedule.class_sub_group_name }}
              </span>
              <span
                v-if="schedule.class_group_name"
                class="inline-flex items-center rounded-md bg-gray-100 px-2 py-0.5 text-[10px] font-semibold text-gray-600"
              >
                {{ schedule.class_group_name }}
              </span>
              <span class="inline-flex items-center rounded-md bg-gray-100 px-2 py-0.5 text-[10px] font-semibold text-gray-600">
                {{ schedule.exam_type }}
              </span>
            </div>
          </div>
        </div>

        <!-- Time bar -->
        <div class="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-xl bg-slate-50/90 p-3.5 text-xs text-gray-600">
          <span class="inline-flex items-center gap-1.5">
            <ClockIcon class="h-3.5 w-3.5 text-green-600" />
            <b class="text-gray-800">{{ schedule.start_time }} – {{ schedule.end_time }}</b>
            <span>({{ schedule.duration_minutes }} menit)</span>
          </span>
          <span v-if="schedule.room" class="inline-flex items-center gap-1.5">
            <MapPinIcon class="h-3.5 w-3.5 text-green-600" />
            {{ schedule.room }}
          </span>
          <span v-if="schedule.supervisor_name" class="inline-flex items-center gap-1.5">
            <UserIcon class="h-3.5 w-3.5 text-green-600" />
            {{ schedule.supervisor_name }}
          </span>
        </div>
      </div>

      <!-- Progress -->
      <div class="bg-slate-50/60 px-6 py-3">
        <div class="flex items-center gap-3">
          <span class="text-[11px] font-semibold text-gray-500">Progress pengumpulan</span>
          <div class="h-1.5 flex-1 overflow-hidden rounded-full bg-gray-200/80">
            <div class="h-full rounded-full bg-green-600 transition-all" :style="{ width: progress + '%' }" />
          </div>
          <span class="text-[11px] font-bold text-gray-800">
            {{ schedule.total_submitted }}/{{ schedule.total_students }} ({{ progress }}%)
          </span>
        </div>
      </div>
    </div>

    <!-- Stat cards (Tanpa Border) -->
    <div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
      <div class="rounded-2xl bg-white p-4 shadow-2xs">
        <div class="mb-2 flex items-center gap-2">
          <UsersIcon class="h-4 w-4 text-blue-600" />
          <span class="text-[10px] font-semibold uppercase tracking-wider text-gray-500">Total Peserta</span>
        </div>
        <div class="text-2xl font-bold text-gray-800">{{ schedule.total_students }}</div>
        <div class="text-[10px] text-gray-400">siswa terdaftar</div>
      </div>
      <div class="rounded-2xl bg-white p-4 shadow-2xs">
        <div class="mb-2 flex items-center gap-2">
          <CheckCircleIcon class="h-4 w-4 text-emerald-600" />
          <span class="text-[10px] font-semibold uppercase tracking-wider text-gray-500">Sudah Submit</span>
        </div>
        <div class="text-2xl font-bold text-gray-800">{{ schedule.total_submitted }}</div>
        <div class="text-[10px] text-gray-400">{{ progress }}% selesai</div>
      </div>
      <div class="rounded-2xl bg-white p-4 shadow-2xs">
        <div class="mb-2 flex items-center gap-2">
          <TrophyIcon class="h-4 w-4 text-amber-600" />
          <span class="text-[10px] font-semibold uppercase tracking-wider text-gray-500">Dinilai</span>
        </div>
        <div class="text-2xl font-bold text-gray-800">{{ schedule.total_graded }}</div>
        <div class="text-[10px] text-gray-400">
          {{
            schedule.total_submitted > 0
              ? Math.round((schedule.total_graded / schedule.total_submitted) * 100) + '% dari submit'
              : 'belum ada'
          }}
        </div>
      </div>
      <div class="rounded-2xl bg-white p-4 shadow-2xs">
        <div class="mb-2 flex items-center gap-2">
          <ChartBarIcon class="h-4 w-4 text-purple-600" />
          <span class="text-[10px] font-semibold uppercase tracking-wider text-gray-500">Rata-rata</span>
        </div>
        <div class="text-2xl font-bold text-gray-800">
          {{ schedule.average_score != null ? schedule.average_score.toFixed(1) : '—' }}
        </div>
        <div class="text-[10px] text-gray-400">
          {{
            schedule.highest_score != null && schedule.lowest_score != null
              ? `Max ${schedule.highest_score} · Min ${schedule.lowest_score}`
              : 'belum ada'
          }}
        </div>
      </div>
    </div>

    <!-- Access panel -->
    <ExamAccessPanel
      v-if="schedule.access_code && schedule.status !== 'cancelled'"
      :access-code="schedule.access_code"
      :exam-title="schedule.exam_title"
      :schedule-date="schedule.schedule_date"
    />

    <!-- Detail Pelaksanaan (Tanpa Border) -->
    <div class="rounded-2xl bg-white shadow-2xs">
      <div class="flex items-center gap-2 px-5 py-4">
        <CalendarIcon class="h-4 w-4 text-green-600" />
        <h3 class="text-sm font-bold text-gray-800">Detail Pelaksanaan</h3>
      </div>
      <div class="divide-y divide-gray-100 px-5 pb-5">
        <div class="flex items-start justify-between gap-3 py-2.5">
          <span class="text-[11px] font-medium text-gray-500">Ruang</span>
          <span class="text-right text-[11px] font-semibold text-gray-800">{{ schedule.room || '—' }}</span>
        </div>
        <div class="flex items-start justify-between gap-3 py-2.5">
          <span class="text-[11px] font-medium text-gray-500">Pengawas</span>
          <span class="text-right text-[11px] font-semibold text-gray-800">{{ schedule.supervisor_name || '—' }}</span>
        </div>
        <div class="flex items-start justify-between gap-3 py-2.5">
          <span class="text-[11px] font-medium text-gray-500">Wajib Login</span>
          <span
            class="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-semibold"
            :class="schedule.require_login ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-600'"
          >
            <template v-if="schedule.require_login">
              <LockClosedIcon class="h-2.5 w-2.5" /> Ya
            </template>
            <template v-else>
              <LockOpenIcon class="h-2.5 w-2.5" /> Tidak
            </template>
          </span>
        </div>
        <div class="flex items-start justify-between gap-3 pt-2.5">
          <span class="text-[11px] font-medium text-gray-500">Catatan</span>
          <span class="whitespace-pre-wrap text-right text-[11px] font-semibold text-gray-800">
            {{ schedule.session_notes || '—' }}
          </span>
        </div>
      </div>
    </div>

    <!-- Sumber Soal (Tanpa Border) -->
    <div class="rounded-2xl bg-white shadow-2xs">
      <div class="flex items-center gap-2 px-5 py-4">
        <DocumentTextIcon class="h-4 w-4 text-green-600" />
        <h3 class="text-sm font-bold text-gray-800">Sumber Soal</h3>
        <button
          type="button"
          @click="goToExamDetail"
          class="ml-auto inline-flex items-center gap-1 rounded-xl bg-gray-100/80 px-3 py-1.5 text-[11px] font-semibold text-gray-700 transition-colors hover:bg-gray-100"
        >
          <EyeIcon class="h-3 w-3 text-gray-500" /> Lihat Soal
        </button>
      </div>
      <div class="px-5 pb-5">
        <div class="rounded-xl bg-slate-50/80 p-4">
          <h4 class="mb-2 text-sm font-bold text-gray-800">{{ schedule.exam_title }}</h4>
          <div class="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-gray-500">
            <span class="inline-flex items-center gap-1">
              <DocumentTextIcon class="h-3.5 w-3.5 text-gray-400" />
              <b class="text-gray-800">{{ schedule.total_questions }}</b> soal
            </span>
            <span class="inline-flex items-center gap-1">
              <ClockIcon class="h-3.5 w-3.5 text-gray-400" />
              <b class="text-gray-800">{{ schedule.duration_minutes }}</b> menit
            </span>
            <span class="inline-flex items-center gap-1">
              <TrophyIcon class="h-3.5 w-3.5 text-gray-400" />
              KKM <b class="text-gray-800">{{ schedule.passing_score }}</b>
            </span>
            <span class="inline-flex items-center gap-1">
              <ChartBarIcon class="h-3.5 w-3.5 text-gray-400" />
              Total <b class="text-gray-800">{{ schedule.total_score }}</b> poin
            </span>
          </div>
        </div>
      </div>
    </div>

    <!-- Daftar Peserta (Tanpa Border) -->
    <div class="rounded-2xl bg-white shadow-2xs">
      <div class="flex items-center gap-2 px-5 py-4">
        <UsersIcon class="h-4 w-4 text-green-600" />
        <h3 class="text-sm font-bold text-gray-800">Daftar Peserta ({{ students.length }})</h3>
        <button
          type="button"
          @click="showStudents = !showStudents"
          class="ml-auto grid h-7 w-7 place-items-center rounded-lg bg-gray-100/80 text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-700"
        >
          <ChevronUpIcon v-if="showStudents" class="h-3.5 w-3.5" />
          <ChevronDownIcon v-else class="h-3.5 w-3.5" />
        </button>
      </div>

      <div v-if="showStudents" class="px-5 pb-5">
        <div class="overflow-x-auto rounded-xl bg-slate-50/40">
          <table class="w-full">
            <thead class="bg-slate-50">
              <tr>
                <th class="px-3.5 py-2.5 text-left text-[10px] font-bold uppercase tracking-wider text-gray-500">Nama Siswa</th>
                <th class="px-3.5 py-2.5 text-left text-[10px] font-bold uppercase tracking-wider text-gray-500">NISN</th>
                <th class="px-3.5 py-2.5 text-left text-[10px] font-bold uppercase tracking-wider text-gray-500">Status</th>
                <th class="px-3.5 py-2.5 text-right text-[10px] font-bold uppercase tracking-wider text-gray-500">Skor</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-100 bg-white">
              <tr v-if="students.length === 0">
                <td colspan="4" class="px-3 py-8 text-center text-xs text-gray-500">
                  Belum ada siswa terdaftar di sub kelas ini.
                </td>
              </tr>
              <tr
                v-for="s in students"
                :key="s.student_id"
                class="transition-colors hover:bg-gray-50/70"
              >
                <td class="px-3.5 py-2.5">
                  <span class="text-xs font-semibold text-gray-800">{{ s.full_name }}</span>
                </td>
                <td class="px-3.5 py-2.5">
                  <code class="text-[11px] text-gray-500">{{ s.nisn || '—' }}</code>
                </td>
                <td class="px-3.5 py-2.5">
                  <span
                    class="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-bold"
                    :class="[STUDENT_STATUS_CONFIG[s.status].bg, STUDENT_STATUS_CONFIG[s.status].text]"
                  >
                    <component :is="STUDENT_STATUS_CONFIG[s.status].icon" class="h-2.5 w-2.5" />
                    {{ STUDENT_STATUS_CONFIG[s.status].label }}
                  </span>
                </td>
                <td class="px-3.5 py-2.5 text-right">
                  <template v-if="s.total_score != null">
                    <div class="flex flex-col items-end">
                      <span
                        class="text-xs font-bold"
                        :class="s.is_passed ? 'text-emerald-600' : 'text-rose-600'"
                      >
                        {{ s.total_score }}
                      </span>
                      <span v-if="s.percentage != null" class="text-[10px] text-gray-400">
                        {{ s.percentage.toFixed(1) }}%
                      </span>
                    </div>
                  </template>
                  <span v-else class="text-[10px] text-gray-400">—</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- Confirm Delete -->
    <div v-if="confirmDelete" class="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div class="absolute inset-0 bg-black/40 backdrop-blur-xs" @click="!actionLoading && (confirmDelete = false)"></div>
      <div class="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <h3 class="mb-2 text-base font-bold text-gray-800">Hapus Jadwal</h3>
        <p class="mb-6 text-xs leading-relaxed text-gray-500">
          Yakin hapus jadwal "<strong class="text-gray-700">{{ schedule.exam_title }}</strong>"? Semua submission siswa (jika ada) akan hilang dan tidak bisa dibatalkan.
        </p>
        <div class="flex gap-3">
          <button
            type="button"
            :disabled="actionLoading === 'delete'"
            @click="confirmDelete = false"
            class="flex-1 rounded-xl bg-gray-100 px-4 py-2 text-xs font-semibold text-gray-700 transition-colors hover:bg-gray-200/80 disabled:opacity-50"
          >
            Batal
          </button>
          <button
            type="button"
            :disabled="actionLoading === 'delete'"
            @click="handleDelete"
            class="flex-1 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-rose-700 disabled:opacity-50"
          >
            {{ actionLoading === 'delete' ? 'Menghapus...' : 'Ya, Hapus' }}
          </button>
        </div>
      </div>
    </div>

    <!-- Confirm Cancel -->
    <div v-if="confirmCancel" class="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div class="absolute inset-0 bg-black/40 backdrop-blur-xs" @click="!actionLoading && (confirmCancel = false)"></div>
      <div class="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <h3 class="mb-2 text-base font-bold text-gray-800">Batalkan Jadwal</h3>
        <p class="mb-6 text-xs leading-relaxed text-gray-500">
          Batalkan jadwal "<strong class="text-gray-700">{{ schedule.exam_title }}</strong>"? Siswa tidak akan bisa masuk lagi, tapi data tetap tersimpan.
        </p>
        <div class="flex gap-3">
          <button
            type="button"
            :disabled="actionLoading === 'cancel'"
            @click="confirmCancel = false"
            class="flex-1 rounded-xl bg-gray-100 px-4 py-2 text-xs font-semibold text-gray-700 transition-colors hover:bg-gray-200/80 disabled:opacity-50"
          >
            Batal
          </button>
          <button
            type="button"
            :disabled="actionLoading === 'cancel'"
            @click="handleCancel"
            class="flex-1 rounded-xl bg-amber-500 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-amber-600 disabled:opacity-50"
          >
            {{ actionLoading === 'cancel' ? 'Memproses...' : 'Ya, Batalkan' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>