<script>
import { cn } from '@/lib/utils'

export default {
  name: 'CardAction',
  inheritAttrs: false,
  computed: {
    classes() {
      return cn(
        'col-start-2 row-span-2 row-start-1 self-start justify-self-end',
        this.$attrs.class
      )
    },
  },
}
</script>

<template>
  <div
    data-slot="card-action"
    :class="classes"
    v-bind="{ ...$attrs, class: undefined }"
  >
    <slot />
  </div>
</template>