<script>
import { BookOpenIcon } from '@heroicons/vue/24/outline'

export default {
  name: 'EbookCover',

  components: {
    BookOpenIcon,
  },

  props: {
    src: { type: String, default: '' },
    alt: { type: String, default: '' },
  },

  data() {
    return {
      failed: false,
    }
  },

  computed: {
    hasSrc() {
      return Boolean((this.src || '').trim()) && !this.failed
    },
  },

  watch: {
    src() {
      // Reset error state kalau src berubah (mis. pagination / filter)
      this.failed = false
    },
  },

  methods: {
    onImageError() {
      this.failed = true
    },
  },
}
</script>

<template>
  <div class="relative aspect-[3/4] w-full overflow-hidden rounded-md bg-gradient-to-br from-slate-100 to-slate-200 shadow-lg ring-1 ring-black/5">
    <img
      v-if="hasSrc"
      :src="src"
      :alt="alt"
      loading="lazy"
      decoding="async"
      referrerpolicy="no-referrer"
      class="h-full w-full object-cover"
      @error="onImageError"
    />
    <div v-else class="flex h-full w-full flex-col items-center justify-center gap-2 px-4 text-center">
      <BookOpenIcon class="h-10 w-10 text-slate-400" />
      <span class="text-xs font-medium text-slate-500">Cover tidak tersedia</span>
    </div>
  </div>
</template>