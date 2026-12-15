<script>
export default {
  name: 'InfoField',

  props: {
    icon: { type: [Object, Function], required: true },
    label: { type: String, required: true },
    value: { type: [String, Number], default: null },
    href: { type: String, default: null },
    linkText: { type: String, default: null }, 
    external: { type: Boolean, default: true },
  },

  computed: {
    hasValue() {
      return (
        this.value !== null &&
        this.value !== undefined &&
        String(this.value).trim() !== ''
      )
    },
    finalHref() {
      return this.href || null
    },
  },
}
</script>

<template>
  <div class="flex items-start gap-4 p-4 rounded-xl hover:bg-slate-50 transition-colors">
    <div
      class="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-500 border border-blue-100"
    >
      <component :is="icon" class="w-5 h-5" />
    </div>
    <div class="pt-1 min-w-0">
      <p class="text-sm text-slate-500 font-medium mb-1">{{ label }}</p>

      <!-- Link -->
      <a
        v-if="hasValue && finalHref"
        :href="finalHref"
        :target="external ? '_blank' : undefined"
        :rel="external ? 'noopener noreferrer' : undefined"
        class="text-base font-semibold text-blue-600 hover:underline inline-flex items-center gap-1"
      >
        {{ linkText || value }}
      </a>

      <!-- Slot untuk custom value (mis. alamat multi-line) -->
      <slot v-else-if="hasValue" name="value">
        <p class="text-base font-semibold text-slate-800">{{ value }}</p>
      </slot>

      <!-- Fallback -->
      <p v-else class="text-base font-semibold text-slate-800">-</p>
    </div>
  </div>
</template>