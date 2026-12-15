<script>
import { Square3Stack3DIcon, UsersIcon, TrashIcon } from '@heroicons/vue/24/outline'

export default {
  name: 'SubClassTable',

  components: {
    Square3Stack3DIcon,
    UsersIcon,
    TrashIcon,
  },

  props: {
    subClasses: { type: Array, default: () => [] },
    startIndex: { type: Number, default: 0 },
    loading: { type: Boolean, default: false },
  },

  emits: ['delete'],
}
</script>

<template>
  <div v-if="loading && subClasses.length === 0" class="text-center text-xs text-gray-500 py-8">
    Memuat daftar sub kelas...
  </div>

  <div v-else-if="subClasses.length === 0" class="text-center py-12 text-gray-500 text-xs">
    <Square3Stack3DIcon class="w-8 h-8 mx-auto mb-3 opacity-50" />
    <p class="font-semibold text-gray-800 mb-1">Belum Ada Sub Kelas</p>
    <p>
      Buka tab <strong>Daftar Kelas</strong>, lalu klik ikon
      <Square3Stack3DIcon class="w-3 h-3 inline align-text-bottom" />
      di kolom Aksi untuk mengelola sub kelas.
    </p>
  </div>

  <div v-else class="overflow-x-auto">
    <table class="w-full min-w-[900px] whitespace-nowrap text-left border-collapse text-sm">
      <thead>
        <tr class="border-b border-gray-200 bg-gray-50 text-xs text-gray-500 uppercase tracking-wider">
          <th class="py-3 px-4">No</th>
          <th class="py-3 px-4">Sub Kelas</th>
          <th class="py-3 px-4">Master Kelas</th>
          <th class="py-3 px-4">Tipe</th>
          <th class="py-3 px-4">Tahun Akademik</th>
          <th class="py-3 px-4">Kapasitas</th>
          <th class="py-3 px-4 text-right">Aksi</th>
        </tr>
      </thead>
      <tbody class="divide-y divide-gray-200">
        <tr v-for="(sub, index) in subClasses" :key="sub.id" class="hover:bg-gray-50">
          <td class="py-3 px-4 text-gray-500">{{ startIndex + index + 1 }}</td>
          <td class="py-3 px-4">
            <div class="flex items-center gap-2">
              <span class="font-semibold text-gray-800">{{ sub.name }}</span>
              <span v-if="!sub.is_active" class="text-[10px] px-1.5 py-0.5 bg-red-50 text-red-600 rounded">Nonaktif</span>
            </div>
            <p v-if="sub.notes" class="text-[10px] text-gray-500 italic mt-0.5">"{{ sub.notes }}"</p>
          </td>
          <td class="py-3 px-4 font-medium text-gray-800">{{ sub.class_group_name }}</td>
          <td class="py-3 px-4">
            <span class="inline-flex items-center rounded-md bg-emerald-50 px-2 py-1 text-xs font-medium text-emerald-700">
              {{ sub.class_group_type }}
            </span>
          </td>
          <td class="py-3 px-4 text-xs text-gray-500">{{ sub.academic_year_name }} - Semester {{ sub.semester }}</td>
          <td class="py-3 px-4">
            <span v-if="sub.capacity > 0" class="inline-flex items-center gap-1 text-xs">
              <UsersIcon class="w-3 h-3 text-gray-500" />
              {{ sub.capacity }}
            </span>
            <span v-else class="text-xs text-gray-400">-</span>
          </td>
          <td class="py-3 px-4 text-right">
            <div class="flex items-center justify-end gap-1">
              <button
                @click="$emit('delete', sub)"
                class="inline-flex h-8 w-8 items-center justify-center rounded-lg text-red-500 hover:bg-red-50 transition-colors"
                title="Hapus Sub Kelas"
                aria-label="Hapus Sub Kelas"
              >
                <TrashIcon class="w-4 h-4" />
              </button>
            </div>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>