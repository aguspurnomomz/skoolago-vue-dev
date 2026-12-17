<script>
import axios from 'axios'
import katex from 'katex'
import 'katex/dist/katex.min.css'
import { getImageUrl } from '../exams/components/imageUploadHelper'
import {
  ClockIcon,
  ExclamationCircleIcon,
  ArrowPathIcon,
  CheckCircleIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  PaperAirplaneIcon,
  WifiIcon,
  SignalSlashIcon,
  BookOpenIcon,
  UserIcon,
  KeyIcon,
  ExclamationTriangleIcon,
  LockClosedIcon,
  ArrowPathRoundedSquareIcon,
  XMarkIcon,
} from '@heroicons/vue/24/outline'
import {
  saveSnapshot,
  loadSnapshot,
  saveAnswers,
  loadAnswers,
  saveTabSwitchCount,
  loadTabSwitchCount,
  clearAllForSchedule,
  queueSubmit,
  loadSubmitQueue,
  removeFromQueue,
} from '../../lib/examOfflineStorage'
import { subscribeExamControl } from '../../lib/examControlChannel'

const API_URL = import.meta.env.VITE_API_URL

export default {
  name: 'TakeSchoolExamPage',

  components: {
    ClockIcon,
    ExclamationCircleIcon,
    ArrowPathIcon,
    CheckCircleIcon,
    ChevronLeftIcon,
    ChevronRightIcon,
    PaperAirplaneIcon,
    WifiIcon,
    SignalSlashIcon,
    BookOpenIcon,
    UserIcon,
    KeyIcon,
    ExclamationTriangleIcon,
    LockClosedIcon,
    ArrowPathRoundedSquareIcon,
    XMarkIcon,
  },

  data() {
    return {
      phase: 'gate', // gate | loading | exam | submitting | result
      error: null,

      // gate form
      nisn: '',
      accessCode: '',
      studentName: '',
      starting: false,

      // exam state
      snapshot: null,
      answers: {},
      currentIndex: 0,
      isOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,
      timeLeft: 0,
      tabSwitchCount: 0,
      isBlocked: false,
      blockReason: '',

      serverBlock: null,
      warningToast: null,
      lastShownWarningAt: null,

      // submit
      submitting: false,
      submitError: null,
      result: null,
    }
  },

  computed: {
    currentQuestion() {
      return this.snapshot?.questions?.[this.currentIndex] || null
    },
    answeredCount() {
      return Object.values(this.answers).filter((v) => v && String(v).trim()).length
    },
    totalQuestions() {
      return this.snapshot?.questions?.length || 0
    },
    progress() {
      if (!this.totalQuestions) return 0
      return Math.round((this.answeredCount / this.totalQuestions) * 100)
    },
    isTimeWarning() {
      return this.timeLeft < 300
    },
    isLastQuestion() {
      return this.currentIndex === this.totalQuestions - 1
    },
  },

  created() {
    // Non-reaktif properties (seperti useRef)
    this.answersRef = {}
    this.tabSwitchCountRef = 0
    this.timeLeftRef = 0
    this.submittingRef = false
    this.autoSubmitTriggeredRef = false
    this._unsubscribeChannel = null
    this._timerInterval = null
    this._onlineInterval = null
    this._warningTimer = null
  },

  mounted() {
    this._initFromUrlAndStorage()
    this._attachOnlineHandlers()
    this._attachExamPhaseHandlers() // visibility, blur, copy, beforeunload, save answers, channel, timer, status polling
    if (this.snapshot) {
      this.phase = 'exam'
    }
  },

  beforeUnmount() {
    this._cleanupAll()
  },

  watch: {
    answers: {
      deep: true,
      handler(val) {
        this.answersRef = val
        if (this.phase === 'exam' && this.snapshot) {
          saveAnswers(this.snapshot.schedule_id, val)
        }
      },
    },
    tabSwitchCount(val) {
      this.tabSwitchCountRef = val
    },
    timeLeft(val) {
      this.timeLeftRef = val
    },
    submitting(val) {
      this.submittingRef = val
    },
    phase(newPhase) {
      // Ketika masuk exam, attach semua handler
      if (newPhase === 'exam') {
        this._attachExamPhaseHandlers()
      } else {
        this._detachExamPhaseHandlers()
      }
    },
    warningToast(val) {
      if (this._warningTimer) clearTimeout(this._warningTimer)
      if (val) {
        this._warningTimer = setTimeout(() => {
          this.warningToast = null
        }, 8000)
      }
    },
  },

  methods: {
    // ================= Helpers =================
    getErrorMessage(e) {
      if (axios.isAxiosError(e)) {
        return e.response?.data?.error || e.message
      }
      if (e instanceof Error) return e.message
      return String(e)
    },

    formatTime(seconds) {
      if (seconds <= 0) return '00:00'
      const h = Math.floor(seconds / 3600)
      const m = Math.floor((seconds % 3600) / 60)
      const s = seconds % 60
      if (h > 0) {
        return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
      }
      return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
    },

    renderMathText(text) {
      if (!text) return ''
      const parts = text.split(/(\$[^$]+\$)/g)
      return parts
        .map((part) => {
          if (part.startsWith('$') && part.endsWith('$') && part.length > 1) {
            try {
              return katex.renderToString(part.slice(1, -1), { throwOnError: false })
            } catch {
              return part
            }
          }
          return part
        })
        .join('')
    },

    renderHtmlWithMath(html) {
      if (!html) return ''
      if (typeof window === 'undefined') return html
      const parser = new DOMParser()
      const doc = parser.parseFromString(html, 'text/html')
      const mathNodes = doc.querySelectorAll('[data-type="inline-math"]')
      mathNodes.forEach((node) => {
        const latex = node.getAttribute('data-latex') || node.textContent || ''
        if (latex) {
          try {
            const rendered = katex.renderToString(latex, { throwOnError: false, output: 'html' })
            node.outerHTML = rendered
          } catch {
            node.outerHTML = `<span class="text-rose-500">[Math Error]</span>`
          }
        }
      })
      return doc.body.innerHTML
    },

    // ================= Init =================
    _initFromUrlAndStorage() {
      // 1. Kode dari URL
      const urlParams = new URLSearchParams(window.location.search)
      const codeFromUrl = urlParams.get('code')
      if (codeFromUrl) this.accessCode = codeFromUrl.toUpperCase()

      // 2. Cek snapshot yang masih berlaku
      try {
        const keys = Object.keys(localStorage).filter((k) =>
          k.startsWith('tp_exam_snapshot_')
        )
        for (const key of keys) {
          const scheduleId = key.replace('tp_exam_snapshot_', '')
          const snap = loadSnapshot(scheduleId)
          if (snap && new Date(snap.expires_at).getTime() > Date.now()) {
            this.snapshot = snap
            this.answers = loadAnswers(scheduleId) || {}
            this.tabSwitchCount = loadTabSwitchCount(scheduleId) || 0
            this.phase = 'exam'
            break
          } else if (snap) {
            clearAllForSchedule(scheduleId)
          }
        }
      } catch {
        // ignore
      }
    },

    _attachOnlineHandlers() {
      this._goOnline = () => {
        this.isOnline = true
        this._checkServerStatus()
        this._retryQueuedSubmit()
      }
      this._goOffline = () => (this.isOnline = false)
      window.addEventListener('online', this._goOnline)
      window.addEventListener('offline', this._goOffline)
    },

    // ================= Exam phase handlers =================
    _attachExamPhaseHandlers() {
      if (this.phase !== 'exam' || !this.snapshot) return

      // Visibility + blur
      this._onVisibility = () => {
        if (document.hidden) {
          this.isBlocked = true
          this.blockReason = 'Anda meninggalkan halaman ujian'
          this.tabSwitchCount += 1
          if (this.snapshot) saveTabSwitchCount(this.snapshot.schedule_id, this.tabSwitchCount)
        }
      }
      this._onBlur = () => {
        this.isBlocked = true
        this.blockReason = 'Anda berpindah aplikasi / window'
      }
      document.addEventListener('visibilitychange', this._onVisibility)
      window.addEventListener('blur', this._onBlur)

      // Prevent copy/cut/context menu
      this._prevent = (e) => e.preventDefault()
      document.addEventListener('copy', this._prevent)
      document.addEventListener('cut', this._prevent)
      document.addEventListener('contextmenu', this._prevent)

      // Before unload
      this._beforeUnload = (e) => {
        e.preventDefault()
        e.returnValue = ''
      }
      window.addEventListener('beforeunload', this._beforeUnload)

      // Timer
      this._startExamTimer()

      // Control channel
      this._subscribeControl()

      // Status poll
      this._checkServerStatus()
      if (this._onlineInterval) clearInterval(this._onlineInterval)
      this._onlineInterval = setInterval(() => {
        if (navigator.onLine) this._checkServerStatus()
      }, 30000)

      // Coba retry submit queue
      this._retryQueuedSubmit()
    },

    _detachExamPhaseHandlers() {
      if (this._onVisibility) {
        document.removeEventListener('visibilitychange', this._onVisibility)
        this._onVisibility = null
      }
      if (this._onBlur) {
        window.removeEventListener('blur', this._onBlur)
        this._onBlur = null
      }
      if (this._prevent) {
        document.removeEventListener('copy', this._prevent)
        document.removeEventListener('cut', this._prevent)
        document.removeEventListener('contextmenu', this._prevent)
        this._prevent = null
      }
      if (this._beforeUnload) {
        window.removeEventListener('beforeunload', this._beforeUnload)
        this._beforeUnload = null
      }
      if (this._timerInterval) {
        clearInterval(this._timerInterval)
        this._timerInterval = null
      }
      if (this._onlineInterval) {
        clearInterval(this._onlineInterval)
        this._onlineInterval = null
      }
      if (this._unsubscribeChannel) {
        this._unsubscribeChannel()
        this._unsubscribeChannel = null
      }
    },

    _cleanupAll() {
      this._detachExamPhaseHandlers()
      window.removeEventListener('online', this._goOnline)
      window.removeEventListener('offline', this._goOffline)
      if (this._warningTimer) clearTimeout(this._warningTimer)
    },

    // ================= Timer =================
    _startExamTimer() {
      if (!this.snapshot) return
      this.autoSubmitTriggeredRef = false
      const clientNow = Date.now()
      const baseRemaining = this.snapshot.remaining_seconds ?? Math.max(
        0,
        Math.floor((new Date(this.snapshot.expires_at).getTime() - clientNow) / 1000)
      )
      const localStartAt = Date.now()

      const tick = () => {
        const elapsed = Math.floor((Date.now() - localStartAt) / 1000)
        const remaining = Math.max(0, baseRemaining - elapsed)
        this.timeLeft = remaining
        this.timeLeftRef = remaining
        if (
          remaining <= 0 &&
          !this.autoSubmitTriggeredRef &&
          !this.submittingRef
        ) {
          this.autoSubmitTriggeredRef = true
          this._handleAutoSubmit()
        }
      }

      tick()
      this._timerInterval = setInterval(tick, 1000)
    },

    // ================= Control channel =================
    _subscribeControl() {
      if (!this.snapshot) return
      this._unsubscribeChannel = subscribeExamControl(
        this.snapshot.schedule_id,
        (event) => {
          const isForMe =
            event.session_token === this.snapshot.session_token ||
            event.student_id === this.snapshot.student_id
          if (!isForMe) return
          if (event.type === 'block') {
            this.serverBlock = {
              reason: event.reason || 'Diblokir oleh pengawas',
              blockedAt: new Date().toISOString(),
            }
            this.isBlocked = false
          } else if (event.type === 'unblock') {
            this.serverBlock = null
            this.warningToast = {
              message: 'Blokir dicabut. Anda dapat melanjutkan ujian.',
              id: Date.now().toString(),
            }
          } else if (event.type === 'warning') {
            this.warningToast = {
              message: event.message || 'Peringatan dari pengawas',
              id: Date.now().toString(),
            }
          }
        }
      )
    },

    // ================= Server status =================
    async _checkServerStatus() {
      if (!this.snapshot) return
      try {
        const res = await axios.get(
          `${API_URL}/api/exam/${this.snapshot.session_token}/status`,
          { timeout: 5000 }
        )
        const data = res.data

        // Resync timer bila drift > 60s
        if (typeof data.remaining_seconds === 'number') {
          const drift = Math.abs(this.timeLeftRef - data.remaining_seconds)
          if (drift > 60) {
            this.timeLeft = data.remaining_seconds
            this.timeLeftRef = data.remaining_seconds
            const updatedSnap = {
              ...this.snapshot,
              expires_at: data.expires_at,
              server_time: data.server_time,
              remaining_seconds: data.remaining_seconds,
            }
            this.snapshot = updatedSnap
            saveSnapshot(updatedSnap)
          }
        }

        // Block / unblock
        if (data.is_blocked) {
          if (!this.serverBlock) {
            this.serverBlock = {
              reason: data.blocked_reason || 'Diblokir oleh pengawas',
              blockedAt: data.blocked_at || new Date().toISOString(),
            }
          }
          this.isBlocked = false
        } else if (this.serverBlock) {
          this.serverBlock = null
          this.warningToast = {
            message: 'Blokir dicabut. Anda dapat melanjutkan ujian.',
            id: Date.now().toString(),
          }
        }

        // Peringatan baru
        if (data.last_warning_at && data.last_warning_at !== this.lastShownWarningAt) {
          this.warningToast = {
            message: data.last_warning_message || 'Peringatan dari pengawas',
            id: Date.now().toString(),
          }
          this.lastShownWarningAt = data.last_warning_at
        }
      } catch (e) {
        console.warn('[TakeExam] status check failed:', e)
      }
    },

    // ================= Offline queue retry =================
    async _retryQueuedSubmit() {
      if (!this.isOnline || !this.snapshot) return
      const queue = loadSubmitQueue()
      const item = queue.find((q) => q.session_token === this.snapshot.session_token)
      if (!item) return
      try {
        const res = await axios.post(
          `${API_URL}/api/exam/${item.session_token}/submit`,
          {
            answers: item.answers,
            tab_switch_count: item.tab_switch_count,
            time_spent_seconds: item.time_spent_seconds,
          }
        )
        removeFromQueue(item.session_token)
        this.result = res.data
        clearAllForSchedule(this.snapshot.schedule_id)
        this.phase = 'result'
      } catch (e) {
        console.warn('[TakeExam] retry queued submit failed:', e)
      }
    },

    // ================= Start =================
    async handleStart(e) {
      if (e) e.preventDefault()
      this.error = null
      if (!this.nisn.trim() || !this.accessCode.trim() || !this.studentName.trim()) {
        this.error = 'Semua field wajib diisi'
        return
      }
      this.starting = true
      this.phase = 'loading'

      try {
        const res = await axios.post(`${API_URL}/api/exam/start`, {
          nisn: this.nisn.trim(),
          access_code: this.accessCode.trim().toUpperCase(),
          student_name: this.studentName.trim(),
        })
        const snap = { ...res.data, saved_at: new Date().toISOString() }
        saveSnapshot(snap)
        this.snapshot = snap
        this.answers = {}
        this.currentIndex = 0
        this.tabSwitchCount = 0
        this.serverBlock = null
        this.warningToast = null
        this.autoSubmitTriggeredRef = false
        this.submittingRef = false
        this.phase = 'exam'
      } catch (e) {
        this.error = this.getErrorMessage(e)
        this.phase = 'gate'
      } finally {
        this.starting = false
      }
    },

    // ================= Answers =================
    handleAnswerChange(questionId, value) {
      this.answers = { ...this.answers, [questionId]: value }
    },

    // ================= Submit =================
    async handleSubmit(auto = false) {
      if (!this.snapshot) return
      if (this.submittingRef) return
      if (this.serverBlock) {
        if (!auto) alert('Anda tidak bisa submit saat diblokir. Hubungi pengawas.')
        return
      }
      if (!auto && !confirm('Yakin kirim jawaban? Anda tidak bisa mengubah setelah ini.')) {
        return
      }

      const currentAnswers = this.answersRef
      const currentTabSwitch = this.tabSwitchCountRef
      const currentTimeLeft = this.timeLeftRef

      if (!this.isOnline) {
        this.submitError =
          'Tidak ada koneksi internet. Jawaban tersimpan di perangkat, akan dikirim otomatis saat online.'
        queueSubmit({
          session_token: this.snapshot.session_token,
          answers: currentAnswers,
          tab_switch_count: currentTabSwitch,
          time_spent_seconds: this.snapshot.duration_minutes * 60 - currentTimeLeft,
          queued_at: new Date().toISOString(),
        })
        return
      }

      this.submitting = true
      this.submittingRef = true
      this.submitError = null
      this.phase = 'submitting'

      try {
        const res = await axios.post(
          `${API_URL}/api/exam/${this.snapshot.session_token}/submit`,
          {
            answers: currentAnswers,
            tab_switch_count: currentTabSwitch,
            time_spent_seconds: Math.max(
              0,
              this.snapshot.duration_minutes * 60 - currentTimeLeft
            ),
          }
        )
        this.result = res.data
        clearAllForSchedule(this.snapshot.schedule_id)
        this.phase = 'result'
      } catch (e) {
        this.submitError = this.getErrorMessage(e)
        this.phase = 'exam'
        this.submitting = false
        this.submittingRef = false
      }
    },

    _handleAutoSubmit() {
      if (!this.snapshot) return
      if (this.submittingRef) return
      this.handleSubmit(true)
    },
  },
}
</script>

<template>
  <!-- Gate / Loading -->
  <div v-if="phase === 'gate' || phase === 'loading'" class="min-h-screen bg-slate-50 px-4 py-5">
    <div class="mx-auto max-w-md">
      <div class="mb-4 text-center">
        <div class="mx-auto mb-2.5 grid h-12 w-12 place-items-center rounded-2xl bg-green-600 text-white shadow-sm">
          <BookOpenIcon class="h-6 w-6" />
        </div>
        <h1 class="text-xl font-bold text-gray-800">Masuk Ujian</h1>
        <p class="mt-0.5 text-xs text-gray-500">Masukkan data Anda untuk memulai ujian</p>
      </div>

      <form @submit="handleStart" class="space-y-3.5 rounded-2xl bg-white p-5 shadow-2xs">
        <div>
          <label class="mb-1 block text-xs font-semibold text-gray-800">
            NISN <span class="text-rose-500">*</span>
          </label>
          <div class="relative">
            <UserIcon class="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
            <input
              v-model="nisn"
              type="text"
              inputmode="numeric"
              placeholder="Nomor Induk Siswa Nasional"
              :disabled="phase === 'loading'"
              class="w-full rounded-xl bg-slate-50/90 py-2.5 pl-10 pr-3.5 text-xs text-gray-800 outline-none transition-colors focus:bg-white focus:ring-2 focus:ring-green-500/30 disabled:opacity-50"
            />
          </div>
        </div>

        <div>
          <label class="mb-1 block text-xs font-semibold text-gray-800">
            Nama Siswa <span class="text-rose-500">*</span>
          </label>
          <input
            v-model="studentName"
            type="text"
            placeholder="Nama lengkap sesuai absen"
            :disabled="phase === 'loading'"
            class="w-full rounded-xl bg-slate-50/90 px-3.5 py-2.5 text-xs text-gray-800 outline-none transition-colors focus:bg-white focus:ring-2 focus:ring-green-500/30 disabled:opacity-50"
          />
        </div>

        <div>
          <label class="mb-1 block text-xs font-semibold text-gray-800">
            Kode Ujian <span class="text-rose-500">*</span>
          </label>
          <div class="relative">
            <KeyIcon class="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
            <input
              :value="accessCode"
              @input="accessCode = $event.target.value.toUpperCase()"
              type="text"
              placeholder="Contoh: MTK8A01"
              maxlength="10"
              :disabled="phase === 'loading'"
              class="w-full rounded-xl bg-slate-50/90 py-2.5 pl-10 pr-3.5 font-mono text-xs font-bold tracking-wider text-gray-800 outline-none transition-colors focus:bg-white focus:ring-2 focus:ring-green-500/30 disabled:opacity-50"
            />
          </div>
          <p class="mt-1 text-[10px] text-gray-400">Kode dari guru / pengawas ujian</p>
        </div>

        <div v-if="error" class="flex items-start gap-2 rounded-xl bg-rose-50 p-3 text-xs text-rose-700">
          <ExclamationCircleIcon class="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{{ error }}</span>
        </div>

        <div v-if="!isOnline" class="flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-xs text-amber-700">
          <SignalSlashIcon class="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>Tidak ada koneksi internet. Anda perlu online untuk memulai ujian.</span>
        </div>

        <button
          type="submit"
          :disabled="starting || !isOnline"
          class="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-green-600 px-5 py-2.5 text-xs font-semibold text-white shadow-2xs transition-colors hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <template v-if="starting || phase === 'loading'">
            <ArrowPathIcon class="h-4 w-4 animate-spin" />
            <span>Memuat soal...</span>
          </template>
          <template v-else>
            <BookOpenIcon class="h-4 w-4" />
            <span>Mulai Kerjakan</span>
          </template>
        </button>

        <div class="rounded-xl bg-slate-50/90 p-3 text-[10px] text-gray-500">
          <p class="mb-1 font-semibold text-gray-800">💡 Perhatian:</p>
          <ul class="space-y-0.5">
            <li>• Soal di-download sekali, siap dikerjakan walau jaringan lemah</li>
            <li>• Jangan tutup atau refresh halaman saat mengerjakan</li>
            <li>• Berpindah tab akan tercatat sebagai aktivitas mencurigakan</li>
            <li>• Pengawas dapat mengirim peringatan atau memblokir secara realtime</li>
          </ul>
        </div>
      </form>
    </div>
  </div>

  <!-- Submitting -->
  <div v-else-if="phase === 'submitting'" class="grid min-h-screen place-items-center bg-slate-50 px-4">
    <div class="rounded-2xl bg-white px-8 py-7 text-center shadow-2xs">
      <ArrowPathIcon class="mx-auto mb-3 h-9 w-9 animate-spin text-green-600" />
      <p class="text-base font-bold text-gray-800">Mengirim jawaban...</p>
      <p class="mt-1 text-xs text-gray-500">Jangan tutup halaman ini</p>
    </div>
  </div>

  <!-- Result -->
  <div v-else-if="phase === 'result' && result" class="min-h-screen bg-slate-50 px-4 py-12">
    <div class="mx-auto max-w-md">
      <div class="rounded-2xl bg-white p-6 text-center shadow-2xs">
        <div
          class="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-2xl"
          :class="result.is_passed ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'"
        >
          <CheckCircleIcon class="h-8 w-8" />
        </div>

        <h1 class="mb-1 text-xl font-bold text-gray-800">Ujian Selesai</h1>
        <p class="mb-6 text-xs text-gray-500">Jawaban Anda sudah tersimpan</p>

        <div class="mb-4 rounded-xl bg-slate-50/90 p-4">
          <p class="text-[10px] font-semibold uppercase tracking-wider text-gray-500">Skor Sementara (PG)</p>
          <p class="mt-1 text-4xl font-bold text-gray-800">
            {{ result.total_score }}<span class="text-lg font-semibold text-gray-400">/{{ result.max_score }}</span>
          </p>
          <p class="text-xs font-semibold text-gray-500">{{ result.percentage.toFixed(1) }}%</p>
        </div>

        <div
          class="mb-6 rounded-xl p-3 text-xs font-semibold"
          :class="result.is_passed ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'"
        >
          {{ result.is_passed ? 'Anda LULUS (di atas KKM)' : 'Belum mencapai KKM' }}
        </div>

        <p v-if="result.message" class="mb-6 text-xs text-gray-500">{{ result.message }}</p>

        <button
          type="button"
          @click="window.close()"
          class="w-full rounded-xl bg-gray-100 px-4 py-2.5 text-xs font-semibold text-gray-700 transition-colors hover:bg-gray-200/80"
        >
          Tutup Halaman
        </button>
      </div>
    </div>
  </div>

  <!-- Exam main -->
  <div v-else-if="snapshot && currentQuestion" class="min-h-screen bg-slate-50">
    <!-- Server block overlay -->
    <div v-if="serverBlock" class="fixed inset-0 z-[200] grid place-items-center bg-black/95 p-4 backdrop-blur-sm">
      <div class="max-w-md rounded-2xl bg-white p-8 text-center shadow-2xl">
        <div class="mx-auto mb-4 grid h-20 w-20 place-items-center rounded-full bg-rose-100">
          <LockClosedIcon class="h-9 w-9 text-rose-600" />
        </div>
        <h2 class="mb-2 text-2xl font-bold text-rose-700">UJIAN DIBLOKIR</h2>
        <p class="mb-1 text-sm text-gray-800">Pengawas memblokir ujian Anda.</p>
        <p class="mb-5 text-xs text-gray-500">
          Segera hubungi pengawas untuk informasi lebih lanjut. Halaman ini tidak bisa digunakan sampai blokir dinonaktifkan.
        </p>
        <div v-if="serverBlock.reason" class="mb-4 rounded-xl bg-rose-50 p-3 text-left">
          <p class="text-[10px] font-bold uppercase tracking-wider text-rose-700">Alasan:</p>
          <p class="mt-0.5 text-sm text-rose-900">{{ serverBlock.reason }}</p>
        </div>
        <div class="rounded-xl bg-slate-50 p-3 text-[11px] text-gray-500">
          <p class="mb-1">Sesi:</p>
          <code class="break-all font-mono text-[10px] text-gray-800">{{ snapshot.session_token }}</code>
        </div>
        <div class="mt-5 flex items-center justify-center gap-2 text-[10px] text-gray-400">
          <span class="h-2 w-2 animate-pulse rounded-full bg-rose-500" />
          Menunggu pengawas mencabut blokir...
        </div>
      </div>
    </div>

    <!-- Warning toast -->
    <div v-if="warningToast" class="fixed left-1/2 top-4 z-[150] w-[calc(100%-2rem)] max-w-md -translate-x-1/2">
      <div class="flex items-start gap-3 rounded-2xl bg-amber-50 p-4 shadow-xl ring-2 ring-amber-200/80">
        <div class="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-amber-200">
          <ExclamationTriangleIcon class="h-5 w-5 text-amber-700" />
        </div>
        <div class="min-w-0 flex-1">
          <p class="mb-0.5 text-xs font-bold uppercase tracking-wider text-amber-800">Peringatan Pengawas</p>
          <p class="text-sm text-amber-900">{{ warningToast.message }}</p>
        </div>
        <button
          type="button"
          @click="warningToast = null"
          class="grid h-6 w-6 shrink-0 place-items-center rounded-lg text-amber-700 hover:bg-amber-200"
          aria-label="Tutup"
        >
          <XMarkIcon class="h-3.5 w-3.5" />
        </button>
      </div>
    </div>

    <!-- Local block overlay -->
    <div v-if="isBlocked && !serverBlock" class="fixed inset-0 z-[100] grid place-items-center bg-black/90 p-4 backdrop-blur-sm">
      <div class="max-w-md rounded-2xl bg-white p-6 text-center shadow-2xl">
        <div class="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-full bg-rose-100">
          <LockClosedIcon class="h-7 w-7 text-rose-600" />
        </div>
        <h2 class="mb-2 text-xl font-bold text-rose-700">Ujian Diblokir</h2>
        <p class="mb-1 text-sm text-gray-800">{{ blockReason }}</p>
        <p class="mb-5 text-xs text-gray-500">
          Aktivitas ini tercatat. Jangan tinggalkan halaman ujian lagi.
        </p>
        <div class="mb-4 rounded-xl bg-rose-50 p-3 text-xs text-rose-700">
          Pelanggaran tercatat: <b>{{ tabSwitchCount }}×</b>
        </div>
        <button
          type="button"
          @click="isBlocked = false"
          class="w-full rounded-xl bg-green-600 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-green-700"
        >
          Kembali ke Ujian
        </button>
      </div>
    </div>

    <!-- Header sticky (Tanpa Border) -->
    <header class="sticky top-0 z-40 bg-white shadow-2xs">
      <div class="mx-auto flex max-w-4xl items-center gap-3 px-4 py-3">
        <div class="min-w-0 flex-1">
          <h1 class="truncate text-sm font-bold text-gray-800">{{ snapshot.exam_title }}</h1>
          <p class="truncate text-[11px] text-gray-500">{{ snapshot.student_name }} • {{ snapshot.exam_subject }}</p>
        </div>

        <div
          class="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[10px] font-semibold"
          :class="isOnline ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'"
        >
          <WifiIcon v-if="isOnline" class="h-3 w-3" />
          <SignalSlashIcon v-else class="h-3 w-3" />
          {{ isOnline ? 'Online' : 'Offline' }}
        </div>

        <div
          class="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-bold tabular-nums"
          :class="isTimeWarning ? 'animate-pulse bg-rose-50 text-rose-700' : 'bg-slate-100 text-gray-800'"
        >
          <ClockIcon class="h-3.5 w-3.5" />
          {{ formatTime(timeLeft) }}
        </div>
      </div>

      <div class="h-1 bg-slate-100">
        <div class="h-full bg-green-600 transition-all" :style="{ width: progress + '%' }"></div>
      </div>
    </header>

    <main class="mx-auto max-w-4xl px-4 py-6">
      <div class="mb-5 flex flex-wrap gap-1.5">
        <button
          v-for="(q, i) in snapshot.questions"
          :key="q.id"
          type="button"
          @click="currentIndex = i"
          class="grid h-8 w-8 place-items-center rounded-lg text-xs font-bold transition"
          :class="
            i === currentIndex
              ? 'bg-green-600 text-white shadow-2xs'
              : answers[q.id]?.trim()
              ? 'bg-emerald-50 text-green-700'
              : 'bg-white text-gray-600 shadow-2xs hover:bg-gray-50'
          "
        >
          {{ i + 1 }}
        </button>
      </div>

      <div class="rounded-2xl bg-white p-6 shadow-2xs">
        <div class="mb-4 flex flex-wrap items-center gap-2">
          <span class="text-sm font-bold text-gray-800">Soal #{{ currentIndex + 1 }}</span>
          <span
            class="rounded-md px-2 py-0.5 text-[10px] font-bold"
            :class="currentQuestion.type === 'multiple_choice' ? 'bg-blue-50 text-blue-700' : 'bg-amber-50 text-amber-700'"
          >
            {{ currentQuestion.type === 'multiple_choice' ? 'PG' : 'Essay' }}
          </span>
          <span class="text-[11px] text-gray-500">{{ currentQuestion.score }} poin</span>
        </div>

        <div class="prose prose-sm mb-5 max-w-none text-sm" v-html="renderHtmlWithMath(currentQuestion.question_text)"></div>

        <div v-if="currentQuestion.image_url" class="mb-5">
          <img
            :src="getImageUrl(currentQuestion.image_url)"
            alt="Gambar soal"
            class="max-h-96 w-full rounded-xl bg-slate-50 object-contain"
            loading="eager"
            @error="(e) => (e.target.style.display = 'none')"
          />
        </div>

        <!-- MCQ -->
        <div v-if="currentQuestion.type === 'multiple_choice' && currentQuestion.options" class="space-y-2">
          <button
            v-for="(val, key) in currentQuestion.options"
            :key="key"
            type="button"
            @click="handleAnswerChange(currentQuestion.id, key)"
            class="flex w-full items-start gap-3 rounded-xl p-3.5 text-left transition"
            :class="
              answers[currentQuestion.id] === key
                ? 'bg-emerald-50 ring-2 ring-green-500/30'
                : 'bg-slate-50/80 hover:bg-slate-100/80'
            "
          >
            <span
              class="grid h-6 w-6 shrink-0 place-items-center rounded-md text-xs font-bold"
              :class="answers[currentQuestion.id] === key ? 'bg-green-600 text-white' : 'bg-white text-gray-600 shadow-2xs'"
            >
              {{ key }}
            </span>
            <span class="mt-0.5 flex-1 text-sm text-gray-800" v-html="renderMathText(val)"></span>
          </button>
        </div>

        <!-- Essay -->
        <div v-else-if="currentQuestion.type === 'essay'">
          <textarea
            :value="answers[currentQuestion.id] || ''"
            @input="handleAnswerChange(currentQuestion.id, $event.target.value)"
            placeholder="Tulis jawaban Anda di sini..."
            rows="8"
            class="w-full resize-none rounded-xl bg-slate-50/90 p-3.5 text-sm text-gray-800 outline-none transition-colors focus:bg-white focus:ring-2 focus:ring-green-500/30"
          ></textarea>
          <div class="mt-2 flex items-center justify-between text-[11px] text-gray-500">
            <span>
              {{ (answers[currentQuestion.id] || '').trim().split(/\s+/).filter(Boolean).length }} kata
              <template v-if="currentQuestion.min_words > 0">
                • minimal {{ currentQuestion.min_words }} kata
              </template>
            </span>
            <span
              v-if="currentQuestion.min_words > 0 && (answers[currentQuestion.id] || '').trim().split(/\s+/).filter(Boolean).length < currentQuestion.min_words"
              class="text-amber-600"
            >
              <ExclamationCircleIcon class="mr-1 inline h-3 w-3" />
              Belum cukup kata
            </span>
          </div>
        </div>
      </div>

      <!-- Navigasi -->
      <div class="mt-5 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          :disabled="currentIndex === 0"
          @click="currentIndex = Math.max(0, currentIndex - 1)"
          class="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-xs font-semibold text-gray-700 shadow-2xs transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronLeftIcon class="h-3.5 w-3.5 text-gray-500" />
          <span>Sebelumnya</span>
        </button>

        <span class="text-xs text-gray-500">{{ answeredCount }}/{{ totalQuestions }} dijawab</span>

        <button
          v-if="!isLastQuestion"
          type="button"
          @click="currentIndex = Math.min(totalQuestions - 1, currentIndex + 1)"
          class="inline-flex items-center gap-1.5 rounded-xl bg-green-600 px-4 py-2.5 text-xs font-semibold text-white shadow-2xs transition-colors hover:bg-green-700"
        >
          <span>Selanjutnya</span>
          <ChevronRightIcon class="h-3.5 w-3.5" />
        </button>
        <button
          v-else
          type="button"
          :disabled="!!serverBlock"
          @click="handleSubmit(false)"
          class="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white shadow-2xs transition-colors hover:bg-emerald-700 disabled:opacity-50"
        >
          <PaperAirplaneIcon class="h-3.5 w-3.5" />
          <span>Selesai & Kirim</span>
        </button>
      </div>

      <div v-if="submitError" class="mt-4 flex items-start gap-2 rounded-xl bg-rose-50 p-3 text-xs text-rose-700">
        <ExclamationCircleIcon class="mt-0.5 h-3.5 w-3.5 shrink-0" />
        <div class="flex-1">
          <p class="font-semibold">{{ submitError }}</p>
          <button
            type="button"
            @click="handleSubmit(false)"
            class="mt-2 inline-flex items-center gap-1 rounded-md bg-rose-600 px-2.5 py-1 text-[11px] font-semibold text-white"
          >
            <ArrowPathRoundedSquareIcon class="h-3 w-3" />
            <span>Coba Lagi</span>
          </button>
        </div>
      </div>

      <div v-if="tabSwitchCount > 0" class="mt-4 flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-xs text-amber-700">
        <ExclamationTriangleIcon class="mt-0.5 h-3.5 w-3.5 shrink-0" />
        <span>Anda sudah meninggalkan halaman ujian <b>{{ tabSwitchCount }}×</b>. Aktivitas ini akan dilaporkan ke pengawas.</span>
      </div>

      <div v-if="!isOnline" class="mt-4 flex items-start gap-2 rounded-xl bg-blue-50 p-3 text-xs text-blue-700">
        <SignalSlashIcon class="mt-0.5 h-3.5 w-3.5 shrink-0" />
        <span>Koneksi terputus. Anda tetap bisa mengerjakan. Jawaban tersimpan otomatis di perangkat dan akan dikirim saat online.</span>
      </div>

      <div v-if="!isLastQuestion" class="mt-5 rounded-2xl bg-white p-4 text-center shadow-2xs">
        <p class="mb-2 text-xs text-gray-500">Sudah yakin dengan semua jawaban?</p>
        <button
          type="button"
          :disabled="!!serverBlock"
          @click="handleSubmit(false)"
          class="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-6 py-2.5 text-xs font-semibold text-white shadow-2xs transition-colors hover:bg-emerald-700 disabled:opacity-50"
        >
          <PaperAirplaneIcon class="h-3.5 w-3.5" />
          <span>Selesai & Kirim Sekarang</span>
        </button>
      </div>
    </main>
  </div>

  <!-- Fallback -->
  <div v-else class="grid min-h-screen place-items-center bg-slate-50">
    <p class="text-xs text-gray-500">Memuat...</p>
  </div>
</template>