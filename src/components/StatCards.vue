<script>
export default {
  name: 'StatCards',

  props: {
    items: {
      type: Array,
      required: true,
      // [{ label: 'Total', value: 10, variant: 'default' | 'success' | 'muted' }]
    },
  },

  computed: {
    variantStyles() {
      return {
        default: {
          wrapper: 'border-gray-200 bg-white',
          label: 'text-gray-500',
          value: 'text-gray-800',
        },
        success: {
          wrapper: 'border-emerald-200 bg-emerald-50',
          label: 'text-emerald-700',
          value: 'text-emerald-900',
        },
        muted: {
          wrapper: 'border-gray-200 bg-gray-50',
          label: 'text-gray-600',
          value: 'text-gray-800',
        },
        warning: {
          wrapper: 'border-amber-200 bg-amber-50',
          label: 'text-amber-700',
          value: 'text-amber-900',
        },
        danger: {
          wrapper: 'border-red-200 bg-red-50',
          label: 'text-red-700',
          value: 'text-red-900',
        },
      }
    },
  },

  methods: {
    getStyle(variant) {
      return this.variantStyles[variant] || this.variantStyles.default
    },
  },
}
</script>

<template>
  <div
    class="grid gap-3"
    :class="{
      'grid-cols-1 sm:grid-cols-2': items.length === 2,
      'grid-cols-1 sm:grid-cols-3': items.length === 3,
      'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4': items.length === 4,
    }"
  >
    <div
      v-for="(item, i) in items"
      :key="i"
      class="rounded-2xl border p-4"
      :class="getStyle(item.variant).wrapper"
    >
      <p
        class="text-[10px] uppercase tracking-wider font-semibold"
        :class="getStyle(item.variant).label"
      >
        {{ item.label }}
      </p>
      <p
        class="text-2xl font-bold mt-1"
        :class="getStyle(item.variant).value"
      >
        {{ item.value }}
      </p>
    </div>
  </div>
</template>