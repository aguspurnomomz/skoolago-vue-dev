<script>
import { useAuthStore } from '@/stores/auth'
import {
  listExamRooms,
  getStudentsPlacement,
  assignStudentsToRoom,
  autoAssignRooms,
  removeStudentFromRoom,
} from '@/services/examRoomService'

export default {
  name: 'ExamRoomPlacementPage',

  setup() {
    const auth = useAuthStore()
    return { auth }
  },

  data() {
    return {
      rooms: [],
      unassigned: [],
      assigned: [],
      loading: true,
      activeStudent: null,
      processing: false,
      dragOverRoomId: null,
    }
  },

  computed: {
    scheduleId() {
      return this.$route.params.scheduleId
    },
    token() {
      return this.auth.token
    },
    assignedByRoom() {
      const map = {}
      this.rooms.forEach((r) => (map[r.id] = []))
      this.assigned.forEach((a) => {
        if (map[a.room_id]) map[a.room_id].push(a)
      })
      return map
    },
  },

  mounted() {
    if (this.token && this.scheduleId) this.fetchAll()
  },

  methods: {
    async fetchAll() {
      this.loading = true
      try {
        const [roomsData, placement] = await Promise.all([
          listExamRooms(this.token),
          getStudentsPlacement(this.token, this.scheduleId),
        ])
        this.rooms = roomsData.filter((r) => r.is_active)
        this.unassigned = placement.unassigned_students
        this.assigned = placement.assigned_students
      } catch (e) {
        alert(e.response?.data?.error || 'Gagal memuat data')
      } finally {
        this.loading = false
      }
    },

    // ============ Drag handlers ============
    onDragStart(student) {
      this.activeStudent = student
    },
    onDragEnd() {
      this.activeStudent = null
      this.dragOverRoomId = null
    },
    onDragOver(room) {
      this.dragOverRoomId = room.id
    },
    async onDrop(room) {
      this.dragOverRoomId = null
      if (!this.activeStudent) return
      const student = this.activeStudent
      this.activeStudent = null

      const currentInRoom = this.assignedByRoom[room.id] || []
      if (currentInRoom.length >= room.capacity) {
        alert(`Ruangan ${room.room_name} sudah penuh (${room.capacity} siswa).`)
        return
      }

      this.processing = true
      try {
        await assignStudentsToRoom(this.token, this.scheduleId, room.id, [student.id])
        await this.fetchAll()
      } catch (err) {
        alert(err.response?.data?.error || 'Gagal menempatkan siswa')
      } finally {
        this.processing = false
      }
    },

    // ============ Auto assign ============
    async handleAutoAssign() {
      if (this.unassigned.length === 0) {
        alert('Tidak ada siswa yang belum ditempatkan.')
        return
      }
      const totalCapacity = this.rooms.reduce((sum, r) => sum + r.capacity, 0)
      const totalFilled = this.assigned.length

      if (this.unassigned.length + totalFilled > totalCapacity) {
        alert(
          `Kapasitas tidak cukup. Total ruangan: ${totalCapacity}, siswa total: ${
            this.unassigned.length + totalFilled
          }`
        )
        return
      }

      if (
        !confirm(
          `Distribusikan ${this.unassigned.length} siswa ke ${this.rooms.length} ruangan secara otomatis?`
        )
      )
        return

      this.processing = true
      try {
        const res = await autoAssignRooms(this.token, this.scheduleId)
        alert(res.message)
        await this.fetchAll()
      } catch (err) {
        alert(err.response?.data?.error || 'Gagal auto-assign')
      } finally {
        this.processing = false
      }
    },

    // ============ Remove from room ============
    async handleRemoveFromRoom(roomId, studentId) {
      if (!confirm('Keluarkan siswa ini dari ruangan?')) return
      this.processing = true
      try {
        await removeStudentFromRoom(this.token, this.scheduleId, roomId, studentId)
        await this.fetchAll()
      } catch (err) {
        alert(err.response?.data?.error || 'Gagal mengeluarkan siswa')
      } finally {
        this.processing = false
      }
    },

    goBack() {
      this.$router.go(-1)
    },
  },
}
</script>

<template>
  <div v-if="loading" class="p-6 text-center text-tp-muted">Memuat...</div>

  <div v-else class="p-6">
    <!-- Header -->
    <div class="mb-6 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
      <div>
        <h1 class="text-2xl font-bold text-tp-text">Penempatan Ruangan Ujian</h1>
        <p class="text-sm text-tp-muted">
          Tarik siswa ke ruangan atau gunakan tombol auto-assign.
        </p>
      </div>
      <div class="flex gap-2">
        <button
          type="button"
          @click="goBack"
          class="rounded-xl border border-tp-border px-4 py-2 text-sm font-semibold hover:bg-gray-50"
        >
          ← Kembali
        </button>
        <button
          type="button"
          @click="handleAutoAssign"
          :disabled="processing"
          class="rounded-xl bg-tp-green px-4 py-2 text-sm font-semibold text-white hover:bg-tp-green-hover disabled:opacity-50"
        >
          ⚡ Auto Assign
        </button>
      </div>
    </div>

    <!-- Body -->
    <div class="grid grid-cols-1 gap-6 lg:grid-cols-4">
      <!-- Kolom siswa belum ditempatkan -->
      <div class="lg:col-span-1">
        <div class="sticky top-4 rounded-2xl border border-tp-border bg-white p-4">
          <h2 class="mb-3 text-sm font-bold text-tp-text">
            Siswa Belum Ditempatkan
            <span class="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-700">
              {{ unassigned.length }}
            </span>
          </h2>

          <div class="max-h-[70vh] space-y-2 overflow-y-auto pr-1">
            <p
              v-if="unassigned.length === 0"
              class="text-center text-xs italic text-tp-muted"
            >
              Semua siswa sudah ditempatkan ✓
            </p>

            <div
              v-for="student in unassigned"
              :key="student.id"
              draggable="true"
              @dragstart="onDragStart(student)"
              @dragend="onDragEnd"
              class="cursor-grab rounded-lg border border-tp-border bg-white p-3 text-xs shadow-sm transition hover:border-tp-green hover:shadow"
              :class="activeStudent?.id === student.id ? 'opacity-40' : ''"
            >
              <p class="font-semibold text-tp-text">{{ student.full_name }}</p>
              <p class="text-tp-muted">NISN: {{ student.nisn || '-' }}</p>
              <p class="text-tp-muted">
                {{ student.class_name }} {{ student.sub_class_name ? '• ' + student.sub_class_name : '' }}
              </p>
            </div>
          </div>
        </div>
      </div>

      <!-- Kolom ruangan -->
      <div class="lg:col-span-3">
        <div
          v-if="rooms.length === 0"
          class="rounded-2xl border border-tp-border bg-white p-8 text-center text-tp-muted"
        >
          Belum ada ruangan aktif. Buat ruangan terlebih dahulu di menu
          <strong>Ruangan Ujian</strong>.
        </div>

        <div v-else class="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div
            v-for="room in rooms"
            :key="room.id"
            @dragover.prevent="onDragOver(room)"
            @dragleave="dragOverRoomId = null"
            @drop.prevent="onDrop(room)"
            class="rounded-2xl border-2 bg-white p-4 transition"
            :class="[
              dragOverRoomId === room.id ? 'border-tp-green bg-green-50' : 'border-tp-border',
              (assignedByRoom[room.id]?.length || 0) >= room.capacity
                ? 'border-red-300 bg-red-50/30'
                : '',
            ]"
          >
            <div class="mb-3 flex items-center justify-between">
              <div>
                <h3 class="font-bold text-tp-text">{{ room.room_name }}</h3>
                <p v-if="room.location_note" class="text-xs text-tp-muted">
                  {{ room.location_note }}
                </p>
              </div>
              <div
                class="rounded-full px-3 py-1 text-xs font-bold"
                :class="
                  (assignedByRoom[room.id]?.length || 0) >= room.capacity
                    ? 'bg-red-100 text-red-600'
                    : (assignedByRoom[room.id]?.length || 0) === 0
                    ? 'bg-gray-100 text-gray-500'
                    : 'bg-tp-green/10 text-tp-green'
                "
              >
                {{ assignedByRoom[room.id]?.length || 0 }} / {{ room.capacity }}
              </div>
            </div>

            <div class="min-h-[100px] space-y-2">
              <p
                v-if="(assignedByRoom[room.id]?.length || 0) === 0"
                class="text-center text-xs italic text-tp-muted"
              >
                Tarik siswa ke sini...
              </p>

              <div
                v-for="s in assignedByRoom[room.id] || []"
                :key="s.assignment_id"
                class="flex items-center justify-between rounded-lg bg-tp-bg/40 px-3 py-2 text-xs"
              >
                <div>
                  <span
                    class="mr-2 rounded bg-tp-green/10 px-1.5 py-0.5 font-mono text-[10px] text-tp-green"
                  >
                    {{ s.seat_number || '-' }}
                  </span>
                  <span class="font-semibold text-tp-text">{{ s.full_name }}</span>
                  <span class="ml-1 text-tp-muted">({{ s.nisn }})</span>
                </div>
                <button
                  type="button"
                  @click="handleRemoveFromRoom(room.id, s.student_id)"
                  class="ml-2 rounded px-1 text-red-500 hover:bg-red-50"
                  title="Keluarkan"
                >
                  ✕
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>