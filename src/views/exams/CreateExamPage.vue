<script>
import { useRouter, useRoute } from 'vue-router'
import axios from 'axios'
import {
  ArrowLeftIcon,
  DocumentDuplicateIcon,
  XMarkIcon,
  BookmarkIcon,
  TrashIcon,
  ArrowPathIcon,
} from '@heroicons/vue/24/outline'
import { supabase } from '../../lib/supabase'
import ExamStepper from './components/ExamStepper.vue'
import ExamInfoForm from './components/ExamInfoForm.vue'
import ExamQuestionBuilder from './components/ExamQuestionBuilder.vue'
import ExamPreview from './components/ExamPreview.vue'
import ImportExamJSON from './components/ImportExamJSON.vue'

const DEFAULT_DATA = {
  title: '',
  description: '',
  subject: '',
  exam_type: 'regular',
  grade_level: '',
  phase: '',
  academic_year_id: '',
  duration_minutes: 60,
  passing_score: 0,
  scoring_config: { multiple_choice: 10, essay: 5, essay_rubric: 'manual' },
  questions: [],
  targets: [],
}

const DRAFT_KEY = 'school_admin_exam_draft_v1'
const DRAFT_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000 // 7 hari

function cloneDefaultData() {
  return JSON.parse(JSON.stringify(DEFAULT_DATA))
}

function readDraft() {
  try {
    const raw = localStorage.getItem(DRAFT_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed?.data || !parsed?.savedAt) return null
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

function isDataEmpty(d) {
  if (!d) return true
  return (
    !d.title?.trim() &&
    !d.description?.trim() &&
    !d.subject?.trim() &&
    (d.questions?.length ?? 0) === 0 &&
    (d.targets?.length ?? 0) === 0
  )
}

export default {
  name: 'CreateExamPage',

  components: {
    ArrowLeftIcon,
    DocumentDuplicateIcon,
    XMarkIcon,
    BookmarkIcon,
    TrashIcon,
    ArrowPathIcon,
    ExamStepper,
    ExamInfoForm,
    ExamQuestionBuilder,
    ExamPreview,
    ImportExamJSON,
  },

  setup() {
    const router = useRouter()
    const route = useRoute()
    return { router, route }
  },

  data() {
    return {
      step: 1,
      submitting: false,
      error: null,
      data: cloneDefaultData(),
      duplicateSource: null,
      draftRestored: false,
      lastSavedAt: null,
      showLeaveConfirm: false,
      pendingLeavePath: null,

      apiUrl: import.meta.env.VITE_API_URL,

      // Flag kontrol non-reaktif untuk autosave & beforeunload
      isReadyForAutosave: false,
      skipNextAutosave: false,
      isDirty: false,
      autosaveTimer: null,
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
  },

  watch: {
    data: {
      deep: true,
      handler() {
        if (!this.isReadyForAutosave) return
        if (!isDataEmpty(this.data)) {
          this.isDirty = true
        }
        this.scheduleAutosave()
      },
    },
    step() {
      if (!this.isReadyForAutosave) return
      this.scheduleAutosave()
    },
  },

  mounted() {
    this.initPageState()
    window.addEventListener('beforeunload', this.handleBeforeUnload)
  },

  beforeUnmount() {
    window.removeEventListener('beforeunload', this.handleBeforeUnload)
    clearTimeout(this.autosaveTimer)
  },

  methods: {
    initPageState() {
      const isDuplicate = this.route.query.duplicate === '1'

      if (isDuplicate) {
        const src = sessionStorage.getItem('exam_duplicate_source')
        if (!src) {
          this.cleanupDuplicateQuery()
          this.restoreDraftIfAvailable()
          return
        }

        try {
          const exam = JSON.parse(src)
          const nextData = {
            title: `${exam.title || 'Ujian'} (Copy)`,
            description: exam.description || '',
            subject: exam.subject || '',
            exam_type: exam.exam_type || 'regular',
            grade_level: exam.grade_level || '',
            phase: exam.phase || '',
            academic_year_id: exam.academic_year_id || '',
            duration_minutes: exam.duration_minutes || 60,
            passing_score: exam.passing_score ?? 70,
            scoring_config: exam.scoring_config
              ? JSON.parse(JSON.stringify(exam.scoring_config))
              : { multiple_choice: 10, essay: 5, essay_rubric: 'manual' },
            questions: (exam.questions || []).map((q, i) => ({
              ...JSON.parse(JSON.stringify(q)),
              id: globalThis.crypto?.randomUUID?.() || `q-${Date.now()}-${i}`,
              order: q.order ?? i + 1,
            })),
            targets: (exam.targets || []).map((t) => ({
              class_group_id: t.class_group_id || '',
              class_sub_group_id: t.class_sub_group_id || '',
            })),
          }

          clearDraft()
          this.skipNextAutosave = true
          this.data = nextData
          this.isDirty = true
          this.duplicateSource = exam.title || 'Ujian'
          this.isReadyForAutosave = true
        } catch (e) {
          console.error('Gagal parsing exam_duplicate_source:', e)
          this.error = 'Gagal memuat data duplikat. Silakan buat ujian baru dari awal.'
          this.restoreDraftIfAvailable()
        } finally {
          sessionStorage.removeItem('exam_duplicate_source')
          this.cleanupDuplicateQuery()
        }
        return
      }

      this.restoreDraftIfAvailable()
    },

    cleanupDuplicateQuery() {
      if (this.route.query.duplicate !== undefined) {
        const nextQuery = { ...this.route.query }
        delete nextQuery.duplicate
        this.router.replace({ path: this.route.path, query: nextQuery })
      }
    },

    restoreDraftIfAvailable() {
      const draft = readDraft()
      if (!draft) {
        this.isReadyForAutosave = true
        return
      }

      if (isDataEmpty(draft.data)) {
        clearDraft()
        this.isReadyForAutosave = true
        return
      }

      this.skipNextAutosave = true
      this.data = draft.data
      this.step = Math.min(Math.max(draft.step || 1, 1), 3)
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
        if (isDataEmpty(this.data)) return
        const now = Date.now()
        writeDraft({ data: this.data, step: this.step, savedAt: now })
        this.lastSavedAt = now
      }, 800)
    },

    handleBeforeUnload(e) {
      if (!this.isDirty) return
      if (isDataEmpty(this.data)) return
      e.preventDefault()
      e.returnValue = ''
    },

    updateFormData(nextData) {
      this.data = nextData
    },

    async handleSave(publish) {
      this.submitting = true
      this.error = null
      try {
        const { data: { session } } = await supabase.auth.getSession()

        const payload = {
          ...this.data,
          questions: (this.data.questions || []).map((q, i) => ({
            ...q,
            id: q.id || globalThis.crypto?.randomUUID?.() || `q-${Date.now()}-${i}`,
            order: q.order ?? i + 1,
          })),
        }

        const res = await axios.post(`${this.apiUrl}/api/school-admin/exams`, payload, {
          headers: { Authorization: `Bearer ${session?.access_token}` },
        })

        const examID = res.data.id

        if (publish) {
          await axios.patch(
            `${this.apiUrl}/api/school-admin/exams/${examID}/publish`,
            {},
            { headers: { Authorization: `Bearer ${session?.access_token}` } }
          )
        }

        clearTimeout(this.autosaveTimer)
        clearDraft()
        this.isDirty = false
        this.lastSavedAt = null

        this.router.push('/dashboard/exams')
      } catch (e) {
        this.error = e?.response?.data?.error || e?.message || 'Gagal menyimpan ujian.'
      } finally {
        this.submitting = false
      }
    },

    handleImportJSON(importedQuestions, importedScoringConfig = null) {
      const combinedQuestions = [...(this.data.questions || []), ...importedQuestions]
      const reordered = combinedQuestions.map((q, idx) => ({
        ...q,
        order: idx + 1,
      }))

      this.data = {
        ...this.data,
        questions: reordered,
        ...(importedScoringConfig ? { scoring_config: importedScoringConfig } : {}),
      }
      this.isDirty = true
    },

    goBack() {
      if (this.isDirty && !isDataEmpty(this.data)) {
        this.pendingLeavePath = '/dashboard/exams'
        this.showLeaveConfirm = true
        return
      }
      this.router.push('/dashboard/exams')
    },

    confirmLeave() {
      this.isDirty = false
      const dest = this.pendingLeavePath || '/dashboard/exams'
      this.pendingLeavePath = null
      this.showLeaveConfirm = false
      this.router.push(dest)
    },

    dismissDuplicateBanner() {
      this.duplicateSource = null
    },

    handleDiscardDraft() {
      if (!window.confirm('Buang draft yang tersimpan? Semua isian akan hilang.')) return
      clearTimeout(this.autosaveTimer)
      clearDraft()
      this.skipNextAutosave = true
      this.data = cloneDefaultData()
      this.step = 1
      this.draftRestored = false
      this.lastSavedAt = null
      this.isDirty = false
    },

    dismissRestoredBanner() {
      this.draftRestored = false
    },
  },
}
</script>

<template>
  <div class="mx-auto max-w-6xl space-y-6">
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
        <h1 class="text-xl font-bold text-gray-800">
          {{ duplicateSource ? 'Duplikat Ujian' : 'Buat Ujian Baru' }}
        </h1>
        <p class="mt-0.5 truncate text-xs text-gray-500">
          {{
            duplicateSource
              ? `Menyalin dari: ${duplicateSource}`
              : 'Susun soal PG dan Essay dalam satu ujian'
          }}
        </p>
      </div>

      <!-- Indikator tersimpan -->
      <div
        v-if="savedLabel"
        class="hidden shrink-0 items-center gap-1.5 rounded-lg border border-emerald-200/80 bg-emerald-50 px-2.5 py-1.5 text-[11px] font-medium text-emerald-700 sm:flex"
      >
        <BookmarkIcon class="h-3.5 w-3.5" />
        {{ savedLabel }}
      </div>
    </div>

    <!-- Banner duplicate info -->
    <div
      v-if="duplicateSource"
      class="flex items-start gap-3 rounded-xl border border-blue-200/80 bg-blue-50 p-3.5 shadow-2xs"
    >
      <DocumentDuplicateIcon class="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
      <div class="min-w-0 flex-1">
        <p class="text-xs font-bold text-blue-900">Mode Duplikat</p>
        <p class="mt-0.5 text-[11px] leading-relaxed text-blue-700">
          Semua data soal dari <b>"{{ duplicateSource }}"</b> sudah disalin ke form ini.
          Silakan edit dan simpan sebagai ujian baru.
        </p>
      </div>
      <button
        type="button"
        @click="dismissDuplicateBanner"
        class="grid h-7 w-7 shrink-0 place-items-center rounded-lg text-blue-600 transition-colors hover:bg-blue-100"
        aria-label="Tutup"
      >
        <XMarkIcon class="h-4 w-4" />
      </button>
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
          Kami menemukan draft ujian yang belum tersimpan di perangkat ini dan
          memulihkannya otomatis.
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
          <XMarkIcon class="h-4 w-4" />
        </button>
      </div>
    </div>

    <!-- Stepper -->
    <ExamStepper :current="step" />

    <!-- Error -->
    <div
      v-if="error"
      class="rounded-xl border border-rose-200/80 bg-rose-50 p-3.5 text-xs text-rose-700"
    >
      {{ error }}
    </div>

    <!-- Step content -->
    <ExamInfoForm
      v-if="step === 1"
      :data="data"
      @change="updateFormData"
      @next="step = 2"
    />

    <div v-else-if="step === 2" class="space-y-4">
      <!-- Import Bar -->
      <div class="flex justify-end">
        <ImportExamJSON @import="handleImportJSON" />
      </div>

      <ExamQuestionBuilder
        :data="data"
        @change="updateFormData"
        @back="step = 1"
        @next="step = 3"
      />
    </div>

    <ExamPreview
      v-else-if="step === 3"
      :data="data"
      :submitting="submitting"
      @back="step = 2"
      @save-draft="handleSave(false)"
      @publish="handleSave(true)"
    />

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
          Perubahan Anda sudah tersimpan sebagai <b class="text-gray-700">draft lokal</b> di perangkat ini.
          Anda bisa melanjutkannya nanti.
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