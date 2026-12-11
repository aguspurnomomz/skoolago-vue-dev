<script>
import { PlusIcon } from '@heroicons/vue/24/outline'
import { v4 as uuidv4 } from 'uuid'
import QuestionCard from './QuestionCard.vue'

export default {
  name: 'ExamQuestionBuilder',

  components: {
    PlusIcon,
    QuestionCard,
  },

  props: {
    data: {
      type: Object,
      required: true,
    },
  },

  emits: ['change', 'back', 'next'],

  computed: {
    questions() {
      return this.data.questions || []
    },
    totalMCQ() {
      return this.questions.filter((q) => q.type === 'multiple_choice').length
    },
    totalEssay() {
      return this.questions.filter((q) => q.type === 'essay').length
    },
    totalScore() {
      return this.questions.reduce((sum, q) => sum + (Number(q.score) || 0), 0)
    },
    canContinue() {
      return (
        this.questions.length > 0 &&
        this.questions.every(
          (q) =>
            !!q.question_text?.trim() &&
            (q.type === 'multiple_choice'
              ? Object.values(q.options || {}).some((v) => String(v || '').trim()) &&
                !!q.correct_answer
              : true)
        )
      )
    },
  },

  methods: {
    addQuestion(type) {
      const newQ =
        type === 'multiple_choice'
          ? {
              id: uuidv4(),
              type: 'multiple_choice',
              order: this.questions.length + 1,
              question_text: '',
              options: { A: '', B: '', C: '', D: '' },
              correct_answer: 'A',
              explanation: '',
              cognitive_level: 'C2',
              score: 1,
            }
          : {
              id: uuidv4(),
              type: 'essay',
              order: this.questions.length + 1,
              question_text: '',
              answer_key: '',
              rubric: [],
              cognitive_level: 'C4',
              score: 5,
              min_words: 0,
            }

      this.$emit('change', {
        ...this.data,
        questions: [...this.questions, newQ],
      })
    },

    updateQuestion(idx, updated) {
      const next = [...this.questions]
      next[idx] = updated
      this.$emit('change', { ...this.data, questions: next })
    },

    removeQuestion(idx) {
      const next = this.questions
        .filter((_, i) => i !== idx)
        .map((q, i) => ({ ...q, order: i + 1 }))
      this.$emit('change', { ...this.data, questions: next })
    },

    moveQuestion(idx, dir) {
      const target = idx + dir
      if (target < 0 || target >= this.questions.length) return
      const next = [...this.questions]
      ;[next[idx], next[target]] = [next[target], next[idx]]
      const reordered = next.map((q, i) => ({ ...q, order: i + 1 }))
      this.$emit('change', { ...this.data, questions: reordered })
    },
  },
}
</script>

<template>
  <div class="space-y-5">
    <!-- Ringkasan -->
    <div class="flex flex-wrap items-center gap-3 rounded-2xl border border-gray-200/80 bg-white p-4 shadow-sm">
      <div class="flex flex-wrap items-center gap-2">
        <span class="rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700">
          {{ totalMCQ }} Pilihan Ganda
        </span>
        <span class="rounded-lg bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-700">
          {{ totalEssay }} Essay
        </span>
        <span class="rounded-lg bg-green-50 px-3 py-1.5 text-xs font-semibold text-green-700">
          Total: {{ totalScore }} poin
        </span>
      </div>

      <div class="ml-auto flex items-center gap-2">
        <button
          type="button"
          @click="addQuestion('multiple_choice')"
          class="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-700"
        >
          <PlusIcon class="h-3.5 w-3.5" /> Tambah PG
        </button>
        <button
          type="button"
          @click="addQuestion('essay')"
          class="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-amber-600"
        >
          <PlusIcon class="h-3.5 w-3.5" /> Tambah Essay
        </button>
      </div>
    </div>

    <!-- List soal -->
    <div
      v-if="questions.length === 0"
      class="rounded-2xl border border-dashed border-gray-200 bg-white p-12 text-center shadow-2xs"
    >
      <p class="mb-1 text-sm font-bold text-gray-800">Belum ada soal</p>
      <p class="text-xs text-gray-500">
        Klik tombol "Tambah PG" atau "Tambah Essay" di atas untuk mulai membuat soal.
      </p>
    </div>

    <div v-else class="space-y-3">
      <QuestionCard
        v-for="(q, i) in questions"
        :key="q.id"
        :question="q"
        :index="i"
        :can-move-up="i > 0"
        :can-move-down="i < questions.length - 1"
        @change="updateQuestion(i, $event)"
        @remove="removeQuestion(i)"
        @move-up="moveQuestion(i, -1)"
        @move-down="moveQuestion(i, 1)"
      />
    </div>

    <div class="flex justify-between pt-2">
      <button
        type="button"
        @click="$emit('back')"
        class="rounded-xl border border-gray-200 bg-white px-5 py-2.5 text-xs font-semibold text-gray-600 transition-colors hover:bg-gray-50"
      >
        ← Kembali
      </button>
      <button
        type="button"
        :disabled="!canContinue"
        @click="$emit('next')"
        class="rounded-xl bg-green-600 px-6 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-40"
      >
        Preview & Publish →
      </button>
    </div>
  </div>
</template>