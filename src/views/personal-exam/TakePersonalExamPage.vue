<script>
import axios from 'axios' // (tidak langsung dipakai, tapi kalau perlu)
import katex from 'katex'
import 'katex/dist/katex.min.css'
import {
  ClockIcon,
  ExclamationCircleIcon,
  BookOpenIcon,
  PaperAirplaneIcon,
  CheckCircleIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ArrowPathIcon,
  ShieldExclamationIcon,
} from '@heroicons/vue/24/outline'
import { publicExamApi } from '@/features/personal-exam/api'

const STEP = {
  LOADING: 'loading',
  INVALID: 'invalid',
  PREVIEW: 'preview',
  EXAM: 'exam',
  SUBMITTED: 'submitted',
}

export default {
  name: 'TakePersonalExamPage',

  components: {
    ClockIcon,
    ExclamationCircleIcon,
    BookOpenIcon,
    PaperAirplaneIcon,
    CheckCircleIcon,
    ChevronLeftIcon,
    ChevronRightIcon,
    ArrowPathIcon,
    ShieldExclamationIcon,
  },

  data() {
    return {
      step: STEP.LOADING,
      errorMsg: '',
      preview: null,
      session: null,
      currentIdx: 0,
      answers: {},
      result: null,
      starting: false,
      submitting: false,
      showConfirm: false,
      timeLeft: 0,
      tabSwitches: 0,
    }
  },

  computed: {
    codeFromUrl() {
      const raw = this.$route?.query?.code || ''
      return String(raw).toUpperCase().trim()
    },
    currentQ() {
      if (!this.session?.questions) return null
      return this.session.questions[this.currentIdx] || null
    },
    answeredCount() {
      return Object.keys(this.answers).length
    },
    totalQuestions() {
      return this.session?.questions?.length || 0
    },
    isLowTime() {
      return this.timeLeft <= 60
    },
    progress() {
      if (!this.totalQuestions) return 0
      return ((this.currentIdx + 1) / this.totalQuestions) * 100
    },
    formattedTime() {
      return this.formatTime(this.timeLeft)
    },
  },

  watch: {
    // Validasi kode saat pertama kali / query berubah
    codeFromUrl: {
      immediate: true,
      handler(code) {
        this.validateCode(code)
      },
    },
    // Setiap answers berubah, tidak perlu auto-save (personal exam tidak punya)
    // Timer countdown
    step(newVal) {
      if (newVal === STEP.EXAM) {
        this._startTimer()
        this._attachVisibilityHandlers()
        this._attachBeforeUnload()
      } else {
        this._stopTimer()
        this._detachVisibilityHandlers()
        this._detachBeforeUnload()
      }
    },
  },

  beforeUnmount() {
    this._stopTimer()
    this._detachVisibilityHandlers()
    this._detachBeforeUnload()
  },

  methods: {
    // ========== Helpers ==========
    formatTime(secs) {
      const m = Math.floor(secs / 60)
      const s = secs % 60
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

    // ========== Validasi kode ==========
    async validateCode(code) {
      if (!code) {
        this.errorMsg = 'Kode akses tidak ditemukan di URL'
        this.step = STEP.INVALID
        return
      }
      this.step = STEP.LOADING
      try {
        const data = await publicExamApi.getByCode(code)
        this.preview = data
        this.step = STEP.PREVIEW
      } catch (e) {
        this.errorMsg = e.response?.data?.error || e.message || 'Kode akses tidak valid'
        this.step = STEP.INVALID
      }
    },

    // ========== Mulai ujian ==========
    async handleStart() {
      if (!this.preview) return
      this.starting = true
      try {
        const data = await publicExamApi.start(this.codeFromUrl)
        this.session = data
        this.step = STEP.EXAM
        this.currentIdx = 0
        this.answers = {}
        this.tabSwitches = 0

        const expiresAt = new Date(data.expires_at).getTime()
        const now = Date.now()
        this.timeLeft = Math.max(0, Math.floor((expiresAt - now) / 1000))
      } catch (e) {
        alert(e.response?.data?.error || e.message || 'Gagal memulai ujian')
      } finally {
        this.starting = false
      }
    },

    // ========== Submit ==========
    async handleSubmit() {
      if (!this.session || this.submitting) return
      this.submitting = true
      try {
        const res = await publicExamApi.submit({
          session_token: this.session.session_token,
          answers: this.answers,
          tab_switch_count: this.tabSwitches,
          time_spent_seconds: this.session.duration_minutes * 60 - this.timeLeft,
        })
        this.result = {
          total_score: res.total_score,
          max_score: res.max_score,
          percentage: res.percentage,
          is_passed: res.is_passed,
          has_pending_essay: res.has_pending_essay || false,
        }
        this.step = STEP.SUBMITTED
      } catch (e) {
        alert(e.response?.data?.error || e.message || 'Gagal mengirim jawaban. Coba lagi.')
      } finally {
        this.submitting = false
        this.showConfirm = false
      }
    },

    // ========== Pilihan jawaban ==========
    handleSelectOption(questionId, optKey) {
      this.answers = { ...this.answers, [questionId]: optKey }
    },

    // ========== Navigasi soal ==========
    goPrev() {
      this.currentIdx = Math.max(0, this.currentIdx - 1)
    },
    goNext() {
      this.currentIdx = Math.min(this.totalQuestions - 1, this.currentIdx + 1)
    },
    goTo(idx) {
      this.currentIdx = idx
    },

    // ========== Timer & visibility (internal) ==========
    _startTimer() {
      this._stopTimer()
      if (this.timeLeft <= 0) return
      this._timerId = setInterval(() => {
        if (this.timeLeft <= 1) {
          this.timeLeft = 0
          this._stopTimer()
          this.handleSubmit() // auto-submit saat waktu habis
        } else {
          this.timeLeft -= 1
        }
      }, 1000)
    },
    _stopTimer() {
      if (this._timerId) {
        clearInterval(this._timerId)
        this._timerId = null
      }
    },
    _attachVisibilityHandlers() {
      this._onVisibility = () => {
        if (document.hidden) this.tabSwitches += 1
      }
      this._onBlur = () => this._onVisibility()
      document.addEventListener('visibilitychange', this._onVisibility)
      window.addEventListener('blur', this._onBlur)
    },
    _detachVisibilityHandlers() {
      if (this._onVisibility) {
        document.removeEventListener('visibilitychange', this._onVisibility)
        this._onVisibility = null
      }
      if (this._onBlur) {
        window.removeEventListener('blur', this._onBlur)
        this._onBlur = null
      }
    },
    _attachBeforeUnload() {
      this._beforeUnload = (e) => {
        e.preventDefault()
        e.returnValue = ''
      }
      window.addEventListener('beforeunload', this._beforeUnload)
    },
    _detachBeforeUnload() {
      if (this._beforeUnload) {
        window.removeEventListener('beforeunload', this._beforeUnload)
        this._beforeUnload = null
      }
    },
  },
}
</script>

<template>
  <!-- Loading -->
  <div v-if="step === 'loading'" class="min-h-screen grid place-items-center bg-slate-50">
    <div class="flex flex-col items-center gap-3 text-tp-muted">
      <ArrowPathIcon class="h-6 w-6 animate-spin" />
      <p class="text-sm">Memvalidasi kode akses...</p>
    </div>
  </div>

  <!-- Invalid -->
  <div v-else-if="step === 'invalid'" class="min-h-screen grid place-items-center bg-slate-50 p-4">
    <div class="w-full max-w-md rounded-2xl bg-white p-8 text-center shadow-sm border border-tp-border">
      <div class="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-full bg-rose-50">
        <ShieldExclamationIcon class="h-7 w-7 text-rose-600" />
      </div>
      <h1 class="text-lg font-bold text-tp-text mb-2">Tidak Bisa Membuka Ujian</h1>
      <p class="text-sm text-tp-muted">{{ errorMsg }}</p>
      <p v-if="codeFromUrl" class="mt-4 rounded-lg bg-slate-50 px-3 py-2 text-xs font-mono text-tp-faint">
        Kode: {{ codeFromUrl }}
      </p>
    </div>
  </div>

  <!-- Preview -->
  <div v-else-if="step === 'preview' && preview" class="min-h-screen grid place-items-center bg-slate-50 p-4">
    <div class="w-full max-w-md rounded-2xl bg-white p-6 shadow-sm border border-tp-border">
      <div class="text-center mb-5">
        <div class="mx-auto mb-3 grid h-14 w-14 place-items-center rounded-full bg-emerald-50">
          <BookOpenIcon class="h-7 w-7 text-tp-green" />
        </div>
        <p class="text-xs font-semibold uppercase tracking-wider text-tp-muted">Selamat datang</p>
        <h1 class="text-lg font-bold text-tp-text mt-1">{{ preview.student_name }}</h1>
      </div>

      <div class="rounded-xl bg-slate-50 p-4 mb-5">
        <h2 class="text-sm font-bold text-tp-text mb-3">{{ preview.exam_title }}</h2>
        <div class="grid grid-cols-3 gap-3 text-center">
          <div>
            <p class="text-[10px] uppercase tracking-wider text-tp-muted mb-0.5">Soal</p>
            <p class="text-sm font-bold text-tp-text">{{ preview.total_questions }}</p>
          </div>
          <div>
            <p class="text-[10px] uppercase tracking-wider text-tp-muted mb-0.5">Durasi</p>
            <p class="text-sm font-bold text-tp-text">{{ preview.duration_minutes }}m</p>
          </div>
          <div>
            <p class="text-[10px] uppercase tracking-wider text-tp-muted mb-0.5">KKM</p>
            <p class="text-sm font-bold text-tp-text">{{ preview.passing_score }}</p>
          </div>
        </div>
      </div>

      <div class="rounded-lg bg-amber-50 border border-amber-200 p-3 mb-5 flex items-start gap-2">
        <ExclamationCircleIcon class="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
        <div class="text-[11px] text-amber-800 leading-relaxed">
          <p class="font-semibold mb-1">Perhatian:</p>
          <ul class="space-y-0.5 list-disc list-inside">
            <li>Ujian hanya bisa dikerjakan <b>1 kali</b></li>
            <li>Waktu berjalan otomatis setelah mulai</li>
            <li>Jangan tutup tab saat mengerjakan</li>
          </ul>
        </div>
      </div>

      <button
        type="button"
        :disabled="starting"
        @click="handleStart"
        class="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-tp-green px-4 py-3 text-sm font-semibold text-white hover:bg-tp-green-hover disabled:opacity-50"
      >
        <template v-if="starting">
          <ArrowPathIcon class="h-4 w-4 animate-spin" /> Memulai...
        </template>
        <template v-else>
          <BookOpenIcon class="h-4 w-4" /> Mulai Mengerjakan
        </template>
      </button>
    </div>
  </div>

  <!-- Exam -->
  <div v-else-if="step === 'exam' && session && currentQ" class="min-h-screen bg-slate-50 pb-28">
    <div class="sticky top-0 z-30 bg-white border-b border-tp-border shadow-sm">
      <div class="mx-auto max-w-2xl px-4 py-3 flex items-center justify-between gap-3">
        <div class="min-w-0 flex-1">
          <p class="text-[10px] font-semibold uppercase tracking-wider text-tp-muted">{{ session.student_name }}</p>
          <p class="text-sm font-bold text-tp-text truncate">{{ session.exam_title }}</p>
        </div>

        <div
          class="shrink-0 rounded-lg px-3 py-1.5 text-right"
          :class="isLowTime ? 'bg-rose-50 text-rose-600 animate-pulse' : 'bg-emerald-50 text-tp-green'"
        >
          <div class="flex items-center gap-1.5">
            <ClockIcon class="h-3.5 w-3.5" />
            <span class="text-base font-bold font-mono">{{ formattedTime }}</span>
          </div>
        </div>
      </div>

      <div class="h-1 bg-slate-100">
        <div class="h-full bg-tp-green transition-all" :style="{ width: progress + '%' }"></div>
      </div>
    </div>

    <div class="mx-auto max-w-2xl px-4 py-5 space-y-5">
      <!-- Navigasi soal -->
      <div class="rounded-2xl bg-white border border-tp-border p-3.5 shadow-sm">
        <div class="flex items-center justify-between mb-2.5">
          <span class="text-[11px] font-semibold uppercase tracking-wider text-tp-muted">Nomor Soal</span>
          <span class="text-[11px] text-tp-muted">
            Dijawab: <b class="text-tp-text">{{ answeredCount }}</b> / {{ totalQuestions }}
          </span>
        </div>
        <div class="flex flex-wrap gap-1.5">
          <button
            v-for="(q, idx) in session.questions"
            :key="q.id || idx"
            type="button"
            @click="goTo(idx)"
            class="h-8 w-8 rounded-lg text-xs font-bold transition"
            :class="
              idx === currentIdx
                ? 'bg-tp-green text-white ring-2 ring-tp-green/30'
                : answers[q.id]
                ? 'bg-emerald-50 text-tp-green border border-emerald-200'
                : 'bg-slate-100 text-tp-muted border border-slate-200 hover:bg-slate-200'
            "
          >
            {{ idx + 1 }}
          </button>
        </div>
      </div>

      <!-- Soal -->
      <div class="rounded-2xl bg-white border border-tp-border p-5 shadow-sm">
        <div class="flex items-center justify-between mb-4">
          <span class="rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-tp-green">
            Soal {{ currentIdx + 1 }} dari {{ totalQuestions }}
          </span>
          <span class="text-[10px] font-semibold uppercase tracking-wider text-tp-muted">
            {{ currentQ.type === 'multiple_choice' ? 'Pilihan Ganda' : 'Essay' }}
          </span>
        </div>

        <div
          class="text-base font-semibold text-tp-text leading-relaxed whitespace-pre-wrap mb-5 prose prose-sm max-w-none"
          v-html="renderHtmlWithMath(currentQ.question_text)"
        ></div>

        <!-- MCQ -->
        <div v-if="currentQ.type === 'multiple_choice' && currentQ.options" class="space-y-2.5">
          <button
            v-for="(opt, optIdx) in currentQ.options"
            :key="optIdx"
            type="button"
            @click="handleSelectOption(currentQ.id, String.fromCharCode(65 + optIdx))"
            class="w-full text-left rounded-xl border-2 px-4 py-3 text-sm transition"
            :class="
              answers[currentQ.id] === String.fromCharCode(65 + optIdx)
                ? 'border-tp-green bg-emerald-50 text-tp-green font-semibold'
                : 'border-tp-border bg-white text-tp-text hover:bg-slate-50'
            "
            v-html="renderMathText(opt)"
          ></button>
        </div>

        <!-- Essay -->
        <div v-else>
          <label class="block text-[11px] font-semibold uppercase tracking-wider text-tp-muted mb-1.5">
            Jawaban Anda
          </label>
          <textarea
            :value="answers[currentQ.id] || ''"
            @input="handleSelectOption(currentQ.id, $event.target.value)"
            rows="6"
            placeholder="Tulis jawaban lengkap Anda di sini..."
            class="w-full rounded-xl border border-tp-border bg-white px-3.5 py-2.5 text-sm focus:border-tp-green focus:outline-none"
          ></textarea>
          <p class="mt-1.5 text-[10px] text-tp-faint">Essay akan dinilai manual oleh guru</p>
        </div>
      </div>

      <!-- Navigasi -->
      <div class="flex items-center gap-3">
        <button
          type="button"
          :disabled="currentIdx === 0"
          @click="goPrev"
          class="flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-tp-border bg-white px-4 py-3 text-sm font-semibold text-tp-muted hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <ChevronLeftIcon class="h-4 w-4" /> Sebelumnya
        </button>

        <button
          v-if="currentIdx < totalQuestions - 1"
          type="button"
          @click="goNext"
          class="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-tp-green px-4 py-3 text-sm font-semibold text-white hover:bg-tp-green-hover"
        >
          Selanjutnya <ChevronRightIcon class="h-4 w-4" />
        </button>
        <button
          v-else
          type="button"
          :disabled="submitting"
          @click="showConfirm = true"
          class="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-tp-green px-4 py-3 text-sm font-semibold text-white hover:bg-tp-green-hover disabled:opacity-50"
        >
          <PaperAirplaneIcon class="h-4 w-4" /> Kumpulkan
        </button>
      </div>
    </div>

    <!-- Confirm modal -->
    <div v-if="showConfirm" class="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div class="absolute inset-0 bg-black/50 backdrop-blur-sm" @click="!submitting && (showConfirm = false)"></div>
      <div class="relative w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl">
        <h3 class="text-lg font-bold text-tp-text text-center mb-2">Kumpulkan Jawaban?</h3>
        <p class="text-sm text-tp-muted text-center mb-5">
          Anda sudah menjawab <b>{{ answeredCount }}</b> dari <b>{{ totalQuestions }}</b> soal.
          <span v-if="answeredCount < totalQuestions" class="block mt-1 text-amber-600 font-semibold">
            Masih ada {{ totalQuestions - answeredCount }} soal kosong.
          </span>
        </p>
        <div class="flex gap-3">
          <button
            type="button"
            :disabled="submitting"
            @click="showConfirm = false"
            class="flex-1 rounded-xl border border-tp-border bg-white px-4 py-2.5 text-sm font-semibold text-tp-muted hover:bg-slate-50 disabled:opacity-50"
          >
            Batal
          </button>
          <button
            type="button"
            :disabled="submitting"
            @click="handleSubmit"
            class="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-tp-green px-4 py-2.5 text-sm font-semibold text-white hover:bg-tp-green-hover disabled:opacity-50"
          >
            <template v-if="submitting">
              <ArrowPathIcon class="h-4 w-4 animate-spin" /> Mengirim...
            </template>
            <template v-else>Ya, Kumpulkan</template>
          </button>
        </div>
      </div>
    </div>
  </div>

  <!-- Submitted -->
  <div v-else-if="step === 'submitted' && result" class="min-h-screen grid place-items-center bg-slate-50 p-4">
    <div class="w-full max-w-md rounded-2xl bg-white p-8 text-center shadow-sm border border-tp-border">
      <div
        class="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-full"
        :class="result.is_passed ? 'bg-emerald-50' : 'bg-amber-50'"
      >
        <CheckCircleIcon v-if="result.is_passed" class="h-8 w-8 text-tp-green" />
        <ExclamationCircleIcon v-else class="h-8 w-8 text-amber-600" />
      </div>

      <h1 class="text-xl font-bold text-tp-text mb-2">
        {{ result.is_passed ? 'Selamat, Anda Lulus!' : 'Ujian Selesai' }}
      </h1>
      <p class="text-sm text-tp-muted mb-6">Jawaban Anda sudah tersimpan.</p>

      <div class="rounded-xl bg-slate-50 p-5 mb-5">
        <p class="text-[10px] font-semibold uppercase tracking-wider text-tp-muted mb-1">Nilai Anda</p>
        <p class="text-4xl font-bold mb-1" :class="result.is_passed ? 'text-tp-green' : 'text-amber-600'">
          {{ result.percentage.toFixed(1) }}
        </p>
        <p class="text-xs text-tp-muted">{{ result.total_score }} / {{ result.max_score }} poin</p>
      </div>

      <div v-if="result.has_pending_essay" class="rounded-lg bg-blue-50 p-3 text-xs text-blue-700 mb-5">
        ℹ️ Soal essay akan dinilai manual oleh guru. Nilai akhir akan diupdate setelah koreksi.
      </div>

      <p class="text-xs text-tp-muted">Terima kasih telah mengerjakan. Anda boleh menutup halaman ini.</p>
    </div>
  </div>
</template>