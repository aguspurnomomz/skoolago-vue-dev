<script>
import { TrashIcon, PlusIcon } from '@heroicons/vue/24/outline'
import RichTextEditor from './inputtext/RichTextEditor.vue'
import MathInput from './inputtext/MathInput.vue'

const COGNITIVE_LEVELS = ['C1', 'C2', 'C3', 'C4', 'C5', 'C6']

export default {
  name: 'MCQEditor',

  components: {
    TrashIcon,
    PlusIcon,
    RichTextEditor,
    MathInput,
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
    options() {
      return this.question.options || { A: '', B: '', C: '', D: '' }
    },
    optionEntries() {
      return Object.entries(this.options)
    },
    optionCount() {
      return Object.keys(this.options).length
    },
  },

  methods: {
    setField(key, val) {
      this.$emit('change', { ...this.question, [key]: val })
    },

    setOption(key, value) {
      this.$emit('change', {
        ...this.question,
        options: { ...this.options, [key]: value },
      })
    },

    removeOption(key) {
      const next = { ...this.options }
      delete next[key]
      const nextCorrect =
        this.question.correct_answer === key
          ? Object.keys(next)[0] || ''
          : this.question.correct_answer

      this.$emit('change', {
        ...this.question,
        options: next,
        correct_answer: nextCorrect,
      })
    },

    addOption() {
      const nextKey = String.fromCharCode(65 + this.optionCount)
      this.$emit('change', {
        ...this.question,
        options: { ...this.options, [nextKey]: '' },
      })
    },

    getOptionInputClass(key) {
      const base =
        'flex-1 rounded-lg border px-3 py-2 text-sm text-gray-800 outline-none transition-colors focus:border-green-500 focus:ring-2 focus:ring-green-500/15'
      return this.question.correct_answer === key
        ? `${base} border-green-500 bg-green-50/50 font-medium`
        : `${base} border-gray-200 bg-white hover:border-green-500/40`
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
        placeholder="Tulis pertanyaan... (bisa sisipkan gambar langsung)"
        @change="setField('question_text', $event)"
      />
    </div>

    <!-- Opsi -->
    <div>
      <label class="mb-2 block text-xs font-semibold text-gray-800">
        Pilihan Jawaban
      </label>
      <div class="space-y-2">
        <div v-for="[key, val] in optionEntries" :key="key" class="flex items-center gap-2">
          <input
            type="radio"
            :name="`correct-${question.id}`"
            :checked="question.correct_answer === key"
            title="Tandai sebagai kunci jawaban"
            class="h-4 w-4 accent-green-600"
            @change="setField('correct_answer', key)"
          />
          <span class="w-6 shrink-0 text-xs font-bold text-gray-500">
            {{ key }}.
          </span>

          <MathInput
            :value="val"
            :placeholder="`Opsi ${key}`"
            :class-name="getOptionInputClass(key)"
            @change="setOption(key, $event)"
          />

          <button
            v-if="optionCount > 2"
            type="button"
            title="Hapus opsi"
            class="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-rose-500 transition-colors hover:bg-rose-50"
            @click="removeOption(key)"
          >
            <TrashIcon class="h-4 w-4" />
          </button>
        </div>
      </div>

      <button
        v-if="optionCount < 6"
        type="button"
        @click="addOption"
        class="mt-2.5 inline-flex items-center gap-1.5 rounded-lg border border-dashed border-gray-200 px-3 py-1.5 text-[11px] font-medium text-gray-600 transition-colors hover:border-green-500 hover:text-green-600"
      >
        <PlusIcon class="h-3.5 w-3.5" /> Tambah Opsi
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
          :value="question.score ?? 1"
          class="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 outline-none transition-colors focus:border-green-500"
          @input="setField('score', parseFloat($event.target.value) || 0)"
        />
      </div>
      <div>
        <label class="mb-1 block text-[11px] font-semibold text-gray-500">
          Level Kognitif
        </label>
        <select
          :value="question.cognitive_level || ''"
          class="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 outline-none transition-colors focus:border-green-500"
          @change="setField('cognitive_level', $event.target.value)"
        >
          <option value="">-- Pilih --</option>
          <option v-for="l in COGNITIVE_LEVELS" :key="l" :value="l">
            {{ l }}
          </option>
        </select>
      </div>
    </div>

    <!-- Pembahasan -->
    <div>
      <label class="mb-1.5 block text-xs font-semibold text-gray-800">
        Pembahasan (opsional)
      </label>
      <RichTextEditor
        :value="question.explanation || ''"
        placeholder="Tulis pembahasan... (bisa sisipkan rumus & gambar)"
        @change="setField('explanation', $event)"
      />
    </div>
  </div>
</template>