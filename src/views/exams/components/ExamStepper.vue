<script>
import { CheckIcon } from '@heroicons/vue/24/outline'

export default {
  name: 'ExamStepper',

  components: {
    CheckIcon,
  },

  props: {
    current: {
      type: Number,
      required: true,
    },
    steps: {
      type: Array,
      default: () => ['Info Ujian', 'Daftar Soal', 'Preview & Publish'],
    },
  },
}
</script>

<template>
  <div class="mb-8 flex items-center justify-center gap-2">
    <div v-for="(label, i) in steps" :key="i + 1" class="flex items-center gap-2">
      <div class="flex items-center gap-2">
        <div
          class="grid h-8 w-8 place-items-center rounded-full text-xs font-bold transition"
          :class="
            i + 1 < current
              ? 'bg-green-600 text-white'
              : i + 1 === current
              ? 'bg-green-600 text-white ring-4 ring-green-600/20'
              : 'bg-gray-200 text-gray-500'
          "
        >
          <CheckIcon v-if="i + 1 < current" class="h-4 w-4" />
          <span v-else>{{ i + 1 }}</span>
        </div>
        <span
          class="hidden text-xs font-semibold sm:block"
          :class="i + 1 === current ? 'text-gray-800' : 'text-gray-500'"
        >
          {{ label }}
        </span>
      </div>

      <div
        v-if="i < steps.length - 1"
        class="h-[2px] w-8 rounded-full sm:w-12"
        :class="i + 1 < current ? 'bg-green-600' : 'bg-gray-200'"
      />
    </div>
  </div>
</template>