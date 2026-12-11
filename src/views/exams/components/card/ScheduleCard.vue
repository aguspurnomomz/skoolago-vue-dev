<script>
import {
  MapPinIcon,
  UserIcon,
  UsersIcon,
  EllipsisVerticalIcon,
  PencilSquareIcon,
  PlayCircleIcon,
  EyeIcon,
  ChartBarIcon,
  XCircleIcon,
} from '@heroicons/vue/24/outline'

const STATUS_STYLE = {
  scheduled: {
    label: 'Terjadwal',
    bg: 'bg-blue-50',
    text: 'text-blue-700',
    dot: 'bg-blue-500',
  },
  ongoing: {
    label: 'Berlangsung',
    bg: 'bg-emerald-50',
    text: 'text-emerald-700',
    dot: 'bg-emerald-500 animate-pulse',
  },
  completed: {
    label: 'Selesai',
    bg: 'bg-gray-100',
    text: 'text-gray-600',
    dot: 'bg-gray-400',
  },
  cancelled: {
    label: 'Dibatalkan',
    bg: 'bg-rose-50',
    text: 'text-rose-700',
    dot: 'bg-rose-500',
  },
}

function isToday(dateStr) {
  const today = new Date().toISOString().slice(0, 10)
  return dateStr === today
}

function formatDay(dateStr) {
  return new Date(dateStr).toLocaleDateString('id-ID', { weekday: 'short' })
}

function formatDate(dateStr) {
  return new Date(dateStr).toLocaleDateString('id-ID', { day: 'numeric' })
}

function formatMonth(dateStr) {
  return new Date(dateStr).toLocaleDateString('id-ID', {
    month: 'short',
    year: 'numeric',
  })
}

export default {
  name: 'ScheduleCard',

  components: {
    MapPinIcon,
    UserIcon,
    UsersIcon,
    EllipsisVerticalIcon,
    PencilSquareIcon,
    PlayCircleIcon,
    EyeIcon,
    ChartBarIcon,
    XCircleIcon,
  },

  props: {
    schedule: {
      type: Object,
      required: true,
    },
    openMenuId: {
      type: String,
      default: null,
    },
  },

  emits: ['toggle-menu', 'close-menu', 'monitor', 'detail', 'edit', 'grades', 'cancel'],

  computed: {
    cfg() {
      return STATUS_STYLE[this.schedule.status] || STATUS_STYLE.scheduled
    },
    isTodayDate() {
      return isToday(this.schedule.schedule_date)
    },
    progress() {
      const total = this.schedule.total_students || 0
      if (total <= 0) return 0
      return Math.round(((this.schedule.total_submitted || 0) / total) * 100)
    },
    canCancel() {
      return (
        this.schedule.status === 'scheduled' &&
        (this.schedule.total_submitted || 0) === 0
      )
    },
    isMenuOpen() {
      return this.openMenuId === this.schedule.id
    },
  },

  methods: {
    formatDay,
    formatDate,
    formatMonth,

    onMenuClick(event) {
      event.stopPropagation()
      this.$emit('toggle-menu', this.schedule.id)
    },

    emitAction(eventName) {
      this.$emit('close-menu')
      this.$emit(eventName)
    },
  },
}
</script>

<template>
  <div class="rounded-2xl border border-gray-200/80 bg-white p-5 shadow-2xs transition-all hover:border-green-500/35 hover:shadow-sm">
    <div class="flex flex-wrap items-start gap-4">
      <!-- Time column -->
      <div class="w-24 shrink-0">
        <div class="rounded-xl border border-gray-200/60 bg-gray-50/70 p-2.5 text-center">
          <div class="text-[10px] font-bold uppercase tracking-wider text-gray-500">
            {{ formatDay(schedule.schedule_date) }}
          </div>
          <div class="text-lg font-bold text-gray-800">
            {{ formatDate(schedule.schedule_date) }}
          </div>
          <div class="text-[10px] text-gray-500">
            {{ formatMonth(schedule.schedule_date) }}
          </div>
        </div>
        <div class="mt-2 text-center">
          <div class="text-[11px] font-bold text-gray-800">
            {{ schedule.start_time?.slice(0, 5) }}
          </div>
          <div class="text-[10px] text-gray-500">
            s/d {{ schedule.end_time?.slice(0, 5) }}
          </div>
        </div>
      </div>

      <!-- Main content -->
      <div class="min-w-0 flex-1">
        <div class="mb-2 flex flex-wrap items-center gap-2">
          <h3 class="truncate text-base font-bold text-gray-800">
            {{ schedule.exam_title }}
          </h3>
          <span
            class="inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[10px] font-bold uppercase"
            :class="[cfg.bg, cfg.text]"
          >
            <span class="h-1.5 w-1.5 rounded-full" :class="cfg.dot" />
            {{ cfg.label }}
          </span>
          <span
            v-if="
              isTodayDate &&
              schedule.status !== 'completed' &&
              schedule.status !== 'cancelled'
            "
            class="rounded-md bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-700"
          >
            HARI INI
          </span>
        </div>

        <div class="mb-2 flex flex-wrap items-center gap-2">
          <span class="rounded-md bg-green-50 px-2 py-0.5 text-[10px] font-semibold text-green-700">
            {{ schedule.subject }}
          </span>
          <span class="text-[11px] text-gray-400">•</span>
          <span class="text-[11px] text-gray-500">
            {{ schedule.duration_minutes }} menit
          </span>
          <template v-if="schedule.class_sub_group_name">
            <span class="text-[11px] text-gray-400">•</span>
            <span class="text-[11px] font-semibold text-gray-800">
              {{ schedule.class_sub_group_name }}
            </span>
          </template>
        </div>

        <!-- Info grid -->
        <div class="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-gray-500">
          <span v-if="schedule.room" class="inline-flex items-center gap-1">
            <MapPinIcon class="h-3.5 w-3.5" /> {{ schedule.room }}
          </span>
          <span v-if="schedule.supervisor_name" class="inline-flex items-center gap-1">
            <UserIcon class="h-3.5 w-3.5" /> {{ schedule.supervisor_name }}
          </span>
          <span v-if="schedule.access_code" class="inline-flex items-center gap-1 font-mono">
            <span class="text-gray-400">Kode:</span>
            <b class="text-gray-800">{{ schedule.access_code }}</b>
          </span>
        </div>

        <!-- Progress bar -->
        <div class="mb-2 flex items-center gap-3">
          <div class="h-1.5 flex-1 overflow-hidden rounded-full bg-gray-100">
            <div
              class="h-full rounded-full bg-green-600 transition-all"
              :style="{ width: `${progress}%` }"
            />
          </div>
          <span class="text-[10px] font-bold text-gray-500">
            {{ schedule.total_submitted }}/{{ schedule.total_students }} ({{ progress }}%)
          </span>
        </div>

        <div class="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-gray-500">
          <span class="inline-flex items-center gap-1">
            <UsersIcon class="h-3.5 w-3.5" /> {{ schedule.total_students }} siswa
          </span>
          <span v-if="schedule.average_score !== null && schedule.average_score !== undefined" class="inline-flex items-center gap-1">
            <ChartBarIcon class="h-3.5 w-3.5" />
            Rata-rata:
            <b class="text-gray-800">{{ Number(schedule.average_score).toFixed(1) }}</b>
          </span>
          <span
            v-if="
              schedule.highest_score !== null &&
              schedule.highest_score !== undefined &&
              schedule.lowest_score !== null &&
              schedule.lowest_score !== undefined
            "
            class="text-gray-500"
          >
            Tertinggi:
            <b class="text-emerald-600">{{ schedule.highest_score }}</b>
            •
            Terendah:
            <b class="text-rose-600">{{ schedule.lowest_score }}</b>
          </span>
        </div>
      </div>

      <!-- Actions -->
      <div class="flex shrink-0 items-center gap-1.5">
        <button
          v-if="schedule.status === 'ongoing'"
          type="button"
          @click="$emit('monitor')"
          class="inline-flex items-center gap-1.5 rounded-xl bg-green-600 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-green-700"
        >
          <PlayCircleIcon class="h-3.5 w-3.5" /> Monitor
        </button>

        <button
          v-if="schedule.status === 'completed'"
          type="button"
          @click="$emit('grades')"
          class="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-700 transition-colors hover:bg-gray-50"
        >
          <ChartBarIcon class="h-3.5 w-3.5" /> Nilai
        </button>

        <button
          v-if="schedule.status === 'scheduled'"
          type="button"
          @click="$emit('edit')"
          class="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-700 transition-colors hover:bg-gray-50"
        >
          <PencilSquareIcon class="h-3.5 w-3.5" /> Edit
        </button>

        <div class="relative">
          <button
            type="button"
            @click="onMenuClick"
            class="grid h-9 w-9 place-items-center rounded-xl border border-gray-200 bg-white text-gray-500 transition-colors hover:bg-gray-50 hover:text-gray-800"
          >
            <EllipsisVerticalIcon class="h-4 w-4" />
          </button>

          <div
            v-if="isMenuOpen"
            class="absolute right-0 top-full z-20 mt-1 w-48 overflow-hidden rounded-xl border border-gray-200/80 bg-white shadow-lg"
            @click.stop
          >
            <button
              type="button"
              @click="emitAction('detail')"
              class="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left text-xs font-medium text-gray-700 transition-colors hover:bg-gray-50"
            >
              <EyeIcon class="h-4 w-4" />
              Lihat Detail
            </button>

            <button
              type="button"
              @click="emitAction('grades')"
              class="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left text-xs font-medium text-gray-700 transition-colors hover:bg-gray-50"
            >
              <ChartBarIcon class="h-4 w-4" />
              Lihat Nilai
            </button>

            <button
              v-if="schedule.status === 'scheduled'"
              type="button"
              @click="emitAction('edit')"
              class="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left text-xs font-medium text-gray-700 transition-colors hover:bg-gray-50"
            >
              <PencilSquareIcon class="h-4 w-4" />
              Edit Jadwal
            </button>

            <template v-if="canCancel">
              <div class="border-t border-gray-100" />
              <button
                type="button"
                @click="emitAction('cancel')"
                class="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left text-xs font-medium text-rose-600 transition-colors hover:bg-rose-50"
              >
                <XCircleIcon class="h-4 w-4" />
                Batalkan
              </button>
            </template>

            <template v-if="schedule.status === 'ongoing'">
              <div class="border-t border-gray-100" />
              <div class="px-3.5 py-2.5 text-[10px] leading-relaxed text-gray-400">
                ⚠️ Ujian sudah berlangsung.
                <br />
                Gunakan <b>Tutup Sesi</b> di Monitor.
              </div>
            </template>

            <template v-if="schedule.status === 'scheduled' && schedule.total_submitted > 0">
              <div class="border-t border-gray-100" />
              <div class="px-3.5 py-2.5 text-[10px] leading-relaxed text-gray-400">
                ⚠️ Sudah ada siswa submit.
                <br />
                Gunakan <b>Tutup Sesi</b> di Monitor.
              </div>
            </template>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>