<script>
import { cn } from '@/lib/utils'

export default {
  name: 'CardTitle',
  inheritAttrs: false,
  computed: {
    classes() {
      return cn(
        'font-heading text-base leading-snug font-medium group-data-[size=sm]/card:text-sm',
        this.$attrs.class
      )
    },
  },
}
</script>

<template>
  <div
    data-slot="card-title"
    :class="classes"
    v-bind="{ ...$attrs, class: undefined }"
  >
    <slot />
  </div>
</template>