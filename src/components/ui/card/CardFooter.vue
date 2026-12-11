<script>
import { cn } from '@/lib/utils'

export default {
  name: 'CardFooter',
  inheritAttrs: false,
  computed: {
    classes() {
      return cn(
        'flex items-center rounded-b-xl border-t bg-muted/50 p-(--card-spacing)',
        this.$attrs.class
      )
    },
  },
}
</script>

<template>
  <div
    data-slot="card-footer"
    :class="classes"
    v-bind="{ ...$attrs, class: undefined }"
  >
    <slot />
  </div>
</template>