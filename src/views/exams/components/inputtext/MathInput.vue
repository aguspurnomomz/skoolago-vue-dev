<script>
import katex from 'katex'
import 'katex/dist/katex.min.css'

export default {
  name: 'MathInput',

  props: {
    value: {
      type: String,
      default: '',
    },
    placeholder: {
      type: String,
      default: '',
    },
    className: {
      type: String,
      default: '',
    },
  },

  emits: ['change'],

  data() {
    return {
      isFocused: false,
    }
  },

  computed: {
    renderedHtml() {
      if (!this.value) return ''
      const parts = String(this.value).split(/(\$[^$]+\$)/g)
      return parts
        .map((part) => {
          if (part.startsWith('$') && part.endsWith('$') && part.length > 1) {
            try {
              return katex.renderToString(part.slice(1, -1), { throwOnError: false })
            } catch {
              return part
            }
          }
          return part
        })
        .join('')
    },
  },

  methods: {
    handleInput(event) {
      this.$emit('change', event.target.value)
    },

    focusInput() {
      this.isFocused = true
      this.$nextTick(() => {
        this.$refs.inputRef?.focus()
      })
    },
  },
}
</script>

<template>
  <input
    v-if="isFocused || !value"
    ref="inputRef"
    type="text"
    :value="value"
    :placeholder="placeholder"
    :class="className"
    @input="handleInput"
    @focus="isFocused = true"
    @blur="isFocused = false"
  />

  <div
    v-else
    :class="[className, 'flex min-h-[38px] cursor-text items-center bg-gray-50/70 px-3']"
    title="Klik untuk mengedit"
    @click="focusInput"
  >
    <div
      class="pointer-events-none w-full truncate text-sm text-gray-800"
      v-html="renderedHtml"
    />
  </div>
</template>