<script>
import katex from 'katex'
import 'katex/dist/katex.min.css'
import {
  XMarkIcon,
  CheckIcon,
  ExclamationCircleIcon,
} from '@heroicons/vue/24/outline'

const SAMPLE_SNIPPETS = [
  { label: 'Pecahan', latex: '\\frac{a}{b}' },
  { label: 'Akar', latex: '\\sqrt{x}' },
  { label: 'Pangkat', latex: 'x^{2}' },
  { label: 'Sigma', latex: '\\sum_{i=1}^{n} i' },
  { label: 'Integral', latex: '\\int_{0}^{\\infty} e^{-x^2} dx' },
  { label: 'Limit', latex: '\\lim_{x \\to \\infty} \\frac{1}{x}' },
  { label: 'Matriks', latex: '\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}' },
  { label: 'Pi', latex: '\\pi' },
]

export default {
  name: 'MathModal',

  components: {
    XMarkIcon,
    CheckIcon,
    ExclamationCircleIcon,
  },

  props: {
    open: {
      type: Boolean,
      default: false,
    },
    initialLatex: {
      type: String,
      default: '',
    },
  },

  emits: ['close', 'insert'],

  data() {
    return {
      latex: this.initialLatex,
      error: null,
      SAMPLE_SNIPPETS,
    }
  },

  computed: {
    previewHtml() {
      if (!this.latex.trim()) return ''
      try {
        return katex.renderToString(this.latex, {
          displayMode: false,
          throwOnError: true,
          output: 'html',
        })
      } catch {
        return ''
      }
    },
  },

  watch: {
    open(isOpen) {
      if (isOpen) {
        this.latex = this.initialLatex || ''
        this.validateLatex()
        this.$nextTick(() => {
          this.$refs.textareaRef?.focus()
        })
        document.addEventListener('keydown', this.handleKeyDown)
      } else {
        document.removeEventListener('keydown', this.handleKeyDown)
      }
    },
    initialLatex(val) {
      if (this.open) {
        this.latex = val || ''
        this.validateLatex()
      }
    },
    latex() {
      this.validateLatex()
    },
  },

  beforeUnmount() {
    document.removeEventListener('keydown', this.handleKeyDown)
  },

  methods: {
    validateLatex() {
      if (!this.latex.trim()) {
        this.error = null
        return
      }
      try {
        katex.renderToString(this.latex, { throwOnError: true })
        this.error = null
      } catch (e) {
        this.error = e?.message || 'Rumus tidak valid'
      }
    },

    handleKeyDown(e) {
      if (e.key === 'Escape') {
        this.$emit('close')
      }
    },

    handleInsert() {
      if (!this.latex.trim()) {
        this.error = 'Rumus tidak boleh kosong'
        return
      }
      if (this.error) return
      this.$emit('insert', this.latex)
      this.$emit('close')
    },

    handleSnippetClick(snippet) {
      this.latex = snippet
      this.$nextTick(() => {
        this.$refs.textareaRef?.focus()
      })
    },
  },
}
</script>

<template>
  <div v-if="open" class="fixed inset-0 z-[100] flex items-center justify-center p-4">
    <!-- Backdrop -->
    <div
      class="absolute inset-0 bg-black/40 backdrop-blur-xs"
      @click="$emit('close')"
    />

    <!-- Modal -->
    <div class="relative w-full max-w-2xl rounded-2xl border border-gray-200/80 bg-white shadow-xl">
      <!-- Header -->
      <div class="flex items-center justify-between border-b border-gray-100 px-5 py-4">
        <h3 class="text-sm font-bold text-gray-800">Sisipkan Rumus Matematika</h3>
        <button
          type="button"
          @click="$emit('close')"
          class="grid h-8 w-8 place-items-center rounded-lg text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-800"
        >
          <XMarkIcon class="h-4 w-4" />
        </button>
      </div>

      <!-- Body -->
      <div class="space-y-4 p-5">
        <!-- Snippet shortcuts -->
        <div>
          <label class="mb-2 block text-[11px] font-semibold uppercase tracking-wider text-gray-500">
            Template Cepat
          </label>
          <div class="flex flex-wrap gap-1.5">
            <button
              v-for="s in SAMPLE_SNIPPETS"
              :key="s.label"
              type="button"
              @click="handleSnippetClick(s.latex)"
              class="rounded-lg border border-gray-200 bg-gray-50/70 px-2.5 py-1 text-[11px] font-medium text-gray-700 transition-colors hover:border-green-500 hover:bg-green-50 hover:text-green-700"
            >
              {{ s.label }}
            </button>
          </div>
        </div>

        <!-- LaTeX input -->
        <div>
          <label class="mb-1.5 block text-xs font-semibold text-gray-800">
            Kode LaTeX
          </label>
          <textarea
            ref="textareaRef"
            v-model="latex"
            placeholder="Contoh: \frac{a}{b} atau \sqrt{x^2 + y^2}"
            rows="4"
            class="w-full resize-none rounded-xl border border-gray-200 px-3.5 py-2.5 font-mono text-sm text-gray-800 outline-none transition-colors focus:border-green-500 focus:ring-2 focus:ring-green-500/15"
          />
          <div v-if="error" class="mt-2 flex items-start gap-1.5 text-xs text-rose-600">
            <ExclamationCircleIcon class="mt-0.5 h-4 w-4 shrink-0" />
            <span>{{ error }}</span>
          </div>
        </div>

        <!-- Preview -->
        <div>
          <label class="mb-1.5 block text-xs font-semibold text-gray-800">
            Preview
          </label>
          <div class="min-h-[80px] rounded-xl border border-gray-200/80 bg-gray-50/60 p-4">
            <div
              v-if="previewHtml"
              class="overflow-x-auto text-lg text-gray-800"
              v-html="previewHtml"
            />
            <p v-else class="text-xs italic text-gray-400">
              Preview akan muncul di sini...
            </p>
          </div>
        </div>

        <!-- Hint -->
        <div class="rounded-xl border border-blue-200/70 bg-blue-50/80 p-3 text-[11px] leading-relaxed text-blue-800">
          <p class="mb-1 font-semibold">💡 Tips:</p>
          <ul class="space-y-0.5">
            <li>• Gunakan <code class="rounded bg-white px-1 font-mono">\frac{'{'}a{'}'}{'{'}b{'}'}</code> untuk pecahan</li>
            <li>• Gunakan <code class="rounded bg-white px-1 font-mono">x^{'{'}2{'}'}</code> untuk pangkat, <code class="rounded bg-white px-1 font-mono">x_{'{'}i{'}'}</code> untuk index bawah</li>
            <li>• Simbol Yunani: <code class="rounded bg-white px-1 font-mono">\alpha</code>, <code class="rounded bg-white px-1 font-mono">\beta</code>, <code class="rounded bg-white px-1 font-mono">\pi</code></li>
            <li>• Cek dokumentasi lengkap di <a href="https://katex.org/docs/supported" target="_blank" rel="noopener noreferrer" class="underline">katex.org/docs/supported</a></li>
          </ul>
        </div>
      </div>

      <!-- Footer -->
      <div class="flex gap-3 border-t border-gray-100 px-5 py-4">
        <button
          type="button"
          @click="$emit('close')"
          class="flex-1 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-xs font-semibold text-gray-600 transition-colors hover:bg-gray-50"
        >
          Batal
        </button>
        <button
          type="button"
          @click="handleInsert"
          :disabled="!!error || !latex.trim()"
          class="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-green-600 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <CheckIcon class="h-4 w-4" /> Sisipkan Rumus
        </button>
      </div>
    </div>
  </div>
</template>