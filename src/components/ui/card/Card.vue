<script>
import { cn } from '@/lib/utils'

export default {
  name: 'Card',

  inheritAttrs: false,

  props: {
    size: {
      type: String,
      default: 'default',
      validator: (v) => ['default', 'sm'].includes(v),
    },
  },

  computed: {
    classes() {
      return cn(
        'group/card flex flex-col gap-(--card-spacing) overflow-hidden rounded-xl bg-card py-(--card-spacing) text-sm text-card-foreground ring-1 ring-foreground/10 [--card-spacing:--spacing(4)] has-data-[slot=card-footer]:pb-0 has-[>img:first-child]:pt-0 data-[size=sm]:[--card-spacing:--spacing(3)] data-[size=sm]:has-data-[slot=card-footer]:pb-0 *:[img:first-child]:rounded-t-xl *:[img:last-child]:rounded-b-xl',
        this.$attrs.class
      )
    },
  },
}
</script>

<template>
  <div
    data-slot="card"
    :data-size="size"
    :class="classes"
    v-bind="{ ...$attrs, class: undefined }"
  >
    <slot />
  </div>
</template>