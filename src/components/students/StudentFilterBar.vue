<script>
import {
  MagnifyingGlassIcon,
  FunnelIcon,
  ChevronDownIcon,
} from '@heroicons/vue/24/outline'

export default {
  name: 'StudentFilterBar',

  components: {
    MagnifyingGlassIcon,
    FunnelIcon,
    ChevronDownIcon,
  },

  props: {
    searchQuery: { type: String, default: '' },
    filterSubClassId: { type: [String, Number], default: '' },
    subClassOptions: { type: Array, default: () => [] },
  },

  emits: [
    'update:searchQuery',
    'update:filterSubClassId',
    'reset-filter',
  ],

  methods: {
    onSearchInput(e) {
      this.$emit('update:searchQuery', e.target.value)
    },
    onFilterChange(e) {
      this.$emit('update:filterSubClassId', e.target.value)
    },
  },
}
</script>

<template>
  <div class="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2">
    <div class="relative w-full sm:w-56">
      <MagnifyingGlassIcon class="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
      <input
        :value="searchQuery"
        @input="onSearchInput"
        type="text"
        placeholder="Cari nama / NISN..."
        class="w-full pl-9 pr-3 py-2 rounded-xl border border-gray-200 text-xs outline-none focus:border-green-500"
      />
    </div>

    <div class="relative w-full sm:w-auto">
      <FunnelIcon class="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
      <select
        :value="filterSubClassId"
        @change="onFilterChange"
        class="w-full sm:w-auto sm:min-w-[180px] appearance-none cursor-pointer rounded-xl border border-gray-200 bg-white py-2 pl-9 pr-8 text-xs outline-none focus:border-green-500"
      >
        <option value="">Semua Sub Kelas</option>
        <option v-for="sc in subClassOptions" :key="sc.id" :value="sc.id">
          {{ sc.class_group_name }} - {{ sc.name }}
        </option>
      </select>
      <ChevronDownIcon class="w-3.5 h-3.5 absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
    </div>

    <button
      v-if="filterSubClassId"
      @click="$emit('reset-filter')"
      class="text-[10px] font-medium text-green-600 hover:underline self-start sm:self-auto"
    >
      Reset filter
    </button>
  </div>
</template>