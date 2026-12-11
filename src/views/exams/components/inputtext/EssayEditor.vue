<script>
import { TrashIcon, PlusIcon } from '@heroicons/vue/24/outline'
import RichTextEditor from './RichTextEditor.vue'

const COGNITIVE_LEVELS = ['C1', 'C2', 'C3', 'C4', 'C5', 'C6']

export default {
  name: 'EssayEditor',

  components: {
    TrashIcon,
    PlusIcon,
    RichTextEditor,
  },

  props: {
    question: {
      type: Object,
      required: true,
    },
  },

  emits: ['change'],

  data() {
    return {
      COGNITIVE_LEVELS,
    }
  },

  computed: {
    rubric() {
      return this.question.rubric || []
    },
  },

  methods: {
    setField(key, val) {
      this.$emit('change', { ...this.question, [key]: val })
    },

    setRubricItem(idx, key, val) {
      const next = [...this.rubric]
      next[idx] = { ...next[idx], [key]: val }
      this.setField('rubric', next)
    },

    addRubric() {
      this.setField('rubric', [...this.rubric, { criteria: '', score: 1 }])
    },

    removeRubric(idx) {
      this.setField(
        'rubric',
        this.rubric.filter((_, i) => i !== idx)
      )
    },
  },
}
</script>

<template>
  <div class="space-y-4">
    <!-- Pertanyaan -->
    <div>
      <label class="mb-1.5 block text-xs font-semibold text-gray-800">
        Pertanyaan <span class="text-rose-500">*</span>
      </label>
      <RichTextEditor
        :value="question.question_text || ''"
        placeholder="Tulis pertanyaan essay... (bisa sisipkan gambar langsung)"
        @change="setField('question_text', $event)"
      />
    </div>

    <!-- Kunci Jawaban -->
    <div>
      <label class="mb-1.5 block text-xs font-semibold text-gray-800">
        Kunci Jawaban / Patokan
      </label>
      <RichTextEditor
        :value="question.answer_key || ''"
        placeholder="Patokan jawaban untuk koreksi manual"
        @change="setField('answer_key', $event)"
      />
    </div>

    <!-- Rubrik -->
    <div class="rounded-xl border border-gray-200/75 bg-gray-50/50 p-4">
      <label class="mb-2 block text-xs font-semibold text-gray-800">
        Rubrik Penilaian (opsional)
      </label>
      <div class="space-y-2">
        <div v-for="(r, i) in rubric" :key="i" class="flex items-center gap-2">
          <input
            type="text"
            :value="r.criteria || ''"
            placeholder="Kriteria penilaian..."
            class="flex-1 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 outline-none transition-colors focus:border-green-500"
            @input="setRubricItem(i, 'criteria', $event.target.value)"
          />
          <input
            type="number"
            :value="r.score ?? 1"
            class="w-20 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 outline-none transition-colors focus:border-green-500"
            @input="setRubricItem(i, 'score', parseFloat($event.target.value) || 0)"
          />
          <button
            type="button"
            title="Hapus kriteria"
            class="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-rose-500 transition-colors hover:bg-rose-50"
            @click="removeRubric(i)"
          >
            <TrashIcon class="h-4 w-4" />
          </button>
        </div>
      </div>

      <button
        type="button"
        @click="addRubric"
        class="mt-2.5 inline-flex items-center gap-1.5 rounded-lg border border-dashed border-gray-200 bg-white px-3 py-1.5 text-[11px] font-medium text-gray-600 transition-colors hover:border-green-500 hover:text-green-600"
      >
        <PlusIcon class="h-3.5 w-3.5" /> Tambah Kriteria
      </button>
    </div>

    <!-- Meta -->
    <div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
      <div>
        <label class="mb-1 block text-[11px] font-semibold text-gray-500">
          Skor
        </label>
        <input
          type="number"
          :value="question.score ?? 5"
          class="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 outline-none transition-colors focus:border-green-500"
          @input="setField('score', parseFloat($event.target.value) || 0)"
        />
      </div>
      <div>
        <label class="mb-1 block text-[11px] font-semibold text-gray-500">
          Min. Kata
        </label>
        <input
          type="number"
          :value="question.min_words ?? 0"
          class="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 outline-none transition-colors focus:border-green-500"
          @input="setField('min_words', parseInt($event.target.value, 10) || 0)"
        />
      </div>
      <div>
        <label class="mb-1 block text-[11px] font-semibold text-gray-500">
          Level
        </label>
        <select
          :value="question.cognitive_level || ''"
          class="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 outline-none transition-colors focus:border-green-500"
          @change="setField('cognitive_level', $event.target.value)"
        >
          <option value="">--</option>
          <option v-for="l in COGNITIVE_LEVELS" :key="l" :value="l">
            {{ l }}
          </option>
        </select>
      </div>
    </div>
  </div>
</template>