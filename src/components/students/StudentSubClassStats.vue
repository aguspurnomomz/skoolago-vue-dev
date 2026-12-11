<script>
export default {
  name: 'StudentSubClassStats',

  props: {
    stats: { type: Array, default: () => [] },
    loading: { type: Boolean, default: false },
  },

  methods: {
    capacityPercent(st) {
      if (!st.capacity || st.capacity <= 0) return 0
      return Math.min((st.student_count / st.capacity) * 100, 100)
    },

    barColor(st) {
      if (!st.capacity || st.capacity <= 0) return 'bg-gray-300'
      const pct = this.capacityPercent(st)
      if (pct >= 100) return 'bg-red-500'
      if (pct > 80) return 'bg-amber-500'
      return 'bg-green-600'
    },

    isFull(st) {
      return st.capacity > 0 && st.student_count >= st.capacity
    },
  },
}
</script>

<template>
  <div
    v-if="loading"
    class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
  >
    <div
      v-for="i in 4"
      :key="i"
      class="rounded-2xl border border-gray-200 bg-white p-4 animate-pulse"
    >
      <div class="h-3 w-16 bg-gray-200 rounded mb-3"></div>
      <div class="h-5 w-12 bg-gray-200 rounded mb-2"></div>
      <div class="h-3 w-24 bg-gray-200 rounded"></div>
    </div>
  </div>

  <div
    v-else-if="stats.length > 0"
    class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
  >
    <div
      v-for="st in stats"
      :key="st.id"
      class="rounded-2xl border border-gray-200 bg-white p-4 hover:shadow-md transition-shadow"
    >
      <div class="flex items-center justify-between gap-2 mb-2">
        <span class="text-[10px] uppercase tracking-wider text-gray-500 font-semibold truncate">
          {{ st.class_group_name }}
        </span>
        <span
          v-if="isFull(st)"
          class="shrink-0 text-[9px] px-1.5 py-0.5 bg-red-100 text-red-700 rounded font-medium"
        >
          Penuh
        </span>
      </div>
      <div class="flex items-baseline gap-1 mb-2">
        <span class="text-lg font-bold text-gray-800">{{ st.student_count }}</span>
        <span v-if="st.capacity > 0" class="text-xs text-gray-500">/ {{ st.capacity }}</span>
      </div>
      <p class="text-xs font-medium text-gray-800 truncate">{{ st.name }}</p>
      <div
        v-if="st.capacity > 0"
        class="mt-2 h-1 bg-gray-100 rounded-full overflow-hidden"
      >
        <div
          class="h-full rounded-full transition-all"
          :class="barColor(st)"
          :style="{ width: `${capacityPercent(st)}%` }"
        />
      </div>
    </div>
  </div>
</template>