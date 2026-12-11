<script>
import { Teleport, nextTick } from 'vue'
import { ExclamationTriangleIcon } from '@heroicons/vue/24/outline'

export default {
  name: 'ConfirmDialog',

  components: {
    Teleport,
    ExclamationTriangleIcon,
  },

  props: {
    open: { type: Boolean, default: false },
    title: { type: String, default: 'Konfirmasi' },
    message: { type: String, default: '' },
    confirmText: { type: String, default: 'Ya, Lanjutkan' },
    cancelText: { type: String, default: 'Batal' },
    variant: {
      type: String,
      default: 'primary', // 'primary' | 'danger'
      validator: (v) => ['primary', 'danger'].includes(v),
    },
    loading: { type: Boolean, default: false },
  },

  emits: ['confirm', 'cancel'],

  data() {
    return {
      confirmClass: {
        primary: 'bg-green-600 hover:bg-green-700',
        danger: 'bg-red-600 hover:bg-red-700',
      },
    }
  },

  watch: {
    open: {
      async handler(isOpen) {
        if (isOpen) {
          document.addEventListener('keydown', this.onKeydown)
          await nextTick()
          this.$refs.confirmBtnRef?.focus()
        } else {
          document.removeEventListener('keydown', this.onKeydown)
        }
      },
    },
  },

  beforeUnmount() {
    document.removeEventListener('keydown', this.onKeydown)
  },

  methods: {
    onKeydown(e) {
      if (e.key === 'Escape' && this.open && !this.loading) {
        this.$emit('cancel')
      }
    },

    handleBackdrop() {
      if (!this.loading) this.$emit('cancel')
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
        @click.self="handleBackdrop"
        role="dialog"
        aria-modal="true"
        :aria-label="title"
      >
        <div class="w-full max-w-sm rounded-2xl bg-white shadow-xl overflow-hidden">
          <div class="p-6 space-y-3">
            <div class="flex items-start gap-3">
              <div class="shrink-0 w-10 h-10 rounded-full bg-amber-50 flex items-center justify-center">
                <ExclamationTriangleIcon class="w-5 h-5 text-amber-600" />
              </div>
              <div class="flex-1 min-w-0">
                <h3 class="text-sm font-bold text-gray-800">{{ title }}</h3>
                <p class="text-xs text-gray-600 mt-1 leading-relaxed">{{ message }}</p>
              </div>
            </div>
          </div>

          <div class="flex justify-end gap-2 border-t border-gray-200 bg-gray-50 px-6 py-3">
            <button
              type="button"
              :disabled="loading"
              @click="$emit('cancel')"
              class="rounded-xl border border-gray-300 bg-white px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-100 disabled:opacity-50"
            >
              {{ cancelText }}
            </button>
            <button
              ref="confirmBtnRef"
              type="button"
              :disabled="loading"
              @click="$emit('confirm')"
              class="rounded-xl px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
              :class="confirmClass[variant]"
            >
              {{ loading ? 'Memproses...' : confirmText }}
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>