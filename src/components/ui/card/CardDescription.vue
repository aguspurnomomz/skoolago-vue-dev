<script>
import { cn } from '@/lib/utils'

export default {
  name: 'CardDescription',
  inheritAttrs: false,
  computed: {
    classes() {
      return cn('text-sm text-muted-foreground', this.$attrs.class)
    },
  },
}
</script>

<template>
  <div
    data-slot="card-description"
    :class="classes"
    v-bind="{ ...$attrs, class: undefined }"
  >
    <slot />
  </div>
</template>