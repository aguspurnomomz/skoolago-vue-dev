<script>
import axios from 'axios'
import {
  BookOpenIcon,
  PaperAirplaneIcon,
  CheckCircleIcon,
  ExclamationCircleIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
} from '@heroicons/vue/24/outline'

export default {
  name: 'TakeExamPage',

  components: {
    BookOpenIcon,
    PaperAirplaneIcon,
    CheckCircleIcon,
    ExclamationCircleIcon,
    ChevronLeftIcon,
    ChevronRightIcon,
  },

  data() {
    return {
      loadingSession: true,
      errorMessage: '',
      sessionID: '',
      examTitle: 'Ujian Instan',
      questions: [],
      step: 'register', // register | exam | finished
      studentName: '',
      studentNumber: '',
      nisn: '',
      answers: {},
      currentIndex: 0,
      submitting: false,
      apiUrl: import.meta.env.VITE_API_URL || 'http://localhost:8080',
    }
  },

  computed: {
    sessionToken() {
      return this.$route?.query?.session || null
    },
    currentQuestion() {
      return this.questions[this.currentIndex] || null
    },
    totalQuestions() {
      return this.questions.length
    },
    isLastQuestion() {
      return this.currentIndex === this.totalQuestions - 1
    },
  },

  watch: {
    sessionToken: {
      immediate: true,
      handler(token) {
        this.fetchExamData(token)
      },
    },
  },

  methods: {
    async fetchExamData(token) {
      this.loadingSession = true
      this.errorMessage = ''
      if (!token) {
        this.errorMessage = 'Token sesi ujian tidak valid atau tidak ditemukan pada URL.'
        this.loadingSession = false
        return
      }
      try {
        const res = await axios.get(
          `${this.apiUrl}/api/exam/session-questions?token=${token}`
        )
        this.sessionID = res.data.session_id
        this.examTitle = res.data.title
        this.questions = res.data.questions || []
      } catch (err) {
        console.error(err)
        this.errorMessage =
          err.response?.data?.error || 'Gagal memuat data ujian dari server.'
      } finally {
        this.loadingSession = false
      }
    },

    async handleStartExam(e) {
      if (e) e.preventDefault()
      if (!this.studentName || !this.studentNumber || !this.nisn) {
        alert('Mohon lengkapi Nama, No Absen, dan NISN terlebih dahulu!')
        return
      }
      try {
        const checkRes = await axios.get(`${this.apiUrl}/api/exam/check-student`, {
          params: { session_id: this.sessionID, nisn: this.nisn },
        })
        if (checkRes.data.has_submitted) {
          alert(`Akses ditolak! Peserta dengan NISN ${this.nisn} sudah pernah menyelesaikan ujian ini.`)
          return
        }
        this.step = 'exam'
      } catch (err) {
        console.error(err)
        alert('Gagal memvalidasi status peserta ke server.')
      }
    },

    handleSelectOption(questionId, optionKey) {
      this.answers = { ...this.answers, [questionId]: optionKey }
    },

    async handleSubmitExam() {
      if (!window.confirm('Apakah Anda yakin ingin mengumpulkan jawaban ujian ini?')) return
      try {
        this.submitting = true
        await axios.post(`${this.apiUrl}/api/exam/submit`, {
          session_id: this.sessionID,
          student_name: this.studentName,
          student_number: this.studentNumber,
          nisn: this.nisn,
          answers: this.answers,
        })
        this.submitting = false
        this.step = 'finished'
      } catch (err) {
        console.error(err)
        alert(err.response?.data?.error || 'Gagal mengirimkan jawaban ujian')
        this.submitting = false
      }
    },

    goPrev() {
      this.currentIndex = Math.max(0, this.currentIndex - 1)
    },
    goNext() {
      this.currentIndex = Math.min(this.totalQuestions - 1, this.currentIndex + 1)
    },
    goTo(idx) {
      this.currentIndex = idx
    },
  },
}
</script>

<template>
  <!-- Loading -->
  <div v-if="loadingSession" class="grid min-h-screen place-items-center bg-slate-50 px-4">
    <div class="rounded-2xl bg-white px-6 py-5 text-sm font-medium text-gray-500 shadow-2xs">
      Memuat lembar ujian dari server...
    </div>
  </div>

  <!-- Error -->
  <div v-else-if="errorMessage" class="grid min-h-screen place-items-center bg-slate-50 p-4">
    <div class="w-full max-w-md space-y-3 rounded-2xl bg-white p-6 text-center shadow-2xs">
      <div class="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-600">
        <ExclamationCircleIcon class="h-6 w-6" />
      </div>
      <h2 class="text-lg font-bold text-gray-800">Gagal Membuka Ujian</h2>
      <p class="text-xs text-gray-500">{{ errorMessage }}</p>
    </div>
  </div>

  <!-- Main -->
  <div v-else class="min-h-screen bg-slate-50 px-4 py-6">
    <div class="mx-auto max-w-xl space-y-5">
      <div class="space-y-1 text-center">
        <span class="inline-block rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-green-700">
          Ujian Siswa
        </span>
        <h1 class="text-xl font-bold text-gray-800">{{ examTitle }}</h1>
      </div>

      <!-- Register -->
      <div v-if="step === 'register'" class="rounded-2xl bg-white p-6 shadow-2xs">
        <form @submit="handleStartExam" class="space-y-4">
          <div>
            <label class="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-gray-500">
              Nama Lengkap Siswa
            </label>
            <input
              v-model="studentName"
              type="text"
              required
              placeholder="Contoh: nama siswa"
              class="w-full rounded-xl bg-slate-50/90 px-3.5 py-2.5 text-sm text-gray-800 outline-none transition-colors focus:bg-white focus:ring-2 focus:ring-green-500/30"
            />
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-gray-500">
                No. Absen
              </label>
              <input
                v-model="studentNumber"
                type="text"
                required
                placeholder="Contoh: 10"
                class="w-full rounded-xl bg-slate-50/90 px-3.5 py-2.5 text-sm text-gray-800 outline-none transition-colors focus:bg-white focus:ring-2 focus:ring-green-500/30"
              />
            </div>
            <div>
              <label class="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-gray-500">
                NISN
              </label>
              <input
                v-model="nisn"
                type="text"
                required
                placeholder="Contoh: 0081234567"
                class="w-full rounded-xl bg-slate-50/90 px-3.5 py-2.5 text-sm text-gray-800 outline-none transition-colors focus:bg-white focus:ring-2 focus:ring-green-500/30"
              />
            </div>
          </div>

          <button
            type="submit"
            class="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-green-600 px-4 py-3 text-xs font-semibold text-white shadow-2xs transition-colors hover:bg-green-700"
          >
            <span>Mulai Mengerjakan Ujian</span>
            <BookOpenIcon class="h-4 w-4" />
          </button>
        </form>
      </div>

      <!-- Exam -->
      <div v-else-if="step === 'exam' && currentQuestion" class="space-y-4">
        <div class="flex items-center justify-between rounded-xl bg-white px-4 py-3 text-xs text-gray-500 shadow-2xs">
          <span>Siswa: <strong class="text-gray-800">{{ studentName }}</strong></span>
          <span>Absen: <strong class="text-gray-800">{{ studentNumber }}</strong></span>
        </div>

        <!-- Navigasi nomor -->
        <div class="rounded-2xl bg-white p-3.5 shadow-2xs">
          <span class="mb-2 block text-[11px] font-semibold uppercase text-gray-400">Nomor Soal:</span>
          <div class="flex flex-wrap gap-2">
            <button
              v-for="(q, idx) in questions"
              :key="q.id"
              type="button"
              @click="goTo(idx)"
              class="flex h-9 w-9 items-center justify-center rounded-xl text-xs font-bold transition"
              :class="
                idx === currentIndex
                  ? 'bg-green-600 text-white shadow-2xs'
                  : answers[q.id]
                  ? 'bg-emerald-50 text-green-700'
                  : 'bg-slate-100 text-gray-600 hover:bg-slate-200/80'
              "
            >
              {{ idx + 1 }}
            </button>
          </div>
        </div>

        <!-- Kartu soal -->
        <div class="space-y-4 rounded-2xl bg-white p-6 shadow-2xs">
          <div class="flex items-center justify-between gap-2">
            <span class="text-xs font-bold uppercase tracking-wide text-green-700">
              Soal Nomor {{ currentIndex + 1 }} dari {{ totalQuestions }}
            </span>
            <span class="rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-gray-600">
              {{ currentQuestion.cognitive_level || 'Pilihan Ganda' }}
            </span>
          </div>

          <p class="text-base font-semibold leading-relaxed text-gray-800">
            {{ currentQuestion.question_text }}
          </p>

          <div class="space-y-2.5 pt-2">
            <button
              v-for="opt in currentQuestion.options || []"
              :key="opt"
              type="button"
              @click="handleSelectOption(currentQuestion.id, opt.charAt(0))"
              class="w-full rounded-xl px-4 py-3 text-left text-xs transition"
              :class="
                answers[currentQuestion.id] === opt.charAt(0)
                  ? 'bg-emerald-50 font-bold text-green-700 shadow-2xs'
                  : 'bg-slate-50/80 font-medium text-gray-800 hover:bg-slate-100/80'
              "
            >
              {{ opt }}
            </button>
          </div>
        </div>

        <!-- Navigasi -->
        <div class="flex items-center justify-between gap-3 pt-2">
          <button
            type="button"
            :disabled="currentIndex === 0"
            @click="goPrev"
            class="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-semibold text-gray-700 shadow-2xs transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronLeftIcon class="h-4 w-4 text-gray-500" />
            <span>Sebelumnya</span>
          </button>

          <button
            v-if="!isLastQuestion"
            type="button"
            @click="goNext"
            class="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-green-600 px-4 py-2.5 text-xs font-semibold text-white shadow-2xs transition-colors hover:bg-green-700"
          >
            <span>Selanjutnya</span>
            <ChevronRightIcon class="h-4 w-4" />
          </button>
          <button
            v-else
            type="button"
            :disabled="submitting"
            @click="handleSubmitExam"
            class="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-green-600 px-4 py-2.5 text-xs font-semibold text-white shadow-2xs transition-colors hover:bg-green-700 disabled:opacity-50"
          >
            <PaperAirplaneIcon class="h-3.5 w-3.5" />
            <span>{{ submitting ? 'Mengirim...' : 'Kumpul Ujian' }}</span>
          </button>
        </div>
      </div>

      <!-- Finished -->
      <div v-else-if="step === 'finished'" class="space-y-4 rounded-2xl bg-white px-6 py-8 text-center shadow-2xs">
        <div class="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-green-600">
          <CheckCircleIcon class="h-9 w-9" />
        </div>
        <h2 class="text-xl font-bold text-gray-800">Jawaban ujian berhasil disimpan!</h2>
        <p class="mx-auto max-w-sm text-xs text-gray-500">
          Terima kasih <strong class="text-gray-800">{{ studentName }}</strong>. Lembar jawaban dan hasil nilai Anda telah terekam di sistem.
        </p>
      </div>
    </div>
  </div>
</template>