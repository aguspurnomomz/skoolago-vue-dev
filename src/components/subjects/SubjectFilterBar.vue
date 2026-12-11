<script>
import { MagnifyingGlassIcon } from '@heroicons/vue/24/outline'

export default {
  name: 'SubjectFilterBar',

  components: {
    MagnifyingGlassIcon,
  },

  props: {
    searchQuery: { type: String, default: '' },
    filterCategory: { type: String, default: '' },
    showInactive: { type: Boolean, default: false },
  },

  emits: [
    'update:searchQuery',
    'update:filterCategory',
    'update:showInactive',
  ],

  methods: {
    onSearchInput(e) {
      this.$emit('update:searchQuery', e.target.value)
    },
    onCategoryChange(e) {
      this.$emit('update:filterCategory', e.target.value)
    },
    onToggleInactive(e) {
      this.$emit('update:showInactive', e.target.checked)
    },
  },
}
</script>

<template>
  <div class="flex flex-wrap items-center gap-3 pb-4 border-b border-gray-200">
    <div class="relative flex-1 min-w-[220px] max-w-xs">
      <MagnifyingGlassIcon
        class="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
      />
      <input
        :value="searchQuery"
        @input="onSearchInput"
        type="text"
        placeholder="Cari nama / kode mapel..."
        class="pl-9 pr-3 py-2 rounded-xl border border-gray-200 text-xs outline-none focus:border-green-500 w-full"
      />
    </div>

    <select
      :value="filterCategory"
      @change="onCategoryChange"
      class="px-3 py-2 rounded-xl border border-gray-200 text-xs outline-none focus:border-green-500 bg-white"
    >
      <option value="">Semua Kategori</option>
      <option value="wajib">Wajib</option>
      <option value="mulok">Mulok</option>
      <option value="pilihan">Pilihan</option>
    </select>

    <label class="flex items-center gap-2 text-xs text-gray-500 cursor-pointer select-none">
      <input
        type="checkbox"
        :checked="showInactive"
        @change="onToggleInactive"
        class="rounded"
      />
      Tampilkan yang nonaktif
    </label>
  </div>
</template>