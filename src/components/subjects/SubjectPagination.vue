<script>
export default {
  name: 'SubjectPagination',

  props: {
    currentPage: { type: Number, required: true },
    totalPages: { type: Number, required: true },
    totalItems: { type: Number, required: true },
    itemsPerPage: { type: Number, required: true },
    itemLabel: { type: String, default: 'item' },
  },

  emits: ['update:currentPage'],

  computed: {
    startIndex() {
      return (this.currentPage - 1) * this.itemsPerPage
    },
    endIndex() {
      return Math.min(this.startIndex + this.itemsPerPage, this.totalItems)
    },
    visiblePages() {
      const total = this.totalPages
      const current = this.currentPage
      if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1)

      const pages = []
      const left = Math.max(2, current - 1)
      const right = Math.min(total - 1, current + 1)

      pages.push(1)
      if (left > 2) pages.push('...')
      for (let i = left; i <= right; i++) pages.push(i)
      if (right < total - 1) pages.push('...')
      pages.push(total)
      return pages
    },
  },

  methods: {
    goTo(page) {
      if (page === '...' || page < 1 || page > this.totalPages) return
      if (page !== this.currentPage) this.$emit('update:currentPage', page)
    },
  },
}
</script>
<template>
  <div class="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-gray-200 mt-4">
    <p class="text-[11px] text-gray-500">
      Halaman <strong>{{ currentPage }}</strong> dari <strong>{{ totalPages || 1 }}</strong>
      · Menampilkan <strong>{{ totalItems === 0 ? 0 : startIndex + 1 }}</strong>–
      <strong>{{ endIndex }}</strong> dari
      <strong>{{ totalItems }}</strong> {{ itemLabel }}
    </p>

    <div class="flex items-center gap-1">
      <button
        @click="goTo(currentPage - 1)"
        :disabled="currentPage === 1"
        class="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
      >
        ← Prev
      </button>

      <template v-for="(page, idx) in visiblePages" :key="`${page}-${idx}`">
        <span v-if="page === '...'" class="px-2 text-xs text-gray-400 select-none">…</span>
        <button
          v-else
          @click="goTo(page)"
          :class="[
            'min-w-[32px] rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors',
            currentPage === page
              ? 'bg-green-600 text-white'
              : 'border border-gray-200 bg-white text-gray-700 hover:bg-gray-50',
          ]"
        >
          {{ page }}
        </button>
      </template>

      <button
        @click="goTo(currentPage + 1)"
        :disabled="currentPage === totalPages || totalPages === 0"
        class="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
      >
        Next →
      </button>
    </div>
  </div>
</template>