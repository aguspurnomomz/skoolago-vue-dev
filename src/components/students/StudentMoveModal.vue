<script>
import { Teleport } from 'vue'
import {
  ArrowsRightLeftIcon,
  XMarkIcon,
  XCircleIcon,
  ArrowPathIcon,
} from '@heroicons/vue/24/outline'
import api from '@/lib/api'

export default {
  name: 'StudentMoveModal',

  components: {
    Teleport,
    ArrowsRightLeftIcon,
    XMarkIcon,
    XCircleIcon,
    ArrowPathIcon,
  },

  props: {
    open: { type: Boolean, default: false },
    student: { type: Object, default: null },
    subClassOptions: { type: Array, default: () => [] },
    statsMap: { type: Object, default: () => ({}) },
  },

  emits: ['close', 'moved'],

  data() {
    return {
      targetSubClassId: '',
      submitting: false,
      error: '',
    }
  },

  computed: {
    targetOptions() {
      return this.subClassOptions.filter(
        (sc) => sc.id !== this.student?.class_sub_group_id
      )
    },
  },

  watch: {
    open(isOpen) {
      if (isOpen) {
        this.targetSubClassId = ''
        this.error = ''
        this.submitting = false
      }
    },
  },

  methods: {
    getStudentCount(subClassId) {
      return Number(this.statsMap?.[subClassId]?.student_count) || 0
    },

    isSubClassFull(sc) {
      const count = this.getStudentCount(sc.id)
      return sc.capacity > 0 && count >= sc.capacity
    },

    getSubClassLabel(sc) {
      const count = this.getStudentCount(sc.id)
      const isFull = this.isSubClassFull(sc)
      const capacityText = sc.capacity > 0 ? ` (${count}/${sc.capacity})` : ''
      return `${sc.class_group_name} - ${sc.name}${capacityText}${isFull ? ' - PENUH' : ''}`
    },

    handleClose() {
      if (this.submitting) return
      this.$emit('close')
    },

    async handleSubmit() {
      if (!this.student || !this.targetSubClassId) return

      if (this.targetSubClassId === this.student.class_sub_group_id) {
        this.error = 'Sub kelas tujuan sama dengan sub kelas saat ini.'
        return
      }

      this.submitting = true
      this.error = ''

      try {
        await api.put(`/api/school-admin/students/${this.student.id}`, {
          class_sub_group_id: this.targetSubClassId,
        })

        this.$emit('moved', {
          message: `${this.student.full_name} berhasil dipindahkan!`,
        })
        this.$emit('close')
      } catch (err) {
        this.error =
          'Gagal memindahkan murid: ' +
          (err.response?.data?.error || err.message || 'Unknown error')
      } finally {
        this.submitting = false
      }
    },
  },
}
</script>

<template>
  <Teleport to="body">
    <div
      v-if="open && student"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      @click.self="handleClose"
      role="dialog"
      aria-modal="true"
      aria-labelledby="move-modal-title"
    >
      <div class="flex w-full max-w-md max-h-[90vh] flex-col overflow-hidden rounded-2xl bg-white shadow-xl">
        <div class="flex shrink-0 items-center justify-between border-b border-gray-200 px-6 py-4">
          <div>
            <h3 id="move-modal-title" class="text-sm font-bold text-gray-800 flex items-center gap-2">
              <ArrowsRightLeftIcon class="w-4 h-4 text-blue-500" />
              Pindah Sub Kelas
            </h3>
            <p class="text-[11px] text-gray-500 mt-0.5">{{ student.full_name }}</p>
          </div>
          <button
            type="button"
            @click="handleClose"
            :disabled="submitting"
            class="text-gray-400 hover:text-gray-600 disabled:opacity-40"
            aria-label="Tutup"
          >
            <XMarkIcon class="w-5 h-5" />
          </button>
        </div>

        <form @submit.prevent="handleSubmit" class="flex min-h-0 flex-1 flex-col" novalidate>
          <div class="flex-1 space-y-4 overflow-y-auto px-6 py-5">
            <div v-if="error" class="rounded-xl border border-red-200 bg-red-50 p-3 flex items-start gap-2">
              <XCircleIcon class="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
              <span class="text-[11px] text-red-800 font-medium">{{ error }}</span>
            </div>

            <div class="rounded-xl border border-gray-200 bg-gray-50 p-3">
              <p class="text-[10px] text-gray-500 mb-1">Sub kelas saat ini</p>
              <p class="text-xs font-semibold text-gray-800">
                {{ student.sub_class_name || 'Belum ditentukan' }}
              </p>
            </div>

            <div>
              <label for="move-target" class="block text-xs font-semibold text-gray-600 mb-1">
                Pindah ke Sub Kelas *
              </label>
              <select
                id="move-target"
                v-model="targetSubClassId"
                class="w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-green-500"
                required
              >
                <option value="">-- Pilih Sub Kelas Tujuan --</option>
                <option
                  v-for="sc in targetOptions"
                  :key="sc.id"
                  :value="sc.id"
                  :disabled="isSubClassFull(sc)"
                >
                  {{ getSubClassLabel(sc) }}
                </option>
              </select>
            </div>
          </div>

          <div class="flex shrink-0 justify-end gap-3 border-t border-gray-200 bg-white px-6 py-4">
            <button
              type="button"
              @click="handleClose"
              :disabled="submitting"
              class="rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-xs font-semibold text-gray-600 hover:bg-gray-50 disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="submit"
              :disabled="submitting || !targetSubClassId"
              class="inline-flex items-center gap-2 rounded-xl bg-blue-500 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-600 disabled:opacity-50"
            >
              <ArrowPathIcon v-if="submitting" class="w-4 h-4 animate-spin" />
              {{ submitting ? 'Memindahkan...' : 'Pindahkan' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </Teleport>
</template>