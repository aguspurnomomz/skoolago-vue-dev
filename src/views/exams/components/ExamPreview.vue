<script>
import { BookmarkIcon, RocketLaunchIcon } from '@heroicons/vue/24/outline'
import katex from 'katex'
import 'katex/dist/katex.min.css'

const EXAM_TYPE_LABELS = {
  regular: 'Ulangan Harian',
  quiz: 'Quiz',
  uts: 'UTS',
  uas: 'UAS',
  tryout: 'Try Out',
  remedial: 'Remedial',
}

export default {
  name: 'ExamPreview',

  components: {
    BookmarkIcon,
    RocketLaunchIcon,
  },

  props: {
    data: {
      type: Object,
      required: true,
    },
    submitting: {
      type: Boolean,
      default: false,
    },
    readOnly: {
      type: Boolean,
      default: false,
    },
  },

  emits: ['back', 'save-draft', 'publish'],

  data() {
    return {
      EXAM_TYPE_LABELS,
    }
  },

  computed: {
    questions() {
      return this.data.questions || []
    },
    totalScore() {
      return this.questions.reduce((sum, q) => sum + (Number(q.score) || 0), 0)
    },
    totalMCQ() {
      return this.questions.filter((q) => q.type === 'multiple_choice').length
    },
    totalEssay() {
      return this.questions.filter((q) => q.type === 'essay').length
    },
  },

  methods: {
    renderMathText(text) {
      if (!text) return ''
      const parts = String(text).split(/(\$[^$]+\$)/g)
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
  },
}
</script>

<template>
  <div class="space-y-5">
    <!-- Header info -->
    <div class="rounded-2xl border border-gray-200/80 bg-white p-6 shadow-sm">
      <h2 class="mb-2 text-lg font-bold text-gray-800">{{ data.title }}</h2>
      <div class="flex flex-wrap gap-2 text-[11px] text-gray-600">
        <span class="rounded-md bg-gray-100 px-2 py-1 font-medium">{{ data.subject }}</span>
        <span class="rounded-md bg-gray-100 px-2 py-1 font-medium">
          {{ EXAM_TYPE_LABELS[data.exam_type] || data.exam_type }}
        </span>
        <span class="rounded-md bg-gray-100 px-2 py-1 font-medium">{{ data.duration_minutes }} menit</span>
        <span class="rounded-md bg-gray-100 px-2 py-1 font-medium">KKM {{ data.passing_score }}</span>
        <span class="rounded-md bg-green-50 px-2 py-1 font-semibold text-green-700">
          {{ data.targets?.length || 0 }} sub kelas
        </span>
      </div>
      <p v-if="data.description" class="mt-3 text-xs leading-relaxed text-gray-500">
        {{ data.description }}
      </p>
    </div>

    <!-- Ringkasan soal -->
    <div class="grid grid-cols-3 gap-3">
      <div class="rounded-2xl border border-gray-200/80 bg-white p-4 shadow-2xs">
        <p class="text-[11px] font-semibold uppercase text-gray-500">Total Soal</p>
        <p class="mt-1 text-2xl font-bold text-gray-800">{{ questions.length }}</p>
      </div>
      <div class="rounded-2xl border border-gray-200/80 bg-white p-4 shadow-2xs">
        <p class="text-[11px] font-semibold uppercase text-gray-500">Total Poin</p>
        <p class="mt-1 text-2xl font-bold text-green-600">{{ totalScore }}</p>
      </div>
      <div class="rounded-2xl border border-gray-200/80 bg-white p-4 shadow-2xs">
        <p class="text-[11px] font-semibold uppercase text-gray-500">Komposisi</p>
        <p class="mt-1 text-xs font-semibold text-gray-800">
          {{ totalMCQ }} PG • {{ totalEssay }} Essay
        </p>
      </div>
    </div>

    <!-- Preview soal -->
    <div class="rounded-2xl border border-gray-200/80 bg-white p-6 shadow-sm">
      <h3 class="mb-4 text-sm font-bold text-gray-800">Preview Soal</h3>
      <div class="space-y-4">
        <div
          v-for="(q, i) in questions"
          :key="q.id || i"
          class="rounded-xl border border-gray-200/70 bg-gray-50/40 p-4"
        >
          <div class="mb-2 flex items-center gap-2">
            <span class="text-xs font-bold text-gray-500">#{{ i + 1 }}</span>
            <span
              class="rounded-md px-2 py-0.5 text-[10px] font-bold"
              :class="
                q.type === 'multiple_choice'
                  ? 'bg-blue-100 text-blue-700'
                  : 'bg-amber-100 text-amber-700'
              "
            >
              {{ q.type === 'multiple_choice' ? 'PG' : 'Essay' }}
            </span>
            <span class="text-[11px] text-gray-500">{{ q.score }} poin</span>
          </div>

          <!-- Pertanyaan -->
          <div
            class="prose prose-sm mb-3 max-w-none text-sm text-gray-800"
            v-html="renderHtmlWithMath(q.question_text)"
          />

          <!-- Pilihan Jawaban -->
          <div
            v-if="q.type === 'multiple_choice' && q.options"
            class="mb-3 grid grid-cols-1 gap-1.5 text-xs text-gray-600 sm:grid-cols-2"
          >
            <div
              v-for="(v, k) in q.options"
              :key="k"
              class="rounded-lg border px-2.5 py-1.5"
              :class="
                q.correct_answer === k
                  ? 'border-green-500/30 bg-green-50 font-semibold text-green-700'
                  : 'border-gray-200/60 bg-white'
              "
            >
              <span class="font-bold">{{ k }}.</span>
              <span v-html="renderMathText(v)" />
              <span v-if="q.correct_answer === k"> ✓</span>
            </div>
          </div>

          <!-- Pembahasan -->
          <div
            v-if="q.explanation"
            class="mt-2 rounded-lg border border-gray-200/70 bg-white p-3 text-[11px] text-gray-600"
          >
            <span class="mb-1 block font-semibold text-gray-700">Pembahasan:</span>
            <div v-html="renderHtmlWithMath(q.explanation)" />
          </div>

          <!-- Kunci Jawaban Essay -->
          <div
            v-if="q.type === 'essay' && q.answer_key"
            class="mt-2 rounded-lg border border-gray-200/70 bg-white p-3 text-[11px] text-gray-600"
          >
            <span class="mb-1 block font-semibold text-gray-700">Kunci Jawaban:</span>
            <div v-html="renderHtmlWithMath(q.answer_key)" />
          </div>
        </div>
      </div>
    </div>

    <div v-if="!readOnly" class="flex flex-wrap justify-between gap-3 pt-2">
      <button
        type="button"
        @click="$emit('back')"
        :disabled="submitting"
        class="rounded-xl border border-gray-200 bg-white px-5 py-2.5 text-xs font-semibold text-gray-600 transition-colors hover:bg-gray-50 disabled:opacity-50"
      >
        ← Kembali
      </button>
      <div class="flex gap-2">
        <button
          type="button"
          @click="$emit('save-draft')"
          :disabled="submitting"
          class="inline-flex items-center gap-1.5 rounded-xl border border-green-600 bg-white px-5 py-2.5 text-xs font-semibold text-green-700 transition-colors hover:bg-green-50 disabled:opacity-50"
        >
          <BookmarkIcon class="h-3.5 w-3.5" />
          {{ submitting ? 'Menyimpan...' : 'Simpan Perubahan' }}
        </button>
        <button
          type="button"
          @click="$emit('publish')"
          :disabled="submitting"
          class="inline-flex items-center gap-1.5 rounded-xl bg-green-600 px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-green-700 disabled:opacity-50"
        >
          <RocketLaunchIcon class="h-3.5 w-3.5" />
          {{ submitting ? 'Memproses...' : 'Simpan & Publish' }}
        </button>
      </div>
    </div>
  </div>
</template>