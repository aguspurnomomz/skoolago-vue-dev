<script>
import {
  Square3Stack3DIcon,
  TrashIcon,
  UsersIcon,
} from '@heroicons/vue/24/outline'

export default {
  name: 'ClassTable',

  components: {
    Square3Stack3DIcon,
    TrashIcon,
    UsersIcon,
  },

  props: {
    classes: { type: Array, default: () => [] },
    startIndex: { type: Number, default: 0 },
    loading: { type: Boolean, default: false },
  },

  emits: ['manage-sub-classes', 'delete'],
}
</script>

<template>
  <div v-if="loading" class="text-center text-xs text-gray-500 py-8">
    Memuat daftar kelas...
  </div>

  <div v-else-if="classes.length === 0" class="text-center py-12 text-gray-500 text-xs">
    <UsersIcon class="w-8 h-8 mx-auto mb-3 opacity-50" />
    <p class="font-semibold text-gray-800 mb-1">Belum Ada Data Kelas</p>
    <p>Silakan buat master kelas baru.</p>
  </div>

  <div v-else class="overflow-x-auto">
    <table class="w-full min-w-[800px] whitespace-nowrap text-left border-collapse text-sm">
      <thead>
        <tr class="border-b border-gray-200 bg-gray-50 text-xs text-gray-500 uppercase tracking-wider">
          <th class="py-3 px-4">No</th>
          <th class="py-3 px-4">Nama Sekolah</th>
          <th class="py-3 px-4">Kelas</th>
          <th class="py-3 px-4">Tipe Kelas</th>
          <th class="py-3 px-4">Tahun Akademik</th>
          <th class="py-3 px-4 text-right">Aksi</th>
        </tr>
      </thead>
      <tbody class="divide-y divide-gray-200">
        <tr v-for="(cls, index) in classes" :key="cls.id" class="hover:bg-gray-50">
          <td class="py-3 px-4 text-gray-500">{{ startIndex + index + 1 }}</td>
          <td class="py-3 px-4 font-medium text-gray-800">{{ cls.school_name || '-' }}</td>
          <td class="py-3 px-4 font-semibold text-gray-800">{{ cls.name }}</td>
          <td class="py-3 px-4">
            <span class="inline-flex items-center rounded-md bg-emerald-50 px-2 py-1 text-xs font-medium text-emerald-700">
              {{ cls.class_type }}
            </span>
          </td>
          <td class="py-3 px-4">{{ cls.academic_year_name }} - Semester {{ cls.semester }}</td>
          <td class="py-3 px-4 text-right">
            <div class="flex items-center justify-end gap-1">
              <button
                @click="$emit('manage-sub-classes', cls)"
                class="inline-flex h-8 w-8 items-center justify-center rounded-lg text-blue-500 hover:bg-blue-50 transition-colors"
                title="Kelola Sub Kelas"
                aria-label="Kelola Sub Kelas"
              >
                <Square3Stack3DIcon class="w-4 h-4" />
              </button>
              <button
                @click="$emit('delete', cls)"
                class="inline-flex h-8 w-8 items-center justify-center rounded-lg text-red-500 hover:bg-red-50 transition-colors"
                title="Hapus Kelas"
                aria-label="Hapus Kelas"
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