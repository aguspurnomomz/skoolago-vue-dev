<script>
import axios from 'axios'
import { supabase } from '../../lib/supabase'
import katex from 'katex'
import 'katex/dist/katex.min.css'
import CryptoJS from 'crypto-js'

import {
  ArrowLeftIcon,
  PencilSquareIcon,
  RocketLaunchIcon,
  ArchiveBoxIcon,
  TrashIcon,
  DocumentDuplicateIcon,
  PrinterIcon,
  EllipsisVerticalIcon,
  DocumentTextIcon,
  ClockIcon,
  TrophyIcon,
  UsersIcon,
  CalendarIcon,
  CheckCircleIcon,
  MinusCircleIcon,
  ExclamationCircleIcon,
  ArrowPathIcon,
  BookOpenIcon,
  ArrowTrendingUpIcon,
  FlagIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  ArrowDownTrayIcon,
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
    text: 'text-slate-700',
    icon: MinusCircleIcon,
    desc: 'Belum dipublikasikan. Masih bisa diedit.',
  },
  published: {
    label: 'Published',
    bg: 'bg-emerald-50',
    text: 'text-emerald-700',
    icon: CheckCircleIcon,
    desc: 'Sudah dipublikasikan. Siap dikerjakan siswa.',
  },
  archived: {
    label: 'Archived',
    bg: 'bg-amber-50',
    text: 'text-amber-700',
    icon: ArchiveBoxIcon,
    desc: 'Diarsipkan. Tidak muncul untuk siswa baru.',
  },
}

export default {
  name: 'ExamDetailPage',

  components: {
    ArrowLeftIcon,
    PencilSquareIcon,
    RocketLaunchIcon,
    ArchiveBoxIcon,
    TrashIcon,
    DocumentDuplicateIcon,
    PrinterIcon,
    EllipsisVerticalIcon,
    DocumentTextIcon,
    ClockIcon,
    TrophyIcon,
    UsersIcon,
    CalendarIcon,
    CheckCircleIcon,
    MinusCircleIcon,
    ExclamationCircleIcon,
    ArrowPathIcon,
    BookOpenIcon,
    ArrowTrendingUpIcon,
    FlagIcon,
    ChevronDownIcon,
    ChevronUpIcon,
    ArrowDownTrayIcon,
  },

  data() {
    return {
      exam: null,
      loading: true,
      error: null,

      showQuestions: true,
      showAnswers: false,
      openMenu: false,
      actionLoading: null,

      confirmDelete: false,
      confirmArchive: false,
      confirmPublish: false,

      // State Print & Password
      printMode: null, // 'full' | 'exam-sheet' | null
      printAnswers: false,
      showPrintPasswordModal: false,
      printPasswordInput: '',
      printFileName: '',

      apiUrl: import.meta.env.VITE_API_URL,

      // Konstanta untuk template
      EXAM_TYPE_LABELS,
      STATUS_CONFIG,
    }
  },

  computed: {
    examId() {
      return this.$route.params.examId
    },
    statusCfg() {
      return this.exam ? this.STATUS_CONFIG[this.exam.status] : null
    },
    totalMCQ() {
      return this.exam?.questions.filter((q) => q.type === 'multiple_choice').length || 0
    },
    totalEssay() {
      return this.exam?.questions.filter((q) => q.type === 'essay').length || 0
    },
    groupedTargets() {
      if (!this.exam?.targets) return {}
      return this.exam.targets.reduce((acc, t) => {
        const key = t.class_group_id || 'unknown'
        if (!acc[key]) {
          acc[key] = {
            class_group_id: t.class_group_id,
            class_group_name: t.class_group_name || 'Kelas',
            class_level: t.class_level || '',
            sub_classes: [],
          }
        }
        acc[key].sub_classes.push(t)
        return acc
      }, {})
    },
    sortedQuestions() {
      if (!this.exam?.questions) return []
      return this.exam.questions.slice().sort((a, b) => (a.order || 0) - (b.order || 0))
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
    printMode(newVal) {
      if (newVal) {
        setTimeout(() => {
          window.print()
          this.printMode = null
        }, 300)
      }
    },
  },

  mounted() {
    this.fetchExam()
  },

  beforeUnmount() {
    document.removeEventListener('click', this.closeMenu)
  },

  methods: {
    // --- Helpers ---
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

    formatDate(iso) {
      if (!iso) return '-'
      const d = new Date(iso)
      return d.toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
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
            const renderedMath = katex.renderToString(latex, {
              throwOnError: false,
              output: 'html',
            })
            node.outerHTML = renderedMath
          } catch {
            node.outerHTML = `<span class="text-rose-500">[Math Error]</span>`
          }
        }
      })

      return doc.body.innerHTML
    },

    // --- Fetch & Actions ---
    async fetchExam() {
      if (!this.examId) return
      this.loading = true
      this.error = null
      try {
        const { data: { session } } = await supabase.auth.getSession()
        const res = await axios.get(`${this.apiUrl}/api/school-admin/exams/${this.examId}`, {
          headers: { Authorization: `Bearer ${session?.access_token}` },
        })
        this.exam = res.data.exam
      } catch (e) {
        this.error = this.getErrorMessage(e)
      } finally {
        this.loading = false
      }
    },

    async handlePublish() {
      if (!this.exam) return
      this.actionLoading = 'publish'
      try {
        const { data: { session } } = await supabase.auth.getSession()
        await axios.patch(
          `${this.apiUrl}/api/school-admin/exams/${this.exam.id}/publish`,
          {},
          { headers: { Authorization: `Bearer ${session?.access_token}` } }
        )
        this.confirmPublish = false
        await this.fetchExam()
      } catch (e) {
        alert(this.getErrorMessage(e))
      } finally {
        this.actionLoading = null
      }
    },

    async handleArchive() {
      if (!this.exam) return
      this.actionLoading = 'archive'
      try {
        const { data: { session } } = await supabase.auth.getSession()
        await axios.patch(
          `${this.apiUrl}/api/school-admin/exams/${this.exam.id}/archive`,
          {},
          { headers: { Authorization: `Bearer ${session?.access_token}` } }
        )
        this.confirmArchive = false
        await this.fetchExam()
      } catch (e) {
        alert(this.getErrorMessage(e))
      } finally {
        this.actionLoading = null
      }
    },

    async handleDelete() {
      if (!this.exam) return
      this.actionLoading = 'delete'
      try {
        const { data: { session } } = await supabase.auth.getSession()
        await axios.delete(`${this.apiUrl}/api/school-admin/exams/${this.exam.id}`, {
          headers: { Authorization: `Bearer ${session?.access_token}` },
        })
        this.$router.push('/school-admin/dashboard/exams')
      } catch (e) {
        alert(this.getErrorMessage(e))
      } finally {
        this.actionLoading = null
      }
    },

    handleDuplicate() {
      if (!this.exam) return
      sessionStorage.setItem('exam_duplicate_source', JSON.stringify(this.exam))
      this.$router.push('/school-admin/dashboard/exams/create?duplicate=1')
    },

    // --- Export JSON ---
    exportJSON() {
      const exam = this.exam
      const usePassword = window.confirm(
        'Apakah Anda ingin mengunci file ini dengan kata sandi?\n\n(File yang terkunci hanya bisa di-import oleh orang yang tahu kata sandinya).'
      )

      let password = ''
      if (usePassword) {
        password = window.prompt('Masukkan kata sandi untuk file ini:') || ''
        if (!password) {
          alert('Export dibatalkan. Kata sandi tidak boleh kosong.')
          return
        }
      }

      try {
        const dataStr = JSON.stringify(exam, null, 2)
        let finalPayload = dataStr
        let fileName = `${exam.title.replace(/[^a-z0-9]/gi, '_')}_${exam.id.slice(0, 8)}.json`

        if (password) {
          const encrypted = CryptoJS.AES.encrypt(dataStr, password).toString()
          finalPayload = JSON.stringify({ _encrypted: true, _data: encrypted }, null, 2)
          fileName = `${exam.title.replace(/[^a-z0-9]/gi, '_')}_locked.json`
        }

        const blob = new Blob([finalPayload], { type: 'application/json' })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = fileName
        document.body.appendChild(a)
        a.click()
        document.body.removeChild(a)
        URL.revokeObjectURL(url)
      } catch (err) {
        alert('Gagal mengeksport file: ' + err)
      }
    },

    // --- Print Modes ---
    handlePrintExamSheet() {
      this.printAnswers = false
      this.printMode = 'exam-sheet'
    },

    handlePrintDetail() {
      if (this.showAnswers) {
        this.printPasswordInput = ''
        const safeTitle = this.exam?.title.replace(/[^a-z0-9]/gi, '_') || 'Ujian'
        this.printFileName = `${safeTitle}_Kunci_Jawaban`
        this.showPrintPasswordModal = true
      } else {
        this.printAnswers = false
        this.printMode = 'full'
      }
    },

    executeProtectedPrint() {
      if (!this.printPasswordInput.trim()) {
        alert('Password wajib diisi untuk memproteksi PDF!')
        return
      }
      this.showPrintPasswordModal = false
      this.printAnswers = true
      this.printMode = 'full'
    },

    goBack() {
      this.$router.push('/exam-list')
    },
    goToEdit() {
      this.$router.push(`/school-admin/dashboard/exams/${this.exam.id}/edit`)
    },
  },
}
</script>

<template>
  <!-- Loading State -->
  <div v-if="loading" class="mx-auto max-w-5xl space-y-6">
    <div class="flex items-center gap-3">
      <button
        @click="goBack"
        class="grid h-9 w-9 place-items-center rounded-xl border border-gray-200 bg-white text-gray-500 transition-colors hover:bg-gray-50 hover:text-gray-800"
      >
        <ArrowLeftIcon class="h-4 w-4" />
      </button>
      <h1 class="text-lg font-bold text-gray-800">Memuat ujian...</h1>
    </div>
    <div class="flex h-64 items-center justify-center rounded-2xl border border-gray-200/80 bg-white shadow-2xs">
      <ArrowPathIcon class="h-6 w-6 animate-spin text-green-600" />
    </div>
  </div>

  <!-- Error State -->
  <div v-else-if="error || !exam" class="mx-auto max-w-5xl space-y-6">
    <div class="flex items-center gap-3">
      <button
        @click="goBack"
        class="grid h-9 w-9 place-items-center rounded-xl border border-gray-200 bg-white text-gray-500 transition-colors hover:bg-gray-50 hover:text-gray-800"
      >
        <ArrowLeftIcon class="h-4 w-4" />
      </button>
      <h1 class="text-lg font-bold text-gray-800">Gagal Memuat</h1>
    </div>
    <div class="flex items-start gap-2 rounded-2xl border border-rose-200/80 bg-rose-50 p-4 text-xs text-rose-700">
      <ExclamationCircleIcon class="mt-0.5 h-4 w-4 shrink-0" />
      <span>{{ error || 'Ujian tidak ditemukan' }}</span>
    </div>
  </div>

  <!-- Print Mode: Lembar Ujian Kertas -->
  <div v-else-if="printMode === 'exam-sheet'" class="mx-auto max-w-[210mm] bg-white p-8 print:text-black">
    <div class="mb-5 border-b-2 border-black pb-3 text-center">
      <h1 class="text-base font-bold uppercase tracking-wide sm:text-lg">{{ exam.title }}</h1>
      <p class="mt-1 text-xs sm:text-sm">{{ exam.subject }} • {{ EXAM_TYPE_LABELS[exam.exam_type] || exam.exam_type }} • Kelas {{ exam.grade_level }}</p>
      <p class="text-[11px] sm:text-xs">{{ exam.academic_year_name }} • Semester {{ exam.semester }} • Durasi: {{ exam.duration_minutes }} menit</p>
    </div>

    <div class="mb-5 grid grid-cols-1 gap-3 text-sm sm:grid-cols-3">
      <div class="flex items-end gap-2"><span class="w-12 shrink-0 font-semibold">Nama</span><span class="flex-1 border-b border-black">&nbsp;</span></div>
      <div class="flex items-end gap-2"><span class="w-12 shrink-0 font-semibold">Kelas</span><span class="flex-1 border-b border-black">&nbsp;</span></div>
      <div class="flex items-end gap-2"><span class="w-12 shrink-0 font-semibold">NISN</span><span class="flex-1 border-b border-black">&nbsp;</span></div>
    </div>

    <div class="mb-5 rounded border border-black p-3 text-[11px] leading-relaxed sm:text-xs">
      <p class="mb-1 font-bold">Petunjuk Pengerjaan:</p>
      <ol class="list-decimal space-y-0.5 pl-4">
        <li>Tulis nama, kelas, dan NISN pada tempat yang telah disediakan.</li>
        <li>Baca setiap soal dengan teliti sebelum menjawab.</li>
        <li>Untuk soal pilihan ganda, pilih satu jawaban yang paling benar.</li>
        <li>Untuk soal essay, jawab dengan jelas dan lengkap.</li>
        <li>Periksa kembali jawaban sebelum menyerahkan lembar ujian.</li>
      </ol>
    </div>

    <div class="space-y-4">
      <div v-for="(q, i) in sortedQuestions" :key="q.id || i" class="exam-sheet-question">
        <div class="flex items-start gap-2 text-sm">
          <span class="w-6 shrink-0 font-bold">{{ i + 1 }}.</span>
          <div class="flex-1" v-html="renderHtmlWithMath(q.question_text)"></div>
        </div>

        <div v-if="q.type === 'multiple_choice' && q.options" class="ml-8 mt-1.5 grid grid-cols-1 gap-1 text-sm sm:grid-cols-2">
          <div v-for="(val, key) in q.options" :key="key" class="flex items-start gap-2">
            <span class="w-4 shrink-0 font-semibold">{{ key }}.</span>
            <span class="flex-1" v-html="renderMathText(val)"></span>
          </div>
        </div>

        <div v-if="q.type === 'essay'" class="ml-8 mt-2 space-y-3">
          <div v-for="line in 5" :key="line" class="border-b border-dotted border-gray-400"></div>
          <p v-if="q.min_words > 0" class="text-[10px] italic text-gray-600">(Minimal {{ q.min_words }} kata)</p>
        </div>
      </div>
    </div>

    <div class="mt-8 border-t border-black pt-2 text-center text-[10px] text-gray-700">
      <p>— Selamat Mengerjakan —</p>
    </div>
  </div>

  <!-- Print Mode: Full Detail + Kunci Jawaban -->
  <div v-else-if="printMode === 'full'" class="mx-auto max-w-5xl space-y-5 bg-white p-6">
    <div v-if="printAnswers" class="mb-6 flex items-center justify-between border-b-2 border-dashed border-rose-300 pb-2 print:border-solid print:border-black">
      <div>
        <p class="text-[10px] font-bold uppercase tracking-wider text-rose-600">Kunci Jawaban - Dokumen Rahasia</p>
        <p class="text-xl font-bold text-gray-800">{{ printFileName }}.pdf</p>
      </div>
      <div class="text-right text-[10px] text-gray-500">
        <p>Pilih "Save as PDF" & atur password.</p>
      </div>
    </div>

    <div class="mb-4 border-b border-gray-200 pb-3">
      <h1 class="text-xl font-bold text-gray-800">{{ exam.title }}</h1>
      <p class="text-sm text-gray-500">{{ exam.subject }} • {{ EXAM_TYPE_LABELS[exam.exam_type] || exam.exam_type }} • Kelas {{ exam.grade_level }}</p>
      <p class="text-xs text-gray-500">{{ exam.academic_year_name }} • Semester {{ exam.semester }}</p>
    </div>

    <div>
      <h2 class="mb-2 text-sm font-bold text-gray-800">Daftar Soal ({{ exam.questions.length }})</h2>
      <div class="space-y-3">
        <div
          v-for="(q, i) in sortedQuestions"
          :key="q.id || i"
          class="rounded-xl border border-gray-200/75 bg-gray-50/40 p-4 print:break-inside-avoid"
        >
          <div class="mb-2.5 flex flex-wrap items-center gap-2">
            <span class="text-xs font-bold text-gray-500">#{{ i + 1 }}</span>
            <span
              class="rounded-md px-2 py-0.5 text-[10px] font-bold"
              :class="q.type === 'multiple_choice' ? 'bg-blue-100 text-blue-700' : 'bg-amber-100 text-amber-700'"
            >
              {{ q.type === 'multiple_choice' ? 'PG' : 'Essay' }}
            </span>
            <span class="text-[11px] text-gray-500">{{ q.score }} poin</span>
            <span v-if="q.cognitive_level" class="rounded-md bg-gray-200/80 px-1.5 py-0.5 text-[10px] font-semibold text-gray-600">
              {{ q.cognitive_level }}
            </span>
          </div>

          <div class="mb-3 text-sm text-gray-800" v-html="renderHtmlWithMath(q.question_text)"></div>

          <div v-if="q.type === 'multiple_choice' && q.options" class="grid gap-1.5 sm:grid-cols-2">
            <div
              v-for="(val, key) in q.options"
              :key="key"
              class="flex items-start gap-2 rounded-lg px-2.5 py-1.5 text-xs"
              :class="printAnswers && q.correct_answer === key ? 'bg-emerald-50 font-semibold text-emerald-700 ring-1 ring-emerald-200' : 'bg-white text-gray-600'"
            >
              <span class="shrink-0 font-bold">{{ key }}.</span>
              <span class="flex-1" v-html="renderMathText(val)"></span>
              <CheckCircleIcon v-if="printAnswers && q.correct_answer === key" class="mt-0.5 h-3.5 w-3.5 shrink-0" />
            </div>
          </div>

          <div v-if="q.type === 'essay' && printAnswers && q.answer_key" class="mt-2 rounded-lg border border-emerald-200/80 bg-emerald-50/60 p-3">
            <p class="mb-1 text-[10px] font-bold uppercase text-emerald-700">Kunci Jawaban</p>
            <div class="text-xs text-emerald-900" v-html="renderHtmlWithMath(q.answer_key)"></div>
          </div>

          <div v-if="q.type === 'essay' && printAnswers && q.rubric && q.rubric.length" class="mt-2 rounded-lg border border-gray-200/80 bg-white p-3">
            <p class="mb-1.5 text-[10px] font-bold uppercase text-gray-500">Rubrik Penilaian</p>
            <ul class="space-y-1">
              <li v-for="(r, ri) in q.rubric" :key="ri" class="flex items-center justify-between text-[11px] text-gray-700">
                <span>• {{ r.criteria }}</span>
                <span class="font-bold text-green-600">{{ r.score }} poin</span>
              </li>
            </ul>
          </div>

          <div v-if="printAnswers && q.explanation" class="mt-2 rounded-lg border border-blue-200/80 bg-blue-50/60 p-3">
            <p class="mb-1 text-[10px] font-bold uppercase text-blue-700">Pembahasan</p>
            <div class="text-xs text-blue-900" v-html="renderHtmlWithMath(q.explanation)"></div>
          </div>
        </div>
      </div>
    </div>
  </div>

  <!-- Default Page View -->
  <div v-else class="mx-auto max-w-5xl space-y-6 print:max-w-full">
    <!-- Header Bar -->
    <div class="flex items-center gap-3 print:hidden">
      <button
        @click="goBack"
        class="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-gray-200 bg-white text-gray-500 transition-colors hover:bg-gray-50 hover:text-gray-800"
      >
        <ArrowLeftIcon class="h-4 w-4" />
      </button>
      <div class="min-w-0 flex-1">
        <h1 class="truncate text-sm font-semibold text-gray-700">Detail Ujian</h1>
      </div>

      <div class="flex shrink-0 items-center gap-2">
        <button
          v-if="exam.status === 'draft'"
          @click="goToEdit"
          class="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-xs font-semibold text-gray-700 transition-colors hover:bg-gray-50"
        >
          <PencilSquareIcon class="h-3.5 w-3.5" /> Edit
        </button>

        <button
          v-if="exam.status === 'draft'"
          @click="confirmPublish = true"
          :disabled="actionLoading === 'publish'"
          class="inline-flex items-center gap-1.5 rounded-xl bg-green-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-green-700 disabled:opacity-50"
        >
          <RocketLaunchIcon class="h-3.5 w-3.5" />
          {{ actionLoading === 'publish' ? 'Loading...' : 'Publish' }}
        </button>

        <button
          @click="handlePrintExamSheet"
          class="hidden h-9 items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 text-xs font-semibold text-gray-700 transition-colors hover:bg-gray-50 sm:inline-flex"
          title="Print Lembar Ujian Kertas"
        >
          <PrinterIcon class="h-3.5 w-3.5" /> Lembar Ujian
        </button>

        <button
          @click="handlePrintDetail"
          class="hidden h-9 items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 text-xs font-semibold text-gray-700 transition-colors hover:bg-gray-50 sm:inline-flex"
          title="Export PDF Detail Ujian"
        >
          <ArrowDownTrayIcon class="h-3.5 w-3.5" /> Export PDF
        </button>

        <!-- Dropdown Menu -->
        <div class="relative">
          <button
            @click.stop="openMenu = !openMenu"
            class="grid h-9 w-9 place-items-center rounded-xl border border-gray-200 bg-white text-gray-500 transition-colors hover:bg-gray-50 hover:text-gray-800"
          >
            <EllipsisVerticalIcon class="h-4 w-4" />
          </button>

          <div
            v-if="openMenu"
            class="absolute right-0 top-full z-20 mt-1 w-56 overflow-hidden rounded-xl border border-gray-200/80 bg-white shadow-lg"
            @click.stop
          >
            <button
              @click="openMenu = false; handleDuplicate()"
              class="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left text-xs font-medium text-gray-700 transition-colors hover:bg-gray-50"
            >
              <DocumentDuplicateIcon class="h-3.5 w-3.5 text-gray-400" /> Duplikat Ujian
            </button>
            <button
              @click="openMenu = false; handlePrintExamSheet()"
              class="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left text-xs font-medium text-gray-700 transition-colors hover:bg-gray-50"
            >
              <PrinterIcon class="h-3.5 w-3.5 text-gray-400" /> Print Lembar Ujian (Kertas)
            </button>
            <button
              @click="openMenu = false; handlePrintDetail()"
              class="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left text-xs font-medium text-gray-700 transition-colors hover:bg-gray-50"
            >
              <ArrowDownTrayIcon class="h-3.5 w-3.5 text-gray-400" /> Export PDF Detail
            </button>
            <button
              @click="openMenu = false; exportJSON()"
              class="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left text-xs font-medium text-gray-700 transition-colors hover:bg-gray-50"
            >
              <ArrowDownTrayIcon class="h-3.5 w-3.5 text-gray-400" /> Export JSON
            </button>

            <template v-if="exam.status === 'draft' || exam.status === 'published'">
              <div class="border-t border-gray-100"></div>
              <button
                @click="openMenu = false; confirmArchive = true"
                class="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left text-xs font-medium text-gray-700 transition-colors hover:bg-gray-50"
              >
                <ArchiveBoxIcon class="h-3.5 w-3.5 text-gray-400" /> Arsipkan
              </button>
            </template>

            <div class="border-t border-gray-100"></div>
            <button
              @click="openMenu = false; confirmDelete = true"
              class="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left text-xs font-medium text-rose-600 transition-colors hover:bg-rose-50"
            >
              <TrashIcon class="h-3.5 w-3.5" /> Hapus Permanen
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Hero Card -->
    <div class="overflow-hidden rounded-2xl border border-gray-200/80 bg-white shadow-sm">
      <div class="p-6">
        <div class="mb-3 flex flex-wrap items-center gap-2">
          <span
            class="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[10px] font-bold uppercase"
            :class="[statusCfg.bg, statusCfg.text]"
          >
            <component :is="statusCfg.icon" class="h-3 w-3" />
            {{ statusCfg.label }}
          </span>
          <span class="text-[11px] text-gray-500">{{ statusCfg.desc }}</span>
        </div>

        <h2 class="mb-2 text-xl font-bold text-gray-800 sm:text-2xl">{{ exam.title }}</h2>
        <p v-if="exam.description" class="mb-4 text-xs leading-relaxed text-gray-500 sm:text-sm">{{ exam.description }}</p>

        <div class="flex flex-wrap items-center gap-1.5">
          <span class="inline-flex items-center gap-1 rounded-md bg-green-50 px-2 py-0.5 text-[10px] font-semibold text-green-700">
            <BookOpenIcon class="h-3 w-3" /> {{ exam.subject }}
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
          <span v-if="exam.academic_year_name" class="rounded-md bg-gray-100 px-2 py-0.5 text-[10px] font-semibold text-gray-600">
            {{ exam.academic_year_name }} • {{ exam.semester }}
          </span>
        </div>
      </div>

      <div class="grid grid-cols-2 divide-x divide-gray-100 border-t border-gray-100 sm:grid-cols-4">
        <div class="p-4">
          <div class="mb-1.5 flex items-center gap-2">
            <DocumentTextIcon class="h-4 w-4 text-blue-600" />
            <span class="text-[10px] font-semibold uppercase tracking-wider text-gray-500">Total Soal</span>
          </div>
          <div class="text-lg font-bold text-gray-800">{{ exam.total_questions }}</div>
          <div class="text-[10px] text-gray-400">{{ totalMCQ }} PG • {{ totalEssay }} Essay</div>
        </div>
        <div class="p-4">
          <div class="mb-1.5 flex items-center gap-2">
            <ClockIcon class="h-4 w-4 text-purple-600" />
            <span class="text-[10px] font-semibold uppercase tracking-wider text-gray-500">Durasi</span>
          </div>
          <div class="text-lg font-bold text-gray-800">{{ exam.duration_minutes }}</div>
          <div class="text-[10px] text-gray-400">menit</div>
        </div>
        <div class="p-4">
          <div class="mb-1.5 flex items-center gap-2">
            <TrophyIcon class="h-4 w-4 text-amber-600" />
            <span class="text-[10px] font-semibold uppercase tracking-wider text-gray-500">KKM</span>
          </div>
          <div class="text-lg font-bold text-gray-800">{{ exam.passing_score }}</div>
          <div class="text-[10px] text-gray-400">dari {{ exam.total_score }} poin</div>
        </div>
        <div class="p-4">
          <div class="mb-1.5 flex items-center gap-2">
            <UsersIcon class="h-4 w-4 text-emerald-600" />
            <span class="text-[10px] font-semibold uppercase tracking-wider text-gray-500">Target</span>
          </div>
          <div class="text-lg font-bold text-gray-800">{{ exam.targets.length }}</div>
          <div class="text-[10px] text-gray-400">sub kelas ({{ Object.keys(groupedTargets).length }} kelas)</div>
        </div>
      </div>
    </div>

    <!-- Target Kelas -->
    <div class="rounded-2xl border border-gray-200/80 bg-white shadow-sm">
      <div class="flex items-center gap-2 border-b border-gray-100 px-6 py-4">
        <FlagIcon class="h-4 w-4 text-green-600" />
        <h3 class="text-sm font-bold text-gray-800">Target Kelas</h3>
        <span class="text-[11px] text-gray-500">• {{ exam.targets.length }} sub kelas</span>
      </div>
      <div class="space-y-3 p-6">
        <div
          v-for="group in Object.values(groupedTargets)"
          :key="group.class_group_id ?? 'unknown'"
          class="rounded-xl border border-gray-200/70 bg-gray-50/40 p-4"
        >
          <div class="mb-2.5 flex items-center gap-2">
            <span class="text-sm font-bold text-gray-800">{{ group.class_group_name }}</span>
            <span v-if="group.class_level" class="rounded-md bg-green-50 px-2 py-0.5 text-[10px] font-semibold text-green-700">
              Level {{ group.class_level }}
            </span>
            <span class="ml-auto text-[11px] text-gray-500">{{ group.sub_classes.length }} sub kelas</span>
          </div>
          <div class="flex flex-wrap gap-1.5">
            <span
              v-for="t in group.sub_classes"
              :key="t.id"
              class="rounded-lg border border-gray-200/80 bg-white px-2.5 py-1 text-[11px] font-medium text-gray-700 shadow-2xs"
            >
              {{ t.class_sub_group_name || 'Semua sub kelas' }}
            </span>
          </div>
        </div>
      </div>
    </div>

    <!-- Daftar Soal -->
    <div class="rounded-2xl border border-gray-200/80 bg-white shadow-sm">
      <div class="flex items-center gap-2 border-b border-gray-100 px-6 py-4">
        <DocumentTextIcon class="h-4 w-4 text-green-600" />
        <h3 class="text-sm font-bold text-gray-800">Daftar Soal ({{ exam.questions.length }})</h3>
        <span class="text-[11px] text-gray-500">• {{ exam.total_score }} poin total</span>

        <div class="ml-auto flex items-center gap-2 print:hidden">
          <button
            @click="showAnswers = !showAnswers"
            class="rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors"
            :class="showAnswers ? 'border-green-500/40 bg-green-50 text-green-700' : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50'"
          >
            {{ showAnswers ? '✓ ' : '' }} Kunci Jawaban
          </button>
          <button
            @click="showQuestions = !showQuestions"
            class="grid h-7 w-7 place-items-center rounded-lg border border-gray-200 bg-white text-gray-500 transition-colors hover:bg-gray-50"
          >
            <ChevronUpIcon v-if="showQuestions" class="h-3.5 w-3.5" />
            <ChevronDownIcon v-else class="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div v-if="showQuestions" class="space-y-3 p-6">
        <div
          v-for="(q, i) in sortedQuestions"
          :key="q.id || i"
          class="rounded-xl border border-gray-200/70 bg-gray-50/40 p-4"
        >
          <div class="mb-2.5 flex flex-wrap items-center gap-2">
            <span class="text-xs font-bold text-gray-500">#{{ i + 1 }}</span>
            <span
              class="rounded-md px-2 py-0.5 text-[10px] font-bold"
              :class="q.type === 'multiple_choice' ? 'bg-blue-100 text-blue-700' : 'bg-amber-100 text-amber-700'"
            >
              {{ q.type === 'multiple_choice' ? 'PG' : 'Essay' }}
            </span>
            <span class="text-[11px] text-gray-500">{{ q.score }} poin</span>
            <span v-if="q.cognitive_level" class="rounded-md bg-gray-200/80 px-1.5 py-0.5 text-[10px] font-semibold text-gray-600">
              {{ q.cognitive_level }}
            </span>
            <span v-if="q.min_words > 0" class="text-[10px] text-gray-400">Min. {{ q.min_words }} kata</span>
          </div>

          <div class="mb-3 text-sm text-gray-800" v-html="renderHtmlWithMath(q.question_text)"></div>

          <div v-if="q.type === 'multiple_choice' && q.options" class="grid gap-1.5 sm:grid-cols-2">
            <div
              v-for="(val, key) in q.options"
              :key="key"
              class="flex items-start gap-2 rounded-lg border px-2.5 py-1.5 text-xs"
              :class="showAnswers && q.correct_answer === key ? 'border-emerald-200 bg-emerald-50 font-semibold text-emerald-700' : 'border-gray-200/60 bg-white text-gray-600'"
            >
              <span class="shrink-0 font-bold">{{ key }}.</span>
              <span class="flex-1" v-html="renderMathText(val)"></span>
              <CheckCircleIcon v-if="showAnswers && q.correct_answer === key" class="mt-0.5 h-3.5 w-3.5 shrink-0" />
            </div>
          </div>

          <div v-if="q.type === 'essay' && showAnswers && q.answer_key" class="mt-2 rounded-lg border border-emerald-200/80 bg-emerald-50/60 p-3">
            <p class="mb-1 text-[10px] font-bold uppercase text-emerald-700">Kunci Jawaban</p>
            <div class="text-xs text-emerald-900" v-html="renderHtmlWithMath(q.answer_key)"></div>
          </div>

          <div v-if="q.type === 'essay' && showAnswers && q.rubric && q.rubric.length" class="mt-2 rounded-lg border border-gray-200/80 bg-white p-3">
            <p class="mb-1.5 text-[10px] font-bold uppercase text-gray-500">Rubrik Penilaian</p>
            <ul class="space-y-1">
              <li v-for="(r, ri) in q.rubric" :key="ri" class="flex items-center justify-between text-[11px] text-gray-700">
                <span>• {{ r.criteria }}</span>
                <span class="font-bold text-green-600">{{ r.score }} poin</span>
              </li>
            </ul>
          </div>

          <div v-if="showAnswers && q.explanation" class="mt-2 rounded-lg border border-blue-200/80 bg-blue-50/60 p-3">
            <p class="mb-1 text-[10px] font-bold uppercase text-blue-700">Pembahasan</p>
            <div class="text-xs text-blue-900" v-html="renderHtmlWithMath(q.explanation)"></div>
          </div>
        </div>
      </div>
    </div>

    <!-- Metadata -->
    <div class="rounded-2xl border border-gray-200/80 bg-white shadow-sm">
      <div class="flex items-center gap-2 border-b border-gray-100 px-6 py-4">
        <CalendarIcon class="h-4 w-4 text-green-600" />
        <h3 class="text-sm font-bold text-gray-800">Metadata</h3>
      </div>
      <div class="space-y-2.5 p-6">
        <div class="flex items-start justify-between gap-3 border-b border-gray-100 pb-2.5">
          <span class="text-[11px] font-medium text-gray-500">ID Ujian</span>
          <code class="text-right text-[11px] text-gray-500">{{ exam.id }}</code>
        </div>
        <div class="flex items-start justify-between gap-3 border-b border-gray-100 pb-2.5">
          <span class="text-[11px] font-medium text-gray-500">Dibuat</span>
          <span class="text-right text-[11px] font-semibold text-gray-800">{{ formatDate(exam.created_at) }}</span>
        </div>
        <div class="flex items-start justify-between gap-3 border-b border-gray-100 pb-2.5">
          <span class="text-[11px] font-medium text-gray-500">Terakhir diubah</span>
          <span class="text-right text-[11px] font-semibold text-gray-800">{{ formatDate(exam.updated_at) }}</span>
        </div>
        <div v-if="exam.published_at" class="flex items-start justify-between gap-3 border-b border-gray-100 pb-2.5">
          <span class="text-[11px] font-medium text-gray-500">Dipublikasikan</span>
          <span class="text-right text-[11px] font-semibold text-gray-800">{{ formatDate(exam.published_at) }}</span>
        </div>
        <div class="flex items-start justify-between gap-3 border-b border-gray-100 pb-2.5">
          <span class="text-[11px] font-medium text-gray-500">Auto-grade PG</span>
          <span class="text-right text-[11px] font-semibold text-gray-800">{{ exam.auto_grade_mc ? 'Ya' : 'Tidak' }}</span>
        </div>
        <div class="flex items-start justify-between gap-3">
          <span class="text-[11px] font-medium text-gray-500">Koreksi Essay Manual</span>
          <span class="text-right text-[11px] font-semibold text-gray-800">{{ exam.manual_grade_essay ? 'Ya' : 'Tidak' }}</span>
        </div>
      </div>
    </div>

    <!-- Analytics -->
    <div class="rounded-2xl border border-gray-200/80 bg-white shadow-sm">
      <div class="flex items-center gap-2 border-b border-gray-100 px-6 py-4">
        <ArrowTrendingUpIcon class="h-4 w-4 text-green-600" />
        <h3 class="text-sm font-bold text-gray-800">Analitik Ujian</h3>
        <span class="text-[11px] text-gray-500">• Belum ada data</span>
      </div>
      <div class="p-6">
        <div class="rounded-xl border border-dashed border-gray-200 bg-gray-50/40 p-6 text-center">
          <p class="text-xs leading-relaxed text-gray-500">
            Belum ada siswa yang mengerjakan ujian ini.<br />Analitik akan muncul setelah ada submission.
          </p>
        </div>
      </div>
    </div>

    <!-- Modal: Print Password -->
    <div v-if="showPrintPasswordModal" class="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div class="absolute inset-0 bg-black/40 backdrop-blur-xs" @click="showPrintPasswordModal = false"></div>
      <div class="relative w-full max-w-md rounded-2xl border border-gray-200/80 bg-white p-6 shadow-xl">
        <h3 class="mb-2 text-base font-bold text-gray-800">Export PDF Terproteksi</h3>
        <p class="mb-4 text-xs leading-relaxed text-gray-500">
          Anda akan mencetak dokumen <strong class="text-gray-700">beserta kunci jawaban</strong>. Silakan atur nama file dan password di bawah ini.
        </p>

        <div class="mb-3">
          <label class="mb-1 block text-[11px] font-semibold text-gray-700">Nama File PDF</label>
          <input
            v-model="printFileName"
            type="text"
            class="w-full rounded-xl border border-gray-200 px-3 py-2 text-xs text-gray-700 outline-none focus:border-green-500"
          />
        </div>

        <div class="mb-4">
          <label class="mb-1 block text-[11px] font-semibold text-gray-700">Password PDF</label>
          <input
            v-model="printPasswordInput"
            type="password"
            placeholder="Ketik password..."
            class="w-full rounded-xl border border-gray-200 px-3 py-2 text-xs text-gray-700 outline-none focus:border-green-500"
            autofocus
          />
        </div>

        <div class="mb-6 rounded-xl border border-blue-200/80 bg-blue-50 p-3 text-[11px] leading-relaxed text-blue-800">
          <strong>Langkah Penting Saat Menyimpan:</strong>
          <ol class="mt-1 list-decimal space-y-1 pl-4">
            <li>Nama file yang disarankan: <strong class="select-all">{{ printFileName }}.pdf</strong> (Silakan copy-paste).</li>
            <li>Pada dialog selanjutnya, pastikan Anda memilih <strong>"Save as PDF"</strong>.</li>
            <li>Klik <strong>"See more"</strong> atau <strong>"More settings"</strong>.</li>
            <li>Masukkan password di bagian <strong>"Password"</strong> atau <strong>"Security"</strong>.</li>
          </ol>
        </div>

        <div class="flex gap-3">
          <button
            @click="showPrintPasswordModal = false"
            class="flex-1 rounded-xl border border-gray-200 bg-white px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-50"
          >
            Batal
          </button>
          <button
            @click="executeProtectedPrint"
            :disabled="!printFileName.trim()"
            class="flex-1 rounded-xl bg-green-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-green-700 disabled:opacity-50"
          >
            Lanjut Print
          </button>
        </div>
      </div>
    </div>

    <!-- Confirm Modals -->
    <div v-if="confirmDelete" class="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div class="absolute inset-0 bg-black/40 backdrop-blur-xs" @click="!actionLoading && (confirmDelete = false)"></div>
      <div class="relative w-full max-w-md rounded-2xl border border-gray-200/80 bg-white p-6 shadow-xl">
        <h3 class="mb-2 text-base font-bold text-gray-800">Hapus Ujian Permanen</h3>
        <p class="mb-6 text-xs leading-relaxed text-gray-500">
          Yakin hapus "<strong class="text-gray-700">{{ confirmDelete.title }}</strong>"? Tindakan ini tidak bisa dibatalkan dan semua soal akan hilang.
        </p>
        <div class="flex gap-3">
          <button
            :disabled="actionLoading === 'delete'"
            @click="confirmDelete = false"
            class="flex-1 rounded-xl border border-gray-200 bg-white px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-50 disabled:opacity-50"
          >
            Batal
          </button>
          <button
            :disabled="actionLoading === 'delete'"
            @click="handleDelete"
            class="flex-1 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-rose-700 disabled:opacity-50"
          >
            {{ actionLoading === 'delete' ? 'Menghapus...' : 'Ya, Hapus' }}
          </button>
        </div>
      </div>
    </div>

    <div v-if="confirmArchive" class="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div class="absolute inset-0 bg-black/40 backdrop-blur-xs" @click="!actionLoading && (confirmArchive = false)"></div>
      <div class="relative w-full max-w-md rounded-2xl border border-gray-200/80 bg-white p-6 shadow-xl">
        <h3 class="mb-2 text-base font-bold text-gray-800">Arsipkan Ujian</h3>
        <p class="mb-6 text-xs leading-relaxed text-gray-500">
          Arsipkan "<strong class="text-gray-700">{{ confirmArchive.title }}</strong>"? Ujian tidak akan tampil untuk siswa baru, tapi data tetap tersimpan.
        </p>
        <div class="flex gap-3">
          <button
            :disabled="actionLoading === 'archive'"
            @click="confirmArchive = false"
            class="flex-1 rounded-xl border border-gray-200 bg-white px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-50 disabled:opacity-50"
          >
            Batal
          </button>
          <button
            :disabled="actionLoading === 'archive'"
            @click="handleArchive"
            class="flex-1 rounded-xl bg-amber-500 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-amber-600 disabled:opacity-50"
          >
            {{ actionLoading === 'archive' ? 'Memproses...' : 'Ya, Arsipkan' }}
          </button>
        </div>
      </div>
    </div>

    <div v-if="confirmPublish" class="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div class="absolute inset-0 bg-black/40 backdrop-blur-xs" @click="!actionLoading && (confirmPublish = false)"></div>
      <div class="relative w-full max-w-md rounded-2xl border border-gray-200/80 bg-white p-6 shadow-xl">
        <h3 class="mb-2 text-base font-bold text-gray-800">Publikasikan Ujian</h3>
        <p class="mb-6 text-xs leading-relaxed text-gray-500">
          Publish "<strong class="text-gray-700">{{ confirmPublish.title }}</strong>"? Setelah dipublish, ujian tidak bisa diedit lagi dan siap dikerjakan siswa.
        </p>
        <div class="flex gap-3">
          <button
            :disabled="actionLoading === 'publish'"
            @click="confirmPublish = false"
            class="flex-1 rounded-xl border border-gray-200 bg-white px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-50 disabled:opacity-50"
          >
            Batal
          </button>
          <button
            :disabled="actionLoading === 'publish'"
            @click="handlePublish"
            class="flex-1 rounded-xl bg-green-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-green-700 disabled:opacity-50"
          >
            {{ actionLoading === 'publish' ? 'Memproses...' : 'Ya, Publish' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>