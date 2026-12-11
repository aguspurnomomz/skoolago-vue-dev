<script>
import {
  PencilSquareIcon,
  ShieldCheckIcon,
  BookOpenIcon,
  TrashIcon,
  UsersIcon,
} from '@heroicons/vue/24/outline'

export default {
  name: 'TeacherTable',

  components: {
    PencilSquareIcon,
    ShieldCheckIcon,
    BookOpenIcon,
    TrashIcon,
    UsersIcon,
  },

  props: {
    teachers: { type: Array, default: () => [] },
    totalCount: { type: Number, default: 0 },
    startIndex: { type: Number, default: 0 },
    loading: { type: Boolean, default: false },
    searchQuery: { type: String, default: '' },
  },

  emits: ['edit', 'manage-roles', 'manage-subjects', 'remove'],

  methods: {
    getRoleLabel(roleLabel) {
      return roleLabel || '-'
    },
  },
}
</script>

<template>
  <div v-if="loading" class="text-center text-xs text-gray-500 py-8">
    Memuat data guru...
  </div>

  <div v-else-if="teachers.length === 0" class="text-center py-12 text-gray-500 text-xs">
    <UsersIcon class="w-8 h-8 mx-auto mb-3 opacity-50" />
    <p class="font-semibold text-gray-800 mb-1">
      {{ totalCount === 0 ? 'Belum Ada Guru' : 'Tidak Ada Hasil' }}
    </p>
    <p>
      {{ totalCount === 0 ? 'Klik "Tambah Guru" untuk menambahkan Guru.' : 'Coba ubah kata kunci pencarian.' }}
    </p>
  </div>

  <div v-else class="overflow-x-auto">
    <table class="w-full min-w-[900px] whitespace-nowrap text-left border-collapse text-sm">
      <thead>
        <tr class="border-b border-gray-200 bg-gray-50 text-xs text-gray-500 uppercase tracking-wider">
          <th class="py-3 px-4">No</th>
          <th class="py-3 px-4">Nama</th>
          <th class="py-3 px-4">L/P</th>
          <th class="py-3 px-4">Email</th>
          <th class="py-3 px-4">NIP</th>
          <th class="py-3 px-4">Peran</th>
          <th class="py-3 px-4">Status</th>
          <th class="py-3 px-4 text-right">Aksi</th>
        </tr>
      </thead>
      <tbody class="divide-y divide-gray-200">
        <tr v-for="(t, index) in teachers" :key="t.membership_id" class="hover:bg-gray-50">
          <td class="py-3 px-4 text-gray-500">{{ startIndex + index + 1 }}</td>
          <td class="py-3 px-4 font-semibold text-gray-800">{{ t.nama_guru || '-' }}</td>
          <td class="py-3 px-4">
            <span
              v-if="t.jenis_kelamin === 'L'"
              class="inline-flex items-center justify-center w-6 h-6 rounded-full bg-blue-100 text-blue-700 text-[10px] font-bold"
            >
              L
            </span>
            <span
              v-else-if="t.jenis_kelamin === 'P'"
              class="inline-flex items-center justify-center w-6 h-6 rounded-full bg-pink-100 text-pink-700 text-[10px] font-bold"
            >
              P
            </span>
            <span v-else class="text-xs text-gray-400 italic">-</span>
          </td>
          <td class="py-3 px-4 text-xs">{{ t.email || '-' }}</td>
          <td class="py-3 px-4 text-xs font-mono">{{ t.nip_guru || '-' }}</td>
          <td class="py-3 px-4">
            <span class="inline-flex items-center rounded-md bg-blue-50 px-2 py-1 text-xs font-medium text-blue-700">
              {{ getRoleLabel(t.role_label || t.role_in_school) }}
            </span>
          </td>
          <td class="py-3 px-4">
            <span
              v-if="t.is_active"
              class="inline-flex items-center rounded-md bg-emerald-50 px-2 py-1 text-xs font-medium text-emerald-700"
            >
              Aktif
            </span>
            <span v-else class="inline-flex items-center rounded-md bg-gray-100 px-2 py-1 text-xs font-medium text-gray-600">
              Nonaktif
            </span>
          </td>
          <td class="py-3 px-4 text-right">
            <div class="flex items-center justify-end gap-1">
              <button
                @click="$emit('edit', t)"
                class="inline-flex h-8 w-8 items-center justify-center rounded-lg text-blue-500 hover:bg-blue-50 transition-colors"
                title="Edit Data Guru"
                aria-label="Edit Data Guru"
              >
                <PencilSquareIcon class="w-4 h-4" />
              </button>
              <button
                @click="$emit('manage-roles', t)"
                class="inline-flex h-8 w-8 items-center justify-center rounded-lg text-indigo-500 hover:bg-indigo-50 transition-colors"
                title="Atur Peran"
                aria-label="Atur Peran"
              >
                <ShieldCheckIcon class="w-4 h-4" />
              </button>
              <button
                @click="$emit('manage-subjects', t)"
                class="inline-flex h-8 w-8 items-center justify-center rounded-lg text-purple-500 hover:bg-purple-50 transition-colors"
                title="Atur Mapel"
                aria-label="Atur Mapel"
              >
                <BookOpenIcon class="w-4 h-4" />
              </button>
              <button
                v-if="t.is_active"
                @click="$emit('remove', t)"
                class="inline-flex h-8 w-8 items-center justify-center rounded-lg text-red-500 hover:bg-red-50 transition-colors"
                title="Keluarkan dari sekolah"
                aria-label="Keluarkan dari sekolah"
              >
                <TrashIcon class="w-4 h-4" />
              </button>
              <span v-else class="h-8 w-8" aria-hidden="true"></span>
            </div>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>