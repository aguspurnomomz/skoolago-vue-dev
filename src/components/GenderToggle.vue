<script>
export default {
  name: 'GenderToggle',

  props: {
    modelValue: { type: String, default: '' },
    disabled: { type: Boolean, default: false },
    labels: {
      type: Object,
      default: () => ({ L: 'L', P: 'P' }),
    },
  },

  emits: ['update:modelValue'],

  computed: {
    labelL() {
      return this.labels?.L ?? 'L'
    },
    labelP() {
      return this.labels?.P ?? 'P'
    },
  },

  methods: {
    setValue(val) {
      this.$emit('update:modelValue', val)
    },
  },
}
</script>

<template>
  <div class="flex gap-2">
    <button
      type="button"
      :disabled="disabled"
      @click="setValue('L')"
      :class="[
        'h-[42px] flex-1 rounded-xl border text-sm font-semibold transition-colors disabled:opacity-50',
        modelValue === 'L'
          ? 'border-green-600 bg-green-600 text-white'
          : 'border-gray-300 bg-white text-gray-500 hover:bg-gray-50',
      ]"
    >
      {{ labelL }}
    </button>
    <button
      type="button"
      :disabled="disabled"
      @click="setValue('P')"
      :class="[
        'h-[42px] flex-1 rounded-xl border text-sm font-semibold transition-colors disabled:opacity-50',
        modelValue === 'P'
          ? 'border-pink-500 bg-pink-500 text-white'
          : 'border-gray-300 bg-white text-gray-500 hover:bg-gray-50',
      ]"
    >
      {{ labelP }}
    </button>
  </div>
</template>