<script>
import axios from 'axios'
import { supabase } from '@/lib/supabase'
import {
  ArrowLeftIcon,
  ExclamationCircleIcon,
  ArrowPathIcon,
  CheckCircleIcon,
  XCircleIcon,
  ClockIcon,
  UserIcon,
  ExclamationTriangleIcon,
  DocumentCheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  FlagIcon,
  CalendarIcon,
  WifiIcon,
} from '@heroicons/vue/24/outline'

const STATUS_CONFIG = {
  in_progress: {
    label: 'Mengerjakan', bg: 'bg-blue-50', text: 'text-blue-700',
    icon: 'ClockIcon',
  },
  submitted: {
    label: 'Selesai', bg: 'bg-emerald-50', text: 'text-emerald-700',
    icon: 'CheckCircleIcon',
  },
  graded: {
    label: 'Sudah Dinilai', bg: 'bg-green-50', text: 'text-green-700',
    icon: 'CheckCircleIcon',
  },
  graded_with_pending: {
    label: 'Nilai Parsial', bg: 'bg-amber-50', text: 'text-amber-700',
    icon: 'ExclamationTriangleIcon',
  },
}

export default {
  name: 'ExamSubmissionDetailPage',

  components: {
    ArrowLeftIcon, ExclamationCircleIcon, ArrowPathIcon,
    CheckCircleIcon, XCircleIcon, ClockIcon, UserIcon,
    ExclamationTriangleIcon, DocumentCheckIcon, ChevronLeftIcon,
    ChevronRightIcon, FlagIcon, CalendarIcon, WifiIcon,
  },

  data() {
    return {
      submission: null,
      loading: true,
      error: null,
      filter: 'all',
      savingId: null,
      apiUrl: import.meta.env.VITE_API_URL,
      STATUS_CONFIG,
    }
  },

  computed: {
    scheduleId() {
      return this.$route.params.scheduleId
    },
    submissionId() {
      return this.$route.params.submissionId
    },
    statusCfg() {
      return this.submission ? this.STATUS_CONFIG[this.submission.status] : null
    },
    pendingCount() {
      if (!this.submission) return 0
      return this.submission.answers.filter(
        (a) => a.type === 'essay' && (a.score === null || a.score === undefined)
      ).length
    },
    filteredAnswers() {
      if (!this.submission) return []
      return this.submission.answers.filter((a) => {
        if (this.filter === 'all') return true
        if (this.filter === 'mc') return a.type === 'multiple_choice'
        if (this.filter === 'essay') return a.type === 'essay'
        if (this.filter === 'pending') {
          return a.type === 'essay' && (a.score === null || a.score === undefined)
        }
        return true
      })
    },
  },

  mounted() {
    this.fetchDetail()
  },

  methods: {
    getErrorMessage(e) {
      if (axios.isAxiosError(e)) {
        return e.response?.data?.error || e.message
      }
      if (e instanceof Error) return e.message
      return String(e)
    },
    formatDateTime(iso) {
      const d = new Date(iso)
      return d.toLocaleString('id-ID', {
        day: 'numeric', month: 'short', year: 'numeric',
        hour: '2-digit', minute: '2-digit',
      })
    },

    async fetchDetail() {
      if (!this.submissionId) return
      this.loading = true
      this.error = null
      try {
        const { data: { session } } = await supabase.auth.getSession()
        const res = await axios.get(
          `${this.apiUrl}/api/school-admin/exam-submissions/${this.submissionId}`,
          { headers: { Authorization: `Bearer ${session?.access_token}` } }
        )
        this.submission = res.data.submission
        this.submission.answers = this.submission.answers.map((a) => ({
          ...a,
          _essayScore: a.score ?? 0,
          _feedback: a.feedback ?? '',
        }))
      } catch (e) {
        this.error = this.getErrorMessage(e)
      } finally {
        this.loading = false
      }
    },

    async handleSaveGrade(questionId, score, feedback) {
      if (!this.submissionId) return
      this.savingId = questionId
      try {
        const { data: { session } } = await supabase.auth.getSession()
        await axios.patch(
          `${this.apiUrl}/api/school-admin/exam-submissions/${this.submissionId}/grade-essay`,
          { question_id: questionId, score, feedback },
          { headers: { Authorization: `Bearer ${session?.access_token}` } }
        )
        await this.fetchDetail()
      } catch (e) {
        alert(this.getErrorMessage(e))
      } finally {
        this.savingId = null
      }
    },

    goBackToMonitor() {
      this.$router.push(`/exam-schedules/${this.scheduleId}/monitor`)
    },
    goToGrades() {
      this.$router.push(`/exam-schedules/${this.scheduleId}/grades`)
    },
    goBack() {
      this.$router.go(-1)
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
        @click="goBackToMonitor"
        class="grid h-9 w-9 place-items-center rounded-xl bg-white text-gray-500 shadow-2xs transition-colors hover:bg-gray-50 hover:text-gray-700"
      >
        <ArrowLeftIcon class="h-4 w-4" />
      </button>
      <div class="min-w-0 flex-1">
        <h1 class="truncate text-sm font-medium text-gray-500">Detail Jawaban Siswa</h1>
      </div>
    </div>
    <div class="flex h-64 items-center justify-center rounded-2xl bg-white shadow-2xs">
      <ArrowPathIcon class="h-6 w-6 animate-spin text-green-600" />
    </div>
  </div>

  <!-- Error -->
  <div v-else-if="error || !submission" class="mx-auto max-w-5xl space-y-5">
    <div class="flex items-center gap-3">
      <button
        type="button"
        @click="goBackToMonitor"
        class="grid h-9 w-9 place-items-center rounded-xl bg-white text-gray-500 shadow-2xs transition-colors hover:bg-gray-50 hover:text-gray-700"
      >
        <ArrowLeftIcon class="h-4 w-4" />
      </button>
      <div class="min-w-0 flex-1">
        <h1 class="truncate text-sm font-medium text-gray-500">Detail Jawaban Siswa</h1>
      </div>
    </div>
    <div class="flex items-start gap-2 rounded-2xl bg-rose-50 p-4 text-sm text-rose-700 shadow-2xs">
      <ExclamationCircleIcon class="mt-0.5 h-4 w-4 shrink-0" />
      <span>{{ error || 'Submission tidak ditemukan' }}</span>
    </div>
  </div>

  <!-- Main -->
  <div v-else class="mx-auto max-w-5xl space-y-5">
    <!-- Header -->
    <div class="flex items-center gap-3">
      <button
        type="button"
        @click="goBackToMonitor"
        class="grid h-9 w-9 place-items-center rounded-xl bg-white text-gray-500 shadow-2xs transition-colors hover:bg-gray-50 hover:text-gray-700"
      >
        <ArrowLeftIcon class="h-4 w-4" />
      </button>
      <div class="min-w-0 flex-1">
        <h1 class="truncate text-sm font-medium text-gray-500">Detail Jawaban Siswa</h1>
      </div>
    </div>

    <!-- Hero card (Tanpa Border) -->
    <div class="overflow-hidden rounded-2xl bg-white shadow-2xs">
      <div class="p-6">
        <div class="mb-4 flex flex-wrap items-start gap-4">
          <div class="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-green-600 text-xl font-bold text-white shadow-2xs">
            {{ submission.student_name.charAt(0).toUpperCase() }}
          </div>
          <div class="min-w-0 flex-1">
            <div class="mb-1.5 flex flex-wrap items-center gap-2">
              <h1 class="text-xl font-bold text-gray-800">{{ submission.student_name }}</h1>
              <span
                class="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[10px] font-bold uppercase"
                :class="[statusCfg.bg, statusCfg.text]"
              >
                <component :is="statusCfg.icon" class="h-3 w-3" />
                {{ statusCfg.label }}
              </span>
              <span
                v-if="submission.is_flagged"
                class="inline-flex items-center gap-1 rounded-md bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-700"
              >
                <FlagIcon class="h-3 w-3" /> FLAGGED
              </span>
            </div>

            <div class="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-gray-500">
              <span class="inline-flex items-center gap-1">
                <UserIcon class="h-3 w-3 text-gray-400" />
                NISN: {{ submission.student_nisn || '—' }}
              </span>
              <template v-if="submission.class_sub_group_name">
                <span>•</span>
                <span>{{ submission.class_sub_group_name }}</span>
              </template>
              <span>•</span>
              <span>{{ submission.exam_title }}</span>
            </div>
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl bg-slate-50/90 p-3 text-[11px] text-gray-500">
          <span v-if="submission.time_spent_seconds != null" class="inline-flex items-center gap-1">
            <ClockIcon class="h-3.5 w-3.5 text-gray-400" />
            Durasi: <b class="text-gray-800">{{ Math.round(submission.time_spent_seconds / 60) }} menit</b>
          </span>
          <span v-if="submission.submitted_at" class="inline-flex items-center gap-1">
            <CalendarIcon class="h-3.5 w-3.5 text-gray-400" />
            Submit: <b class="text-gray-800">{{ formatDateTime(submission.submitted_at) }}</b>
          </span>
          <span
            class="inline-flex items-center gap-1"
            :class="submission.tab_switch_count > 0 ? 'text-rose-600' : ''"
          >
            <ExclamationTriangleIcon class="h-3.5 w-3.5" />
            Tab switch: <b>{{ submission.tab_switch_count }}×</b>
          </span>
          <span v-if="submission.ip_address" class="inline-flex items-center gap-1">
            <WifiIcon class="h-3.5 w-3.5 text-gray-400" />
            IP: <b class="font-mono text-[10px] text-gray-800">{{ submission.ip_address }}</b>
          </span>
        </div>
      </div>

      <!-- Score summary (Tanpa Border) -->
      <div class="grid grid-cols-2 divide-y divide-gray-100 bg-slate-50/40 sm:grid-cols-4 sm:divide-x sm:divide-y-0">
        <div class="p-4">
          <p class="text-[10px] font-semibold uppercase tracking-wider text-gray-500">Skor Diperoleh</p>
          <p class="mt-1 text-2xl font-bold text-green-700">
            {{ submission.total_score ?? 0 }}<span class="text-sm font-semibold text-gray-400">/{{ submission.max_score ?? 0 }}</span>
          </p>
        </div>
        <div class="p-4">
          <p class="text-[10px] font-semibold uppercase tracking-wider text-gray-500">Persentase</p>
          <p class="mt-1 text-2xl font-bold text-gray-800">{{ (submission.percentage ?? 0).toFixed(1) }}%</p>
        </div>
        <div class="p-4">
          <p class="text-[10px] font-semibold uppercase tracking-wider text-gray-500">KKM</p>
          <p class="mt-1 text-2xl font-bold text-gray-800">{{ submission.passing_score }}</p>
        </div>
        <div class="p-4">
          <p class="text-[10px] font-semibold uppercase tracking-wider text-gray-500">Status Kelulusan</p>
          <p
            class="mt-1 text-2xl font-bold"
            :class="submission.is_passed ? 'text-emerald-600' : submission.is_passed === false ? 'text-rose-600' : 'text-gray-800'"
          >
            {{ submission.is_passed === null ? '—' : submission.is_passed ? 'LULUS' : 'TIDAK LULUS' }}
          </p>
        </div>
      </div>

      <!-- Pending notice -->
      <div v-if="pendingCount > 0" class="bg-amber-50/90 px-6 py-3">
        <p class="text-xs font-semibold text-amber-800">
          ⚠ Ada {{ pendingCount }} soal essay yang belum dinilai
        </p>
        <p class="text-[11px] text-amber-700">
          Skor di atas masih parsial. Klik "Belum Dinilai" di bawah untuk mulai mengoreksi.
        </p>
      </div>
    </div>

    <!-- Filter (Tanpa Border) -->
    <div class="rounded-2xl bg-white p-2.5 shadow-2xs">
      <div class="flex flex-wrap items-center gap-1.5">
        <button
          v-for="tab in [
            { key: 'all', label: 'Semua', count: submission.answers.length },
            { key: 'mc', label: 'Pilihan Ganda', count: submission.answers.filter(a => a.type === 'multiple_choice').length },
            { key: 'essay', label: 'Essay', count: submission.answers.filter(a => a.type === 'essay').length },
            { key: 'pending', label: 'Belum Dinilai', count: pendingCount },
          ]"
          :key="tab.key"
          type="button"
          @click="filter = tab.key"
          class="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition"
          :class="filter === tab.key ? 'bg-green-600 text-white' : 'text-gray-600 hover:bg-gray-100/80'"
        >
          {{ tab.label }}
          <span
            class="rounded-md px-1.5 py-0.5 text-[10px] font-bold"
            :class="filter === tab.key ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-600'"
          >
            {{ tab.count }}
          </span>
        </button>
      </div>
    </div>

    <!-- Answers -->
    <div v-if="filteredAnswers.length === 0" class="rounded-2xl bg-white p-12 text-center shadow-2xs">
      <p class="text-sm font-bold text-gray-800">Tidak ada soal yang cocok</p>
      <p class="mt-1 text-xs text-gray-500">Coba ubah filter di atas.</p>
    </div>

    <div v-else class="space-y-3">
      <div
        v-for="answer in filteredAnswers"
        :key="answer.question_id"
        class="overflow-hidden rounded-2xl bg-white shadow-2xs"
        :class="answer.type === 'essay' && (answer.score === null || answer.score === undefined) ? 'ring-2 ring-amber-200/80' : ''"
      >
        <!-- Header -->
        <div class="flex flex-wrap items-center gap-2 px-5 py-3.5">
          <span class="text-sm font-bold text-gray-800">
            Soal #{{ submission.answers.findIndex(a => a.question_id === answer.question_id) + 1 }}
          </span>
          <span
            class="rounded-md px-2 py-0.5 text-[10px] font-bold"
            :class="answer.type === 'multiple_choice' ? 'bg-blue-50 text-blue-700' : 'bg-amber-50 text-amber-700'"
          >
            {{ answer.type === 'multiple_choice' ? 'PG' : 'Essay' }}
          </span>

          <span
            v-if="answer.type === 'multiple_choice' && answer.is_correct !== null"
            class="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-bold"
            :class="answer.is_correct ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'"
          >
            <CheckCircleIcon v-if="answer.is_correct" class="h-3 w-3" />
            <XCircleIcon v-else class="h-3 w-3" />
            {{ answer.is_correct ? 'Benar' : 'Salah' }}
          </span>

          <span
            v-if="answer.type === 'essay' && (answer.score === null || answer.score === undefined)"
            class="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-700"
          >
            <ExclamationTriangleIcon class="h-3 w-3" /> Belum Dinilai
          </span>

          <span class="ml-auto text-xs font-bold text-gray-800">
            {{ answer.score != null ? answer.score : '—' }}<span class="font-medium text-gray-400">/{{ answer.max_score }} poin</span>
          </span>
        </div>

        <!-- Body -->
        <div class="px-5 pb-5">
          <!-- MCQ -->
          <div v-if="answer.type === 'multiple_choice'" class="space-y-2">
            <div class="rounded-xl bg-slate-50/90 p-3.5">
              <p class="mb-1 text-[10px] font-bold uppercase tracking-wider text-gray-400">Jawaban Siswa</p>
              <p class="text-sm font-semibold text-gray-800">{{ answer.answer || '(tidak dijawab)' }}</p>
            </div>
          </div>

          <!-- Essay -->
          <div v-else class="space-y-4">
            <div>
              <p class="mb-1.5 text-[11px] font-bold text-gray-500">Jawaban Siswa</p>
              <div class="rounded-xl bg-slate-50/90 p-4">
                <p class="whitespace-pre-wrap text-sm text-gray-800">{{ answer.answer || '(tidak dijawab)' }}</p>
              </div>
            </div>

            <!-- Grading form (Tanpa Border) -->
            <div class="rounded-xl bg-emerald-50/50 p-4">
              <p class="mb-3 text-xs font-bold text-green-700">Penilaian Essay</p>

              <div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div class="sm:col-span-1">
                  <label class="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-gray-500">
                    Skor (0 - {{ answer.max_score }})
                  </label>
                  <input
                    v-model.number="answer._essayScore"
                    type="number"
                    :min="0"
                    :max="answer.max_score"
                    step="0.5"
                    class="w-full rounded-xl bg-white px-3 py-2 text-sm font-bold text-gray-800 shadow-2xs outline-none transition-shadow focus:ring-2 focus:ring-green-500/30"
                  />
                </div>
                <div class="sm:col-span-2">
                  <label class="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-gray-500">
                    Feedback (opsional)
                  </label>
                  <input
                    v-model="answer._feedback"
                    type="text"
                    placeholder="Catatan untuk siswa..."
                    class="w-full rounded-xl bg-white px-3 py-2 text-sm text-gray-800 shadow-2xs outline-none transition-shadow focus:ring-2 focus:ring-green-500/30"
                  />
                </div>
              </div>

              <!-- Quick score -->
              <div class="mt-3 flex flex-wrap items-center gap-1.5">
                <span class="text-[10px] text-gray-500">Cepat:</span>
                <button
                  v-for="ratio in [0, 0.5, 0.75, 1]"
                  :key="ratio"
                  type="button"
                  @click="answer._essayScore = answer.max_score * ratio"
                  class="rounded-md bg-white px-2 py-0.5 text-[10px] font-semibold text-gray-600 shadow-2xs transition-colors hover:bg-gray-50"
                >
                  {{ answer.max_score * ratio }}
                </button>
              </div>

              <button
                type="button"
                :disabled="savingId === answer.question_id"
                @click="handleSaveGrade(answer.question_id, answer._essayScore, answer._feedback)"
                class="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-green-600 px-4 py-2 text-xs font-semibold text-white shadow-2xs transition-colors hover:bg-green-700 disabled:opacity-50"
              >
                <template v-if="savingId === answer.question_id">
                  <ArrowPathIcon class="h-3.5 w-3.5 animate-spin" /> Menyimpan...
                </template>
                <template v-else>
                  <DocumentCheckIcon class="h-3.5 w-3.5" /> Simpan Penilaian
                </template>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Footer -->
    <div class="flex justify-between pt-2">
      <button
        type="button"
        @click="goBackToMonitor"
        class="inline-flex items-center gap-1.5 rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-gray-700 shadow-2xs transition-colors hover:bg-gray-50"
      >
        <ChevronLeftIcon class="h-4 w-4 text-gray-500" /> Kembali ke Monitor
      </button>

      <button
        type="button"
        @click="goToGrades"
        class="inline-flex items-center gap-1.5 rounded-xl bg-green-600 px-5 py-2.5 text-sm font-semibold text-white shadow-2xs transition-colors hover:bg-green-700"
      >
        Rekap Nilai <ChevronRightIcon class="h-4 w-4" />
      </button>
    </div>
  </div>
</template>