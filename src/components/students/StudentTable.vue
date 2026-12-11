<script>
import {
  ArrowsRightLeftIcon,
  PencilSquareIcon,
  TrashIcon,
  UsersIcon,
  ArrowPathIcon,
} from '@heroicons/vue/24/outline'

export default {
  name: 'StudentTable',

  components: {
    ArrowsRightLeftIcon,
    PencilSquareIcon,
    TrashIcon,
    UsersIcon,
    ArrowPathIcon,
  },

  props: {
    students: { type: Array, default: () => [] },
    totalCount: { type: Number, default: 0 },
    startIndex: { type: Number, default: 0 },
    loading: { type: Boolean, default: false },
  },

  emits: ['move', 'edit', 'delete'],
}
</script>

<template>
  <div v-if="loading" class="text-center text-xs text-gray-500 py-8">
    <ArrowPathIcon class="w-6 h-6 animate-spin mx-auto mb-2 text-green-600" />
    Memuat data siswa...
  </div>

  <div v-else-if="students.length === 0" class="text-center py-12 text-gray-500 text-xs">
    <UsersIcon class="w-8 h-8 mx-auto mb-3 opacity-50" />
    <p class="font-semibold text-gray-800 mb-1">
      {{ totalCount === 0 ? 'Belum Ada Siswa' : 'Tidak Ada Data' }}
    </p>
    <p>
      {{ totalCount === 0
        ? 'Klik tombol "Tambah Siswa" untuk mendistribusikan siswa ke sub kelas.'
        : 'Coba ubah kata kunci pencarian atau filter.' }}
    </p>
  </div>

  <div v-else class="overflow-x-auto">
    <table class="w-full min-w-[900px] whitespace-nowrap text-left border-collapse text-sm">
      <thead>
        <tr class="border-b border-gray-200 bg-gray-50 text-xs text-gray-500 uppercase tracking-wider">
          <th class="py-3 px-4">No</th>
          <th class="py-3 px-4">Nama Siswa</th>
          <th class="py-3 px-4">L/P</th>
          <th class="py-3 px-4">NISN</th>
          <th class="py-3 px-4">No. Absen</th>
          <th class="py-3 px-4">Sub Kelas</th>
          <th class="py-3 px-4">Master Kelas</th>
          <th class="py-3 px-4 text-right">Aksi</th>
        </tr>
      </thead>
      <tbody class="divide-y divide-gray-200">
        <tr v-for="(std, index) in students" :key="std.id" class="hover:bg-gray-50">
          <td class="py-3 px-4 text-gray-500">{{ startIndex + index + 1 }}</td>
          <td class="py-3 px-4 font-semibold text-gray-800">{{ std.full_name }}</td>
          <td class="py-3 px-4">
            <span
              v-if="std.jenis_kelamin === 'L'"
              class="inline-flex items-center justify-center w-6 h-6 rounded-full bg-blue-100 text-blue-700 text-[10px] font-bold"
            >
              L
            </span>
            <span
              v-else-if="std.jenis_kelamin === 'P'"
              class="inline-flex items-center justify-center w-6 h-6 rounded-full bg-pink-100 text-pink-700 text-[10px] font-bold"
            >
              P
            </span>
            <span v-else class="text-xs text-gray-400 italic">-</span>
          </td>
          <td class="py-3 px-4 text-xs font-mono">{{ std.nisn || '-' }}</td>
          <td class="py-3 px-4 text-xs">{{ std.student_number || '-' }}</td>
          <td class="py-3 px-4">
            <span
              v-if="std.sub_class_name"
              class="inline-flex items-center rounded-md bg-blue-50 px-2 py-1 text-xs font-medium text-blue-700"
            >
              {{ std.sub_class_name }}
            </span>
            <span v-else class="text-xs text-gray-400 italic">Belum</span>
          </td>
          <td class="py-3 px-4 text-xs text-gray-500">{{ std.class_group_name || '-' }}</td>
          <td class="py-3 px-4 text-right">
            <div class="flex items-center justify-end gap-1">
              <button
                @click="$emit('move', std)"
                class="inline-flex h-8 w-8 items-center justify-center rounded-lg text-blue-500 hover:bg-blue-50 transition-colors"
                title="Pindah Sub Kelas"
                aria-label="Pindah Sub Kelas"
              >
                <ArrowsRightLeftIcon class="w-4 h-4" />
              </button>
              <button
                @click="$emit('edit', std)"
                class="inline-flex h-8 w-8 items-center justify-center rounded-lg text-amber-500 hover:bg-amber-50 transition-colors"
                title="Edit"
                aria-label="Edit"
              >
                <PencilSquareIcon class="w-4 h-4" />
              </button>
              <button
                @click="$emit('delete', std)"
                class="inline-flex h-8 w-8 items-center justify-center rounded-lg text-red-500 hover:bg-red-50 transition-colors"
                title="Hapus"
                aria-label="Hapus"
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