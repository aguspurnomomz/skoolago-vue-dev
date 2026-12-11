<script>
import {
  ArrowUpTrayIcon,
  DocumentTextIcon,
  XMarkIcon,
  ExclamationCircleIcon,
  LockClosedIcon,
} from '@heroicons/vue/24/outline'
import CryptoJS from 'crypto-js'

export default {
  name: 'ImportExamJSON',

  components: {
    ArrowUpTrayIcon,
    DocumentTextIcon,
    XMarkIcon,
    ExclamationCircleIcon,
    LockClosedIcon,
  },

  emits: ['import'],

  data() {
    return {
      isOpen: false,
      error: null,
      encryptedData: null,
      passwordInput: '',
    }
  },

  methods: {
    resetState() {
      this.isOpen = false
      this.error = null
      this.encryptedData = null
      this.passwordInput = ''
      if (this.$refs.fileInputRef) {
        this.$refs.fileInputRef.value = ''
      }
    },

    processParsedData(parsed, scoringConfig = null) {
      let questionsToImport = []
      let finalScoringConfig = scoringConfig

      if (Array.isArray(parsed)) {
        questionsToImport = parsed
      } else if (parsed && typeof parsed === 'object') {
        if (Array.isArray(parsed.questions)) {
          questionsToImport = parsed.questions
          if (parsed.scoring_config && !finalScoringConfig) {
            finalScoringConfig = parsed.scoring_config
          }
        } else {
          throw new Error('File JSON tidak memiliki properti "questions" yang valid.')
        }
      } else {
        throw new Error('Format JSON tidak dikenali.')
      }

      if (questionsToImport.length === 0) {
        throw new Error('Tidak ada soal yang ditemukan dalam file JSON.')
      }

      questionsToImport.forEach((q, idx) => {
        if (!q.type || !['multiple_choice', 'essay'].includes(q.type)) {
          throw new Error(`Soal ke-${idx + 1} tidak memiliki "type" yang valid.`)
        }
        if (!q.question_text) {
          throw new Error(`Soal ke-${idx + 1} tidak memiliki "question_text".`)
        }
      })

      const sanitizedQuestions = questionsToImport.map((q, i) => ({
        ...q,
        id: globalThis.crypto?.randomUUID?.() || `q-import-${Date.now()}-${i}`,
        order: i + 1,
        score: Number(q.score) || 0,
        min_words: Number(q.min_words) || 0,
      }))

      this.$emit('import', sanitizedQuestions, finalScoringConfig)
      this.resetState()
    },

    handleFileChange(e) {
      const file = e.target.files?.[0]
      if (!file) return

      if (!file.name.endsWith('.json')) {
        this.error = 'Format file harus .json'
        return
      }

      const reader = new FileReader()
      reader.onload = (event) => {
        try {
          const text = String(event.target?.result || '')
          const parsed = JSON.parse(text)

          if (parsed && parsed._encrypted === true && parsed._data) {
            this.encryptedData = parsed._data
            this.error = null
            return
          }

          this.processParsedData(parsed)
        } catch (err) {
          this.error = err?.message || 'Gagal membaca file JSON.'
        } finally {
          if (this.$refs.fileInputRef) {
            this.$refs.fileInputRef.value = ''
          }
        }
      }
      reader.readAsText(file)
    },

    handleDecrypt() {
      if (!this.passwordInput) {
        this.error = 'Kata sandi tidak boleh kosong.'
        return
      }

      try {
        const bytes = CryptoJS.AES.decrypt(this.encryptedData, this.passwordInput)
        const decryptedText = bytes.toString(CryptoJS.enc.Utf8)

        if (!decryptedText) {
          throw new Error('Kata sandi salah atau file rusak.')
        }

        const parsed = JSON.parse(decryptedText)
        this.processParsedData(parsed)
      } catch {
        this.error = 'Kata sandi salah atau file tidak valid.'
      }
    },
  },
}
</script>

<template>
  <button
    v-if="!isOpen"
    type="button"
    @click="isOpen = true"
    class="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-xs font-semibold text-gray-700 shadow-2xs transition-colors hover:bg-gray-50"
  >
    <ArrowUpTrayIcon class="h-3.5 w-3.5" /> Import JSON
  </button>

  <div
    v-else
    class="flex w-full max-w-sm flex-col gap-2 rounded-xl border border-blue-200/80 bg-blue-50 p-3.5 shadow-2xs"
  >
    <div class="flex items-center justify-between">
      <span class="flex items-center gap-1.5 text-xs font-bold text-blue-900">
        <DocumentTextIcon class="h-4 w-4 text-blue-600" /> Import Soal via JSON
      </span>
      <button
        type="button"
        @click="resetState"
        class="rounded-lg p-0.5 text-blue-600 transition-colors hover:bg-blue-100"
      >
        <XMarkIcon class="h-4 w-4" />
      </button>
    </div>

    <template v-if="!encryptedData">
      <p class="text-[10px] leading-tight text-blue-700">
        Pilih file <code class="rounded bg-blue-100 px-1 py-0.5">.json</code> hasil export soal atau file berisi array soal.
      </p>
      <input
        ref="fileInputRef"
        type="file"
        accept=".json,application/json"
        @change="handleFileChange"
        class="block w-full cursor-pointer text-xs text-gray-600 file:mr-3 file:rounded-lg file:border-0 file:bg-blue-600 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white hover:file:bg-blue-700"
      />
    </template>

    <div
      v-else
      class="mt-1 flex flex-col gap-2 rounded-lg border border-blue-200/80 bg-white p-2.5"
    >
      <p class="flex items-center gap-1 text-[10px] font-semibold text-blue-900">
        <LockClosedIcon class="h-3.5 w-3.5 text-blue-600" /> File terkunci. Masukkan kata sandi:
      </p>
      <input
        type="password"
        v-model="passwordInput"
        placeholder="Kata sandi file..."
        @keydown.enter="handleDecrypt"
        class="w-full rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs text-gray-800 outline-none focus:border-blue-500"
      />
      <div class="flex gap-2">
        <button
          type="button"
          @click="encryptedData = null; passwordInput = ''; error = null"
          class="flex-1 rounded-lg bg-gray-100 py-1.5 text-[10px] font-semibold text-gray-600 transition-colors hover:bg-gray-200"
        >
          Batal
        </button>
        <button
          type="button"
          @click="handleDecrypt"
          class="flex-1 rounded-lg bg-blue-600 py-1.5 text-[10px] font-semibold text-white transition-colors hover:bg-blue-700"
        >
          Buka Kunci
        </button>
      </div>
    </div>

    <div v-if="error" class="mt-1 flex items-start gap-1 text-[10px] text-rose-600">
      <ExclamationCircleIcon class="mt-0.5 h-3.5 w-3.5 shrink-0" />
      <span>{{ error }}</span>
    </div>
  </div>
</template>