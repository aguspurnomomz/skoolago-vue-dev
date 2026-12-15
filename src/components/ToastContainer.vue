<script>
import { Teleport } from 'vue'
import {
  CheckCircleIcon,
  XCircleIcon,
  InformationCircleIcon,
  XMarkIcon,
} from '@heroicons/vue/24/outline'
import { useToast } from '@/composables/useToast'

const STYLE_MAP = {
  success: {
    wrapper: 'border-emerald-200 bg-emerald-50 text-emerald-900',
    icon: 'text-green-600',
    Icon: CheckCircleIcon,
  },
  error: {
    wrapper: 'border-red-200 bg-red-50 text-red-900',
    icon: 'text-red-500',
    Icon: XCircleIcon,
  },
  info: {
    wrapper: 'border-blue-200 bg-blue-50 text-blue-900',
    icon: 'text-blue-600',
    Icon: InformationCircleIcon,
  },
}

export default {
  name: 'ToastContainer',

  components: {
    Teleport,
    XMarkIcon,
    CheckCircleIcon,
    XCircleIcon,
    InformationCircleIcon,
  },

  setup() {
    // useToast() adalah composable — dipanggil di setup(), lalu hasilnya
    // di-expose ke `this.toasts` dan `this.remove` (dan tersedia di template).
    const { toasts, remove } = useToast()
    return { toasts, remove }
  },

  data() {
    return {
      styleMap: STYLE_MAP,
    }
  },
}
</script>

<template>
  <Teleport to="body">
    <div
      class="pointer-events-none fixed right-4 top-4 z-[60] w-[calc(100%-2rem)] max-w-sm space-y-2"
    >
      <TransitionGroup
        enter-active-class="transition duration-200 ease-out"
        enter-from-class="opacity-0 translate-y-2"
        leave-active-class="transition duration-150 ease-in"
        leave-to-class="opacity-0 translate-x-4"
      >
        <div
          v-for="toast in toasts"
          :key="toast.id"
          class="pointer-events-auto flex items-start gap-3 rounded-2xl border p-4 shadow-lg"
          :class="styleMap[toast.type]?.wrapper"
          role="alert"
        >
          <component
            :is="styleMap[toast.type]?.Icon"
            class="w-5 h-5 shrink-0 mt-0.5"
            :class="styleMap[toast.type]?.icon"
          />
          <span class="text-xs font-semibold flex-1">{{ toast.message }}</span>
          <button
            type="button"
            @click="remove(toast.id)"
            class="shrink-0 opacity-60 hover:opacity-100 transition-opacity"
            aria-label="Tutup notifikasi"
          >
            <XMarkIcon class="w-4 h-4" />
          </button>
        </div>
      </TransitionGroup>
    </div>
  </Teleport>
</template>