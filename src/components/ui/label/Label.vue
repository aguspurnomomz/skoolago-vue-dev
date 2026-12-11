<script>
import { cn } from '@/lib/utils'

export default {
  name: 'Label',
  inheritAttrs: false,
  computed: {
    classes() {
      return cn(
        'flex items-center gap-2 text-sm leading-none font-medium select-none group-data-[disabled=true]:pointer-events-none group-data-[disabled=true]:opacity-50 peer-disabled:cursor-not-allowed peer-disabled:opacity-50',
        this.$attrs.class
      )
    },
  },
}
</script>

<template>
  <label
    data-slot="label"
    :class="classes"
    v-bind="{ ...$attrs, class: undefined }"
  >
    <slot />
  </label>
</template>