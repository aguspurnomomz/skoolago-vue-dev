<script>
import { nextTick, Teleport } from 'vue'
import { XMarkIcon, TrashIcon } from '@heroicons/vue/24/outline'

export default {
  name: 'ReasonPromptModal',

  components: {
    Teleport,
    XMarkIcon,
    TrashIcon,
  },

  props: {
    open: { type: Boolean, default: false },
    title: { type: String, default: 'Konfirmasi' },
    message: { type: String, default: '' },
    confirmText: { type: String, default: 'Lanjutkan' },
    cancelText: { type: String, default: 'Batal' },
    reasonRequired: { type: Boolean, default: false },
    reasonPlaceholder: { type: String, default: 'Tulis alasan (opsional)...' },
    loading: { type: Boolean, default: false },
  },

  emits: ['confirm', 'cancel'],

  data() {
    return {
      reason: '',
      error: '',
    }
  },

  watch: {
    open: {
      async handler(isOpen) {
        if (isOpen) {
          this.reason = ''
          this.error = ''
          await nextTick()
          this.$refs.textareaRef?.focus()
        }
      },
    },
  },

  methods: {
    handleConfirm() {
      if (this.reasonRequired && !this.reason.trim()) {
        this.error = 'Alasan wajib diisi.'
        return
      }
      this.$emit('confirm', this.reason.trim())
    },

    handleCancel() {
      if (this.loading) return
      this.$emit('cancel')
    },
  },
}
</script>

<template>
  <Teleport to="body">
    <Transition
      enter-active-class="transition duration-150 ease-out"
      enter-from-class="opacity-0"
      leave-active-class="transition duration-100 ease-in"
      leave-to-class="opacity-0"
    >
      <div
        v-if="open"
        class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        @click.self="handleCancel"
        role="dialog"
        aria-modal="true"
        :aria-label="title"
      >
        <div class="w-full max-w-md rounded-2xl bg-white shadow-xl overflow-hidden">
          <div class="flex items-start gap-3 border-b border-gray-200 px-6 py-4">
            <div class="shrink-0 w-10 h-10 rounded-full bg-red-50 flex items-center justify-center">
              <TrashIcon class="w-5 h-5 text-red-600" />
            </div>
            <div class="flex-1 min-w-0">
              <h3 class="text-sm font-bold text-gray-800">{{ title }}</h3>
              <p class="text-xs text-gray-600 mt-1">{{ message }}</p>
            </div>
            <button
              type="button"
              :disabled="loading"
              @click="handleCancel"
              class="text-gray-400 hover:text-gray-600 disabled:opacity-40"
              aria-label="Tutup"
            >
              <XMarkIcon class="w-5 h-5" />
            </button>
          </div>

          <div class="px-6 py-4">
            <label for="reason-input" class="block text-xs font-semibold text-gray-600 mb-1">
              Alasan {{ reasonRequired ? '*' : '(Opsional)' }}
            </label>
            <textarea
              id="reason-input"
              ref="textareaRef"
              v-model="reason"
              rows="3"
              :placeholder="reasonPlaceholder"
              class="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-green-500 resize-none"
            ></textarea>
            <p v-if="error" class="text-[11px] text-red-600 font-medium mt-1">{{ error }}</p>
          </div>

          <div class="flex justify-end gap-2 border-t border-gray-200 bg-gray-50 px-6 py-3">
            <button
              type="button"
              :disabled="loading"
              @click="handleCancel"
              class="rounded-xl border border-gray-300 bg-white px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-100 disabled:opacity-50"
            >
              {{ cancelText }}
            </button>
            <button
              type="button"
              :disabled="loading"
              @click="handleConfirm"
              class="rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
            >
              {{ loading ? 'Memproses...' : confirmText }}
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>