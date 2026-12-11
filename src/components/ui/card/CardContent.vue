<script>
import { cn } from '@/lib/utils'

export default {
  name: 'CardContent',
  inheritAttrs: false,
  computed: {
    classes() {
      return cn('px-(--card-spacing)', this.$attrs.class)
    },
  },
}
</script>

<template>
  <div
    data-slot="card-content"
    :class="classes"
    v-bind="{ ...$attrs, class: undefined }"
  >
    <slot />
  </div>
</template>