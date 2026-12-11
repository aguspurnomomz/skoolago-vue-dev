<script>
import {
  PencilIcon,
  TrashIcon,
  PowerIcon,
  NoSymbolIcon,
  BookOpenIcon,
  ArrowPathIcon,
} from '@heroicons/vue/24/outline'

export default {
  name: 'SubjectTable',

  components: {
    PencilIcon,
    TrashIcon,
    PowerIcon,
    NoSymbolIcon,
    BookOpenIcon,
    ArrowPathIcon,
  },

  props: {
    subjects: { type: Array, default: () => [] },
    totalCount: { type: Number, default: 0 },
    startIndex: { type: Number, default: 0 },
    loading: { type: Boolean, default: false },
    isSearching: { type: Boolean, default: false },
  },

  emits: ['edit', 'toggle-active', 'delete'],

  methods: {
    categoryBadge(category) {
      const map = {
        wajib: { cls: 'bg-blue-50 text-blue-700', label: 'Wajib' },
        mulok: { cls: 'bg-amber-50 text-amber-700', label: 'Mulok' },
        pilihan: { cls: 'bg-purple-50 text-purple-700', label: 'Pilihan' },
      }
      return map[category] || { cls: 'bg-gray-100 text-gray-600', label: category || '-' }
    },
    teacherCountOf(s) {
      return Number(s.teacher_count) || 0
    },
  },
}
</script>

<template>
  <div v-if="loading" class="text-center text-xs text-gray-500 py-8">
    <ArrowPathIcon class="w-6 h-6 animate-spin mx-auto mb-2 text-green-600" />
    Memuat data mapel...
  </div>

  <div v-else-if="subjects.length === 0" class="text-center py-12 text-gray-500 text-xs">
    <BookOpenIcon class="w-8 h-8 mx-auto mb-3 opacity-50" />
    <p class="font-semibold text-gray-800 mb-1">
      {{ totalCount === 0 ? 'Belum Ada Mapel' : 'Tidak Ada Hasil' }}
    </p>
    <p>
      {{ totalCount === 0
        ? 'Klik "Tambah Mapel" untuk menambahkan mata pelajaran pertama.'
        : 'Coba ubah kata kunci pencarian atau filter.' }}
    </p>
  </div>

  <div v-else class="overflow-x-auto">
    <table class="w-full text-left border-collapse text-sm">
      <thead>
        <tr class="border-b border-gray-200 bg-gray-50 text-xs text-gray-500 uppercase tracking-wider">
          <th class="py-3 px-4">No</th>
          <th class="py-3 px-4">Nama Mapel</th>
          <th class="py-3 px-4">Kode</th>
          <th class="py-3 px-4">Kategori</th>
          <th class="py-3 px-4">Guru Pengampu</th>
          <th class="py-3 px-4">Status</th>
          <th class="py-3 px-4 text-right">Aksi</th>
        </tr>
      </thead>
      <tbody class="divide-y divide-gray-200">
        <tr v-for="(s, idx) in subjects" :key="s.id" class="hover:bg-gray-50">
          <td class="py-3 px-4 text-gray-500">{{ startIndex + idx + 1 }}</td>
          <td class="py-3 px-4">
            <div class="font-semibold text-gray-800">{{ s.name }}</div>
            <div v-if="s.description" class="text-[11px] text-gray-500 truncate max-w-xs mt-0.5">
              {{ s.description }}
            </div>
          </td>
          <td class="py-3 px-4 text-xs font-mono">{{ s.code || '-' }}</td>
          <td class="py-3 px-4">
            <span
              class="inline-flex items-center rounded-md px-2 py-1 text-xs font-medium"
              :class="categoryBadge(s.category).cls"
            >
              {{ categoryBadge(s.category).label }}
            </span>
          </td>
          <td class="py-3 px-4">
            <span class="inline-flex items-center rounded-md bg-blue-50 px-2 py-1 text-xs font-medium text-blue-700">
              {{ teacherCountOf(s) }} guru
            </span>
          </td>
          <td class="py-3 px-4">
            <span
              v-if="s.is_active"
              class="inline-flex items-center rounded-md bg-emerald-50 px-2 py-1 text-xs font-medium text-emerald-700"
            >
              Aktif
            </span>
            <span
              v-else
              class="inline-flex items-center rounded-md bg-gray-100 px-2 py-1 text-xs font-medium text-gray-600"
            >
              Nonaktif
            </span>
          </td>
          <td class="py-3 px-4 text-right">
            <div class="flex items-center justify-end gap-1">
              <button
                @click="$emit('edit', s)"
                class="inline-flex h-8 w-8 items-center justify-center rounded-lg text-amber-500 hover:bg-amber-50 transition-colors"
                title="Edit"
                aria-label="Edit"
              >
                <PencilIcon class="w-4 h-4" />
              </button>
              <button
                @click="$emit('toggle-active', s)"
                :class="[
                  'inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors',
                  s.is_active
                    ? 'text-gray-500 hover:bg-gray-100'
                    : 'text-emerald-500 hover:bg-emerald-50',
                ]"
                :title="s.is_active ? 'Nonaktifkan' : 'Aktifkan'"
                :aria-label="s.is_active ? 'Nonaktifkan' : 'Aktifkan'"
              >
                <NoSymbolIcon v-if="s.is_active" class="w-4 h-4" />
                <PowerIcon v-else class="w-4 h-4" />
              </button>
              <button
                @click="$emit('delete', s)"
                :disabled="teacherCountOf(s) > 0"
                :title="teacherCountOf(s) > 0 ? `Tidak bisa hapus: diampu ${teacherCountOf(s)} guru` : 'Hapus'"
                :aria-label="teacherCountOf(s) > 0 ? 'Tidak bisa hapus' : 'Hapus'"
                class="inline-flex h-8 w-8 items-center justify-center rounded-lg text-red-500 hover:bg-red-50 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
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