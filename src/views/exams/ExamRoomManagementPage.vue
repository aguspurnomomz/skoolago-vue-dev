<script>
import { useAuthStore } from '@/stores/auth'
import {
  listExamRooms,
  createExamRoom,
  updateExamRoom,
  deleteExamRoom,
} from '@/services/examRoomService'

export default {
  name: 'ExamRoomManagementPage',

  setup() {
    const auth = useAuthStore()
    return { auth }
  },

  data() {
    return {
      rooms: [],
      loading: true,
      showModal: false,
      editingRoom: null,
      form: { room_name: '', location_note: '', capacity: 30 },
    }
  },

  computed: {
    token() {
      return this.auth.token
    },
  },

  mounted() {
    if (this.token) this.fetchRooms()
  },

  methods: {
    async fetchRooms() {
      this.loading = true
      try {
        this.rooms = await listExamRooms(this.token)
      } catch (e) {
        alert(e.response?.data?.error || 'Gagal memuat ruangan')
      } finally {
        this.loading = false
      }
    },

    openCreate() {
      this.editingRoom = null
      this.form = { room_name: '', location_note: '', capacity: 30 }
      this.showModal = true
    },

    openEdit(room) {
      this.editingRoom = room
      this.form = {
        room_name: room.room_name,
        location_note: room.location_note,
        capacity: room.capacity,
      }
      this.showModal = true
    },

    async handleSubmit(e) {
      e.preventDefault()
      try {
        if (this.editingRoom) {
          await updateExamRoom(this.token, this.editingRoom.id, this.form)
        } else {
          await createExamRoom(this.token, this.form)
        }
        this.showModal = false
        await this.fetchRooms()
      } catch (err) {
        alert(err.response?.data?.error || 'Gagal menyimpan ruangan')
      }
    },

    async handleDelete(room) {
      if (!confirm(`Hapus ruangan "${room.room_name}"?`)) return
      try {
        await deleteExamRoom(this.token, room.id)
        await this.fetchRooms()
      } catch (err) {
        alert(err.response?.data?.error || 'Gagal menghapus ruangan')
      }
    },
  },
}
</script>

<template>
  <div class="p-6">
    <div class="mb-6 flex items-center justify-between">
      <div>
        <h1 class="text-2xl font-bold text-tp-text">Manajemen Ruangan Ujian</h1>
        <p class="text-sm text-tp-muted">
          Kelola daftar ruangan yang bisa digunakan untuk ujian sekolah.
        </p>
      </div>
      <button
        type="button"
        @click="openCreate"
        class="rounded-xl bg-tp-green px-4 py-2 text-sm font-semibold text-white hover:bg-tp-green-hover"
      >
        + Tambah Ruangan
      </button>
    </div>

    <div v-if="loading" class="text-center text-tp-muted">Memuat...</div>

    <div
      v-else-if="rooms.length === 0"
      class="rounded-2xl border border-tp-border bg-white p-8 text-center text-tp-muted"
    >
      Belum ada ruangan. Klik "Tambah Ruangan" untuk membuat.
    </div>

    <div v-else class="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
      <div
        v-for="room in rooms"
        :key="room.id"
        class="rounded-2xl border border-tp-border bg-white p-5 shadow-sm"
      >
        <div class="mb-2 flex items-start justify-between">
          <h3 class="font-bold text-tp-text">{{ room.room_name }}</h3>
          <span
            class="rounded-full px-2 py-0.5 text-xs font-semibold"
            :class="room.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'"
          >
            {{ room.is_active ? 'Aktif' : 'Nonaktif' }}
          </span>
        </div>

        <p v-if="room.location_note" class="text-xs text-tp-muted">📍 {{ room.location_note }}</p>
        <p class="mt-1 text-xs text-tp-muted">
          Kapasitas: <strong>{{ room.capacity }}</strong> siswa
        </p>

        <div class="mt-4 flex gap-2">
          <button
            type="button"
            @click="openEdit(room)"
            class="flex-1 rounded-lg border border-tp-border px-3 py-1.5 text-xs font-semibold hover:bg-gray-50"
          >
            Edit
          </button>
          <button
            type="button"
            @click="handleDelete(room)"
            class="rounded-lg bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-100"
          >
            Hapus
          </button>
        </div>
      </div>
    </div>

    <!-- Modal -->
    <div v-if="showModal" class="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4">
      <form
        @submit="handleSubmit"
        class="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
      >
        <h2 class="mb-4 text-lg font-bold">
          {{ editingRoom ? 'Edit Ruangan' : 'Tambah Ruangan Baru' }}
        </h2>

        <div class="space-y-3">
          <div>
            <label class="mb-1 block text-xs font-semibold text-tp-text">Nama Ruangan *</label>
            <input
              v-model="form.room_name"
              required
              placeholder="cth: Lab Komputer 1"
              class="w-full rounded-lg border border-tp-border px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label class="mb-1 block text-xs font-semibold text-tp-text">Lokasi (opsional)</label>
            <input
              v-model="form.location_note"
              placeholder="cth: Lantai 2 Gedung B"
              class="w-full rounded-lg border border-tp-border px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label class="mb-1 block text-xs font-semibold text-tp-text">Kapasitas Siswa *</label>
            <input
              v-model.number="form.capacity"
              required
              type="number"
              min="1"
              class="w-full rounded-lg border border-tp-border px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div class="mt-5 flex justify-end gap-2">
          <button
            type="button"
            @click="showModal = false"
            class="rounded-lg border border-tp-border px-4 py-2 text-sm font-semibold hover:bg-gray-50"
          >
            Batal
          </button>
          <button
            type="submit"
            class="rounded-lg bg-tp-green px-4 py-2 text-sm font-semibold text-white hover:bg-tp-green-hover"
          >
            Simpan
          </button>
        </div>
      </form>
    </div>
  </div>
</template>