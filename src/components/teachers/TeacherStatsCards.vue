<script>
export default {
  name: 'TeacherStatsCards',
  props: {
    total: { type: Number, default: 0 },
    active: { type: Number, default: 0 },
    inactive: { type: Number, default: 0 },
  },
}
</script>

<template>
  <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
    <div class="rounded-2xl border border-gray-200 bg-white p-4">
      <p class="text-[10px] uppercase tracking-wider text-gray-500 font-semibold">Total Guru</p>
      <p class="text-2xl font-bold text-gray-800 mt-1">{{ total }}</p>
    </div>
    <div class="rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
      <p class="text-[10px] uppercase tracking-wider text-emerald-700 font-semibold">Aktif</p>
      <p class="text-2xl font-bold text-emerald-900 mt-1">{{ active }}</p>
    </div>
    <div class="rounded-2xl border border-gray-200 bg-gray-50 p-4">
      <p class="text-[10px] uppercase tracking-wider text-gray-600 font-semibold">Tidak Aktif</p>
      <p class="text-2xl font-bold text-gray-800 mt-1">{{ inactive }}</p>
    </div>
  </div>
</template>