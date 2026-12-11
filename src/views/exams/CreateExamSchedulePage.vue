<script>
import { useRouter } from 'vue-router'
import axios from 'axios'
import {
  ArrowLeftIcon,
  ClockIcon,
  MapPinIcon,
  UsersIcon,
  LockClosedIcon,
  ArrowPathIcon,
  ExclamationCircleIcon,
  SparklesIcon,
  DocumentTextIcon,
  BookmarkIcon,
  TrashIcon,
  CheckCircleIcon,
  XCircleIcon,
} from '@heroicons/vue/24/outline'
import { supabase } from '../../lib/supabase'
import ScheduleModeCard from './components/card/ScheduleModeCard.vue'

const SUPERVISOR_SUGGESTIONS = [
  'Guru A',
  'Guru Pengawas A',
  'Guru Pengawas B',
  'Guru Pengawas C',
  'Guru Pengawas D',
]

const DRAFT_KEY = 'school_admin_exam_schedule_draft_v1'
const DRAFT_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000

function generateAccessCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let code = ''
  for (let i = 0; i < 8; i++) {
    code += chars[Math.floor(Math.random() * chars.length)]
  }
  return code
}

function addMinutes(timeStr, minutes) {
  const [h, m] = String(timeStr || '00:00').split(':').map(Number)
  const total = (h || 0) * 60 + (m || 0) + (minutes || 0)
  const normalized = ((total % 1440) + 1440) % 1440
  const newH = Math.floor(normalized / 60)
  const newM = normalized % 60
  return `${String(newH).padStart(2, '0')}:${String(newM).padStart(2, '0')}`
}

function parseTimeToMinutes(t) {
  const [h, m] = String(t || '00:00').split(':').map(Number)
  return (h || 0) * 60 + (m || 0)
}

function isAccessCodeConflict(msg) {
  const lower = String(msg || '').toLowerCase()
  return (
    lower.includes('kode akses') ||
    lower.includes('access_code') ||
    lower.includes('duplicate key') ||
    lower.includes('23505')
  )
}

function createInitialForm() {
  return {
    exam_id: '',
    schedule_date: new Date().toISOString().slice(0, 10),
    start_time: '07:00',
    end_time: '08:30',
    duration_mode: 'strict',
    duration_minutes: 90,
    selected_targets: [],
    room: '',
    supervisor_name: '',
    session_notes: '',
    access_code: generateAccessCode(),
    require_login: false,
  }
}

function readDraft() {
  try {
    const raw = localStorage.getItem(DRAFT_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed?.form || !parsed?.savedAt) return null
    if (Date.now() - parsed.savedAt > DRAFT_MAX_AGE_MS) {
      localStorage.removeItem(DRAFT_KEY)
      return null
    }
    return parsed
  } catch {
    return null
  }
}

function writeDraft(payload) {
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(payload))
  } catch {
    // Abaikan error quota storage
  }
}

function clearDraft() {
  try {
    localStorage.removeItem(DRAFT_KEY)
  } catch {
    // Abaikan error storage
  }
}

function isFormEmpty(f) {
  if (!f) return true
  return (
    !f.exam_id &&
    (f.selected_targets?.length ?? 0) === 0 &&
    !f.room?.trim() &&
    !f.supervisor_name?.trim() &&
    !f.session_notes?.trim()
  )
}

export default {
  name: 'CreateExamSchedulePage',

  components: {
    ArrowLeftIcon,
    ClockIcon,
    MapPinIcon,
    UsersIcon,
    LockClosedIcon,
    ArrowPathIcon,
    ExclamationCircleIcon,
    SparklesIcon,
    DocumentTextIcon,
    BookmarkIcon,
    TrashIcon,
    CheckCircleIcon,
    XCircleIcon,
    ScheduleModeCard,
  },

  setup() {
    const router = useRouter()
    return { router }
  },

  data() {
    return {
      apiUrl: import.meta.env.VITE_API_URL,
      loading: true,
      submitting: false,
      error: null,
      mode: 'pick',
      exams: [],
      selectedExam: null,
      availableTargets: [],
      form: createInitialForm(),
      durationInput: '90',
      accessCodeStatus: { state: 'idle' },
      draftRestored: false,
      lastSavedAt: null,
      showLeaveConfirm: false,

      SUPERVISOR_SUGGESTIONS,

      // Flag kontrol non-reaktif
      isReadyForAutosave: false,
      isDirty: false,
      skipNextAutosave: false,
      autosaveTimer: null,
      accessCodeTimer: null,
      pendingLeavePath: null,
    }
  },

  computed: {
    savedLabel() {
      if (!this.lastSavedAt) return null
      const timeStr = new Date(this.lastSavedAt).toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
      })
      return `Tersimpan ${timeStr}`
    },
    totalStudents() {
      return this.availableTargets
        .filter((t) => this.form.selected_targets.includes(t.class_sub_group_id))
        .reduce((sum, t) => sum + (Number(t.student_count) || 0), 0)
    },
    canSubmit() {
      return (
        (this.mode === 'pick' ? !!this.form.exam_id : true) &&
        !!this.form.schedule_date &&
        !!this.form.start_time &&
        !!this.form.end_time &&
        Number(this.form.duration_minutes) > 0 &&
        this.form.selected_targets.length > 0 &&
        String(this.form.access_code || '').trim().length >= 4 &&
        this.accessCodeStatus.state !== 'taken'
      )
    },
  },

  watch: {
    form: {
      deep: true,
      handler() {
        if (!this.isReadyForAutosave) return
        if (!isFormEmpty(this.form)) {
          this.isDirty = true
        }
        this.scheduleAutosave()
      },
    },
    mode() {
      if (!this.isReadyForAutosave) return
      this.scheduleAutosave()
    },
    'form.exam_id'(newExamId) {
      if (!newExamId || this.exams.length === 0) return
      if (this.selectedExam?.id === newExamId) return
      const found = this.exams.find((e) => e.id === newExamId)
      if (found) {
        this.selectedExam = found
      }
    },
    exams(list) {
      if (!this.form.exam_id || list.length === 0) return
      if (this.selectedExam?.id === this.form.exam_id) return
      const found = list.find((e) => e.id === this.form.exam_id)
      if (found) {
        this.selectedExam = found
      }
    },
    selectedExam: {
      handler(exam) {
        if (!exam) {
          this.availableTargets = []
          return
        }
        this.fetchTargets(exam.id)
        if (!this.isDirty || this.form.duration_minutes === 0) {
          this.form.duration_minutes = exam.duration_minutes
          this.durationInput = String(exam.duration_minutes)
        }
      },
    },
    'form.start_time'(newStart) {
      if (
        this.form.duration_mode === 'strict' &&
        newStart &&
        this.form.duration_minutes > 0
      ) {
        const end = addMinutes(newStart, this.form.duration_minutes)
        if (end !== this.form.end_time) {
          this.form.end_time = end
        }
      }
    },
    'form.duration_minutes'(newDur) {
      if (
        this.form.duration_mode === 'strict' &&
        this.form.start_time &&
        newDur > 0
      ) {
        const end = addMinutes(this.form.start_time, newDur)
        if (end !== this.form.end_time) {
          this.form.end_time = end
        }
      }
    },
    'form.end_time'(newEnd) {
      if (
        this.form.duration_mode === 'strict' &&
        this.form.start_time &&
        newEnd
      ) {
        const start = parseTimeToMinutes(this.form.start_time)
        const end = parseTimeToMinutes(newEnd)
        let diff = end - start
        if (diff < 0) diff += 24 * 60
        if (diff > 0 && diff !== this.form.duration_minutes) {
          this.form.duration_minutes = diff
          this.durationInput = String(diff)
        }
      }
    },
    'form.access_code'(newCode) {
      this.scheduleAccessCodeCheck(newCode)
    },
  },

  mounted() {
    this.initDraftState()
    this.fetchExams()
    window.addEventListener('beforeunload', this.handleBeforeUnload)
  },

  beforeUnmount() {
    window.removeEventListener('beforeunload', this.handleBeforeUnload)
    clearTimeout(this.autosaveTimer)
    clearTimeout(this.accessCodeTimer)
  },

  methods: {
    initDraftState() {
      const draft = readDraft()
      if (!draft) {
        this.isReadyForAutosave = true
        return
      }

      if (isFormEmpty(draft.form)) {
        clearDraft()
        this.isReadyForAutosave = true
        return
      }

      this.skipNextAutosave = true
      this.form = { ...createInitialForm(), ...draft.form }
      this.mode = draft.mode || 'pick'
      this.durationInput = String(draft.form.duration_minutes || 90)
      this.lastSavedAt = draft.savedAt
      this.draftRestored = true
      this.isDirty = true
      this.isReadyForAutosave = true
    },

    scheduleAutosave() {
      clearTimeout(this.autosaveTimer)
      this.autosaveTimer = setTimeout(() => {
        if (this.skipNextAutosave) {
          this.skipNextAutosave = false
          return
        }
        if (isFormEmpty(this.form)) return
        const now = Date.now()
        writeDraft({ form: this.form, mode: this.mode, savedAt: now })
        this.lastSavedAt = now
      }, 800)
    },

    handleBeforeUnload(e) {
      if (!this.isDirty) return
      if (isFormEmpty(this.form)) return
      e.preventDefault()
      e.returnValue = ''
    },

    async fetchExams() {
      this.loading = true
      try {
        const { data: { session } } = await supabase.auth.getSession()
        const res = await axios.get(`${this.apiUrl}/api/school-admin/exams`, {
          params: { status: 'published' },
          headers: { Authorization: `Bearer ${session?.access_token}` },
        })
        this.exams = res.data.exams || []
      } catch (e) {
        this.error = e?.response?.data?.error || e?.message || 'Gagal memuat ujian.'
      } finally {
        this.loading = false
      }
    },

    async fetchTargets(examId) {
      try {
        const { data: { session } } = await supabase.auth.getSession()
        const res = await axios.get(
          `${this.apiUrl}/api/school-admin/exam-schedules/available-targets`,
          {
            params: { exam_id: examId },
            headers: { Authorization: `Bearer ${session?.access_token}` },
          }
        )
        this.availableTargets = res.data.targets || []
      } catch (e) {
        this.error =
          e?.response?.data?.error || e?.message || 'Gagal memuat target kelas.'
      }
    },

    scheduleAccessCodeCheck(rawCode) {
      clearTimeout(this.accessCodeTimer)
      const code = String(rawCode || '').trim().toUpperCase()
      if (!code || code.length < 4) {
        this.accessCodeStatus = { state: 'idle' }
        return
      }

      this.accessCodeStatus = { state: 'checking' }
      this.accessCodeTimer = setTimeout(async () => {
        try {
          const { data: { session } } = await supabase.auth.getSession()
          const res = await axios.get(
            `${this.apiUrl}/api/school-admin/exam-schedules/check-access-code`,
            {
              params: { code },
              headers: { Authorization: `Bearer ${session?.access_token}` },
            }
          )
          if (res.data.available) {
            this.accessCodeStatus = { state: 'available' }
          } else {
            this.accessCodeStatus = {
              state: 'taken',
              usedCount: res.data.used_count,
            }
          }
        } catch {
          this.accessCodeStatus = { state: 'idle' }
        }
      }, 500)
    },

    selectExam(exam) {
      this.form.exam_id = exam.id
      this.form.selected_targets = []
      this.selectedExam = exam
      this.isDirty = true
    },

    setStrictMode() {
      this.form.duration_mode = 'strict'
      if (this.form.start_time && this.form.duration_minutes > 0) {
        this.form.end_time = addMinutes(
          this.form.start_time,
          this.form.duration_minutes
        )
      }
    },

    onDurationInput(e) {
      const raw = String(e.target.value || '').replace(/[^0-9]/g, '')
      this.durationInput = raw
      this.form.duration_minutes = raw === '' ? 0 : parseInt(raw, 10)
    },

    onDurationBlur() {
      if (!this.durationInput || parseInt(this.durationInput, 10) === 0) {
        this.durationInput = '60'
        this.form.duration_minutes = 60
      } else {
        const normalized = String(parseInt(this.durationInput, 10))
        this.durationInput = normalized
        this.form.duration_minutes = parseInt(normalized, 10)
      }
    },

    toggleTarget(subGroupId) {
      const exists = this.form.selected_targets.includes(subGroupId)
      this.form.selected_targets = exists
        ? this.form.selected_targets.filter((id) => id !== subGroupId)
        : [...this.form.selected_targets, subGroupId]
      this.isDirty = true
    },

    isTargetSelected(subGroupId) {
      return this.form.selected_targets.includes(subGroupId)
    },

    onAccessCodeInput(e) {
      this.form.access_code = String(e.target.value || '').toUpperCase()
      this.accessCodeStatus = { state: 'idle' }
    },

    regenerateAccessCode() {
      this.form.access_code = generateAccessCode()
      this.accessCodeStatus = { state: 'idle' }
      this.error = null
    },

    async handleSubmit() {
      if (!this.canSubmit) return
      this.submitting = true
      this.error = null
      try {
        const { data: { session } } = await supabase.auth.getSession()
        const payload = {
          exam_id: this.form.exam_id,
          schedule_date: this.form.schedule_date,
          start_time: this.form.start_time,
          end_time: this.form.end_time,
          duration_mode: this.form.duration_mode,
          duration_minutes: this.form.duration_minutes,
          target_sub_group_ids: this.form.selected_targets,
          room: this.form.room,
          supervisor_name: this.form.supervisor_name,
          session_notes: this.form.session_notes,
          access_code: this.form.access_code.trim().toUpperCase(),
          require_login: this.form.require_login,
        }

        await axios.post(`${this.apiUrl}/api/school-admin/exam-schedules`, payload, {
          headers: { Authorization: `Bearer ${session?.access_token}` },
        })

        clearTimeout(this.autosaveTimer)
        clearDraft()
        this.isDirty = false
        this.lastSavedAt = null
        this.router.push('/exam-schedules')
      } catch (e) {
        const msg = e?.response?.data?.error || e?.message || 'Gagal membuat jadwal.'
        if (isAccessCodeConflict(msg)) {
          const newCode = generateAccessCode()
          this.form.access_code = newCode
          this.accessCodeStatus = { state: 'idle' }
          this.error = `Kode akses '${this.form.access_code}' sudah dipakai. Kode baru sudah di-generate: ${newCode}. Silakan submit ulang.`
        } else {
          this.error = msg
        }
      } finally {
        this.submitting = false
      }
    },

    goBack() {
      if (this.isDirty && !isFormEmpty(this.form)) {
        this.pendingLeavePath = '/exam-schedules'
        this.showLeaveConfirm = true
        return
      }
      this.router.push('/exam-schedules')
    },

    confirmLeave() {
      this.isDirty = false
      const dest = this.pendingLeavePath || '/exam-schedules'
      this.pendingLeavePath = null
      this.showLeaveConfirm = false
      this.router.push(dest)
    },

    handleDiscardDraft() {
      if (!window.confirm('Buang draft jadwal yang tersimpan? Semua isian akan hilang.')) return
      clearTimeout(this.autosaveTimer)
      clearDraft()
      this.skipNextAutosave = true
      this.form = createInitialForm()
      this.durationInput = '90'
      this.selectedExam = null
      this.availableTargets = []
      this.mode = 'pick'
      this.draftRestored = false
      this.lastSavedAt = null
      this.accessCodeStatus = { state: 'idle' }
      this.isDirty = false
      this.isReadyForAutosave = true
    },

    dismissRestoredBanner() {
      this.draftRestored = false
    },
  },
}
</script>

<template>
  <!-- Loading state -->
  <div v-if="loading" class="mx-auto max-w-6xl space-y-6">
    <div class="flex items-center gap-3">
      <button
        type="button"
        @click="goBack"
        class="grid h-9 w-9 place-items-center rounded-xl border border-gray-200 bg-white text-gray-500 transition-colors hover:bg-gray-50 hover:text-gray-800"
      >
        <ArrowLeftIcon class="h-4 w-4" />
      </button>
      <h1 class="text-lg font-bold text-gray-800">Memuat...</h1>
    </div>
    <div class="h-96 animate-pulse rounded-2xl border border-gray-200/80 bg-white" />
  </div>

  <!-- Main page -->
  <div v-else class="mx-auto max-w-6xl space-y-6">
    <!-- Header -->
    <div class="flex items-center gap-3">
      <button
        type="button"
        @click="goBack"
        class="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-gray-200 bg-white text-gray-500 transition-colors hover:bg-gray-50 hover:text-gray-800"
      >
        <ArrowLeftIcon class="h-4 w-4" />
      </button>
      <div class="min-w-0 flex-1">
        <h1 class="text-lg font-bold text-gray-800">Buat Jadwal Ujian</h1>
        <p class="truncate text-xs text-gray-500">
          Tentukan waktu, peserta, dan akses ujian
        </p>
      </div>

      <div
        v-if="savedLabel"
        class="hidden shrink-0 items-center gap-1.5 rounded-lg border border-emerald-200/80 bg-emerald-50 px-2.5 py-1.5 text-[11px] font-medium text-emerald-700 sm:flex"
      >
        <BookmarkIcon class="h-3.5 w-3.5" />
        {{ savedLabel }}
      </div>
    </div>

    <!-- Banner draft dipulihkan -->
    <div
      v-if="draftRestored"
      class="flex items-start gap-3 rounded-xl border border-amber-200/80 bg-amber-50 p-3.5 shadow-2xs"
    >
      <ArrowPathIcon class="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
      <div class="min-w-0 flex-1">
        <p class="text-xs font-bold text-amber-900">Draft Dipulihkan</p>
        <p class="mt-0.5 text-[11px] leading-relaxed text-amber-700">
          Kami menemukan draft jadwal ujian yang belum tersimpan di perangkat
          ini dan memulihkannya otomatis.
        </p>
      </div>
      <div class="flex shrink-0 items-center gap-1.5">
        <button
          type="button"
          @click="handleDiscardDraft"
          class="inline-flex items-center gap-1 rounded-lg border border-amber-300/80 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-amber-700 transition-colors hover:bg-amber-100"
        >
          <TrashIcon class="h-3.5 w-3.5" /> Buang
        </button>
        <button
          type="button"
          @click="dismissRestoredBanner"
          class="grid h-7 w-7 place-items-center rounded-lg text-amber-600 transition-colors hover:bg-amber-100"
          aria-label="Tutup"
        >
          <XCircleIcon class="h-4 w-4" />
        </button>
      </div>
    </div>

    <!-- Error -->
    <div
      v-if="error"
      class="flex items-start gap-2 rounded-xl border border-rose-200/80 bg-rose-50 p-3 text-xs text-rose-700"
    >
      <ExclamationCircleIcon class="mt-0.5 h-4 w-4 shrink-0" />
      <span class="flex-1">{{ error }}</span>
      <button
        type="button"
        @click="error = null"
        class="shrink-0 text-rose-500 hover:text-rose-700"
        aria-label="Tutup"
      >
        <XCircleIcon class="h-4 w-4" />
      </button>
    </div>

    <!-- Sumber Soal -->
    <div class="rounded-2xl border border-gray-200/80 bg-white p-5 shadow-2xs">
      <p class="mb-3 text-xs font-bold uppercase tracking-wider text-gray-500">
        Sumber Soal
      </p>
      <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <ScheduleModeCard
          :active="mode === 'pick'"
          title="Ambil dari Bank Soal"
          desc="Pilih ujian yang sudah dipublish"
          @click="mode = 'pick'"
        >
          <template #icon>
            <DocumentTextIcon class="h-4 w-4" />
          </template>
        </ScheduleModeCard>

        <ScheduleModeCard
          :active="mode === 'custom'"
          title="Buat Baru"
          desc="Buat soal baru + jadwal sekaligus"
          @click="mode = 'custom'"
        >
          <template #icon>
            <SparklesIcon class="h-4 w-4" />
          </template>
        </ScheduleModeCard>
      </div>
    </div>

    <!-- Pilih Ujian -->
    <div
      v-if="mode === 'pick'"
      class="rounded-2xl border border-gray-200/80 bg-white p-6 shadow-sm"
    >
      <label class="mb-2 block text-sm font-bold text-gray-800">
        Pilih Ujian <span class="text-rose-500">*</span>
      </label>

      <div
        v-if="exams.length === 0"
        class="rounded-xl border border-dashed border-gray-200 bg-gray-50/60 p-6 text-center"
      >
        <p class="mb-1 text-sm font-semibold text-gray-800">
          Belum ada ujian published
        </p>
        <p class="text-xs text-gray-500">
          Buat ujian dulu di menu "Kelola Ujian" atau pakai mode "Buat Baru".
        </p>
      </div>

      <div v-else class="space-y-2">
        <button
          v-for="e in exams"
          :key="e.id"
          type="button"
          @click="selectExam(e)"
          class="flex w-full items-start gap-3 rounded-xl border p-4 text-left transition-colors"
          :class="
            form.exam_id === e.id
              ? 'border-green-600 bg-green-50/70 ring-2 ring-green-600/15'
              : 'border-gray-200 bg-white hover:border-green-500/40'
          "
        >
          <div class="flex-1">
            <div class="mb-1 flex items-center gap-2">
              <span class="text-sm font-bold text-gray-800">{{ e.title }}</span>
              <span class="rounded-md bg-gray-100 px-2 py-0.5 text-[10px] font-semibold text-gray-600">
                {{ e.subject }}
              </span>
            </div>
            <div class="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-gray-500">
              <span>{{ e.total_questions }} soal</span>
              <span>•</span>
              <span>{{ e.duration_minutes }} menit</span>
              <span>•</span>
              <span>{{ e.targets?.length || 0 }} sub kelas target</span>
            </div>
          </div>
          <span
            v-if="form.exam_id === e.id"
            class="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-green-600 text-xs text-white"
          >
            ✓
          </span>
        </button>
      </div>
    </div>

    <!-- Detail Jadwal saat ujian dipilih -->
    <template v-if="selectedExam">
      <!-- Mode & Waktu Pelaksanaan -->
      <div class="rounded-2xl border border-gray-200/80 bg-white p-6 shadow-sm">
        <div class="mb-4 flex items-center gap-2">
          <ClockIcon class="h-4 w-4 text-green-600" />
          <h3 class="text-sm font-bold text-gray-800">
            Mode & Waktu Pelaksanaan
          </h3>
        </div>

        <div class="mb-5">
          <label class="mb-2 block text-xs font-semibold text-gray-800">
            Mode Durasi <span class="text-rose-500">*</span>
          </label>
          <div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <button
              type="button"
              @click="setStrictMode"
              class="flex items-start gap-3 rounded-xl border p-3.5 text-left transition-colors"
              :class="
                form.duration_mode === 'strict'
                  ? 'border-green-600 bg-green-50/70 ring-2 ring-green-600/15'
                  : 'border-gray-200 bg-white hover:border-green-500/40'
              "
            >
              <ClockIcon
                class="mt-0.5 h-4 w-4 shrink-0"
                :class="form.duration_mode === 'strict' ? 'text-green-600' : 'text-gray-400'"
              />
              <div>
                <p class="text-xs font-bold text-gray-800">Mengikat Jam</p>
                <p class="text-[10px] leading-relaxed text-gray-500">
                  Semua siswa mulai & selesai di jam yang sama.
                  <br />
                  Contoh: 07:00 - 08:00.
                </p>
              </div>
            </button>

            <button
              type="button"
              @click="form.duration_mode = 'flexible'"
              class="flex items-start gap-3 rounded-xl border p-3.5 text-left transition-colors"
              :class="
                form.duration_mode === 'flexible'
                  ? 'border-green-600 bg-green-50/70 ring-2 ring-green-600/15'
                  : 'border-gray-200 bg-white hover:border-green-500/40'
              "
            >
              <ArrowPathIcon
                class="mt-0.5 h-4 w-4 shrink-0"
                :class="form.duration_mode === 'flexible' ? 'text-green-600' : 'text-gray-400'"
              />
              <div>
                <p class="text-xs font-bold text-gray-800">Fleksibel</p>
                <p class="text-[10px] leading-relaxed text-gray-500">
                  Window waktu buka. Siswa mulai kapanpun asal selesai
                  dalam durasi.
                  <br />
                  Contoh: buka 09:00 - 18:00, durasi 60 menit.
                </p>
              </div>
            </button>
          </div>
        </div>

        <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label class="mb-1.5 block text-xs font-semibold text-gray-800">
              Tanggal <span class="text-rose-500">*</span>
            </label>
            <input
              v-model="form.schedule_date"
              type="date"
              class="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-gray-800 outline-none transition-colors focus:border-green-500"
            />
          </div>

          <div>
            <label class="mb-1.5 block text-xs font-semibold text-gray-800">
              {{ form.duration_mode === 'strict' ? 'Jam Mulai' : 'Jam Buka' }}
              <span class="text-rose-500">*</span>
            </label>
            <input
              v-model="form.start_time"
              type="time"
              class="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-gray-800 outline-none transition-colors focus:border-green-500"
            />
          </div>

          <div>
            <label class="mb-1.5 block text-xs font-semibold text-gray-800">
              {{ form.duration_mode === 'strict' ? 'Jam Selesai' : 'Jam Tutup' }}
              <span class="text-rose-500">*</span>
            </label>
            <input
              v-model="form.end_time"
              type="time"
              class="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-gray-800 outline-none transition-colors focus:border-green-500"
            />
          </div>
        </div>

        <div class="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label class="mb-1.5 block text-xs font-semibold text-gray-800">
              Durasi Mengerjakan (menit)
              <span class="text-rose-500">*</span>
            </label>
            <input
              type="text"
              inputmode="numeric"
              :value="durationInput"
              @input="onDurationInput"
              @blur="onDurationBlur"
              class="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-gray-800 outline-none transition-colors focus:border-green-500"
            />
            <p class="mt-1 text-[10px] text-gray-400">
              {{
                form.duration_mode === 'strict'
                  ? 'Auto-adjust dari jam selesai.'
                  : 'Waktu maksimal siswa mengerjakan dari dia mulai.'
              }}
            </p>
          </div>

          <div class="flex items-end">
            <div class="w-full rounded-lg border border-blue-200/70 bg-blue-50/80 px-3 py-2 text-xs text-blue-800">
              <ClockIcon class="mr-1 inline h-3.5 w-3.5" />
              <template v-if="form.duration_mode === 'strict'">
                Ujian berjalan <b>{{ form.duration_minutes }} menit</b>
                (pukul {{ form.start_time }} - {{ form.end_time }})
              </template>
              <template v-else>
                Siswa punya waktu <b>{{ form.duration_minutes }} menit</b>
                dari waktu mulai. Window buka pukul {{ form.start_time }} -
                {{ form.end_time }}.
              </template>
            </div>
          </div>
        </div>
      </div>

      <!-- Peserta Ujian -->
      <div class="rounded-2xl border border-gray-200/80 bg-white p-6 shadow-sm">
        <div class="mb-4 flex items-center justify-between">
          <div class="flex items-center gap-2">
            <UsersIcon class="h-4 w-4 text-green-600" />
            <h3 class="text-sm font-bold text-gray-800">Peserta Ujian</h3>
          </div>
          <span class="text-[11px] text-gray-500">
            {{ form.selected_targets.length }} sub kelas dipilih
          </span>
        </div>

        <p v-if="availableTargets.length === 0" class="text-xs text-gray-500">
          Memuat daftar kelas...
        </p>

        <div v-else class="space-y-2">
          <label
            v-for="t in availableTargets"
            :key="t.class_sub_group_id"
            class="flex cursor-pointer items-center gap-3 rounded-xl border p-3.5 transition-colors"
            :class="
              isTargetSelected(t.class_sub_group_id)
                ? 'border-green-600 bg-green-50/70'
                : 'border-gray-200 bg-white hover:border-green-500/40'
            "
          >
            <input
              type="checkbox"
              class="sr-only"
              :checked="isTargetSelected(t.class_sub_group_id)"
              @change="toggleTarget(t.class_sub_group_id)"
            />
            <span
              class="grid h-5 w-5 shrink-0 place-items-center rounded border-2 text-xs"
              :class="
                isTargetSelected(t.class_sub_group_id)
                  ? 'border-green-600 bg-green-600 text-white'
                  : 'border-gray-300'
              "
            >
              <span v-if="isTargetSelected(t.class_sub_group_id)">✓</span>
            </span>
            <div class="min-w-0 flex-1">
              <div class="text-sm font-semibold text-gray-800">
                {{ t.class_sub_group_name }}
              </div>
              <div class="text-[11px] text-gray-500">
                {{ t.class_group_name }} • {{ t.student_count }} siswa
              </div>
            </div>
          </label>
        </div>

        <div class="mt-4 rounded-xl border border-green-200/60 bg-green-50/60 p-3 text-center">
          <p class="text-xs text-gray-600">
            Total peserta:
            <b class="text-green-700">{{ totalStudents }} siswa</b>
          </p>
        </div>
      </div>

      <!-- Detail Pelaksanaan -->
      <div class="rounded-2xl border border-gray-200/80 bg-white p-6 shadow-sm">
        <div class="mb-4 flex items-center gap-2">
          <MapPinIcon class="h-4 w-4 text-green-600" />
          <h3 class="text-sm font-bold text-gray-800">Detail Pelaksanaan</h3>
        </div>

        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label class="mb-1.5 block text-xs font-semibold text-gray-800">
              Ruang
            </label>
            <input
              v-model="form.room"
              type="text"
              placeholder="Contoh: Lab Komputer 1"
              class="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-gray-800 outline-none transition-colors focus:border-green-500"
            />
          </div>

          <div>
            <label class="mb-1.5 block text-xs font-semibold text-gray-800">
              Pengawas
            </label>
            <input
              v-model="form.supervisor_name"
              type="text"
              list="supervisors"
              placeholder="Nama pengawas"
              class="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-gray-800 outline-none transition-colors focus:border-green-500"
            />
            <datalist id="supervisors">
              <option v-for="s in SUPERVISOR_SUGGESTIONS" :key="s" :value="s" />
            </datalist>
          </div>
        </div>

        <div class="mt-4">
          <label class="mb-1.5 block text-xs font-semibold text-gray-800">
            Catatan
          </label>
          <textarea
            v-model="form.session_notes"
            rows="2"
            placeholder="Catatan untuk siswa (opsional)"
            class="w-full resize-none rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-gray-800 outline-none transition-colors focus:border-green-500"
          />
        </div>
      </div>

      <!-- Akses Siswa -->
      <div class="rounded-2xl border border-gray-200/80 bg-white p-6 shadow-sm">
        <div class="mb-4 flex items-center gap-2">
          <LockClosedIcon class="h-4 w-4 text-green-600" />
          <h3 class="text-sm font-bold text-gray-800">Akses Siswa</h3>
        </div>

        <div>
          <label class="mb-1.5 block text-xs font-semibold text-gray-800">
            Kode Akses
          </label>
          <div class="flex gap-2">
            <div class="relative flex-1">
              <input
                type="text"
                :value="form.access_code"
                maxlength="12"
                @input="onAccessCodeInput"
                class="w-full rounded-xl border px-3.5 py-2.5 pr-10 font-mono text-sm font-bold tracking-wider text-gray-800 outline-none transition-colors"
                :class="
                  accessCodeStatus.state === 'taken'
                    ? 'border-rose-400 bg-rose-50 focus:border-rose-500'
                    : accessCodeStatus.state === 'available'
                    ? 'border-emerald-400 bg-emerald-50 focus:border-emerald-500'
                    : 'border-gray-200 bg-white focus:border-green-500'
                "
              />
              <span class="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2">
                <ArrowPathIcon
                  v-if="accessCodeStatus.state === 'checking'"
                  class="h-4 w-4 animate-spin text-gray-400"
                />
                <CheckCircleIcon
                  v-else-if="accessCodeStatus.state === 'available'"
                  class="h-4 w-4 text-emerald-600"
                />
                <XCircleIcon
                  v-else-if="accessCodeStatus.state === 'taken'"
                  class="h-4 w-4 text-rose-600"
                />
              </span>
            </div>

            <button
              type="button"
              @click="regenerateAccessCode"
              class="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-xs font-semibold text-gray-600 transition-colors hover:bg-gray-50"
            >
              <ArrowPathIcon class="h-3.5 w-3.5" /> Generate
            </button>
          </div>

          <p
            v-if="accessCodeStatus.state === 'taken'"
            class="mt-1.5 flex items-center gap-1 text-[11px] text-rose-600"
          >
            <XCircleIcon class="h-3.5 w-3.5 shrink-0" />
            Kode akses sudah dipakai ({{ accessCodeStatus.usedCount }} jadwal
            aktif). Generate ulang atau ubah kode.
          </p>
          <p
            v-else-if="accessCodeStatus.state === 'available'"
            class="mt-1.5 flex items-center gap-1 text-[11px] text-emerald-600"
          >
            <CheckCircleIcon class="h-3.5 w-3.5 shrink-0" />
            Kode akses tersedia.
          </p>
          <p v-else class="mt-1.5 text-[10px] text-gray-400">
            Bagikan kode ini ke siswa untuk masuk ujian
          </p>
        </div>

        <label class="mt-4 flex cursor-pointer items-start gap-3 rounded-xl border border-gray-200/80 p-3.5 transition-colors hover:bg-gray-50/50">
          <input
            v-model="form.require_login"
            type="checkbox"
            class="mt-0.5 h-4 w-4 accent-green-600"
          />
          <div>
            <span class="text-sm font-semibold text-gray-800">
              Wajib login siswa
            </span>
            <p class="text-[11px] leading-relaxed text-gray-500">
              Jika dicentang, siswa harus login pakai akun sekolah. Jika
              tidak, siswa cukup input NISN + kode akses.
            </p>
          </div>
        </label>
      </div>
    </template>

    <!-- Footer Actions -->
    <div class="flex flex-wrap justify-between gap-3 pt-2">
      <button
        type="button"
        :disabled="submitting"
        @click="goBack"
        class="rounded-xl border border-gray-200 bg-white px-5 py-2.5 text-xs font-semibold text-gray-600 transition-colors hover:bg-gray-50 disabled:opacity-50"
      >
        Batal
      </button>
      <button
        type="button"
        :disabled="!canSubmit || submitting"
        @click="handleSubmit"
        class="inline-flex items-center gap-2 rounded-xl bg-green-600 px-6 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-40"
      >
        {{ submitting ? 'Menyimpan...' : 'Buat Jadwal' }}
      </button>
    </div>

    <!-- Modal konfirmasi keluar -->
    <div v-if="showLeaveConfirm" class="fixed inset-0 z-[70] flex items-center justify-center p-4">
      <div
        class="absolute inset-0 bg-black/40 backdrop-blur-xs"
        @click="showLeaveConfirm = false"
      />
      <div class="relative w-full max-w-md rounded-2xl border border-gray-200/80 bg-white p-6 shadow-xl">
        <h3 class="mb-2 text-center text-base font-bold text-gray-800">
          Keluar dari Form?
        </h3>
        <p class="mb-6 text-center text-xs leading-relaxed text-gray-500">
          Perubahan Anda sudah tersimpan sebagai <b class="text-gray-700">draft lokal</b> di
          perangkat ini. Anda bisa melanjutkannya nanti.
        </p>
        <div class="flex gap-3">
          <button
            type="button"
            @click="showLeaveConfirm = false"
            class="flex-1 rounded-xl border border-gray-200 bg-white px-4 py-2 text-xs font-semibold text-gray-600 transition-colors hover:bg-gray-50"
          >
            Lanjut Isi
          </button>
          <button
            type="button"
            @click="confirmLeave"
            class="flex-1 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-rose-700"
          >
            Ya, Keluar
          </button>
        </div>
      </div>
    </div>
  </div>
</template>