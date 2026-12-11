<script>
export default {
  name: 'ScheduleModeCard',

  props: {
    active: {
      type: Boolean,
      default: false,
    },
    title: {
      type: String,
      required: true,
    },
    desc: {
      type: String,
      default: '',
    },
  },

  emits: ['click'],
}
</script>

<template>
  <button
    type="button"
    @click="$emit('click')"
    class="flex items-start gap-3 rounded-xl border p-4 text-left transition-colors"
    :class="
      active
        ? 'border-green-600 bg-green-50/70 ring-2 ring-green-600/15'
        : 'border-gray-200 bg-white hover:border-green-500/40'
    "
  >
    <span
      class="grid h-10 w-10 shrink-0 place-items-center rounded-lg transition-colors"
      :class="active ? 'bg-green-600 text-white' : 'bg-gray-100 text-gray-500'"
    >
      <slot name="icon" />
    </span>
    <div>
      <p class="text-sm font-bold text-gray-800">{{ title }}</p>
      <p class="text-[11px] text-gray-500">{{ desc }}</p>
    </div>
  </button>
</template>