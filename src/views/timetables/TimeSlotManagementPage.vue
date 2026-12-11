<script setup>
import { ref, computed, onMounted } from 'vue'
import api from '@/lib/api'
import {
  ClockIcon,
  PlusIcon,
  TrashIcon,
  ExclamationCircleIcon,
  ArrowPathIcon,
  SparklesIcon,
  XMarkIcon,
  PencilIcon,
  CalendarDaysIcon,
  ArrowPathRoundedSquareIcon,
  ComputerDesktopIcon
} from '@heroicons/vue/24/outline'

const DAY_LABELS = {
  1: 'Senin', 2: 'Selasa', 3: 'Rabu', 4: 'Kamis',
  5: 'Jumat', 6: 'Sabtu', 7: 'Minggu',
}

// --- State ---
const timeSlots = ref([])
const loading = ref(true)
const error = ref(null)

// Modal Manual
const showModal = ref(false)
const editingSlot = ref(null)
const form = ref({ period_number: 1, start_time: '07:00', end_time: '07:35', is_break: false })
const saving = ref(false)

// Modal Auto Generate
const showGenerate = ref(false)
const genForm = ref({ start_time: '07:00', jp_duration: 35, total_jp: 8, break_after_jp: 4, break_duration: 30 })
const generating = ref(false)

// Override
const overrides = ref([])
const loadingOverrides = ref(false)
const showOverrideModal = ref(false)
const editingOverride = ref(null)
const overrideForm = ref({ day_of_week: 5, period_number: 1, start_time: '', end_time: '', is_break: false, notes: '' })
const savingOverride = ref(false)

// Delete
const deleteTarget = ref(null)
const deleting = ref(false)
const deleteOverrideTarget = ref(null)
const deletingOverride = ref(false)

// --- Fetch ---
const fetchData = async () => {
  loading.value = true
  try {
    const res = await api.get('/api/school-admin/time-slots')
    timeSlots.value = res.data.time_slots || []
  } catch (err) {
    error.value = err.response?.data?.error || 'Gagal memuat data jam'
  } finally {
    loading.value = false
  }
}

const fetchOverrides = async () => {
  loadingOverrides.value = true
  try {
    const res = await api.get('/api/school-admin/time-slot-overrides')
    overrides.value = res.data.overrides || []
  } catch (err) {
    console.error('Gagal memuat override:', err)
  } finally {
    loadingOverrides.value = false
  }
}

onMounted(() => {
  fetchData()
  fetchOverrides()
})

// --- CRUD Manual ---
const openCreateManual = () => {
  const nextNum = timeSlots.value.length > 0 ? Math.max(...timeSlots.value.map((s) => s.period_number)) + 1 : 1
  editingSlot.value = null
  form.value = { period_number: nextNum, start_time: '', end_time: '', is_break: false }
  showModal.value = true
}

const openEdit = (slot) => {
  editingSlot.value = slot
  form.value = {
    period_number: slot.period_number,
    start_time: slot.start_time,
    end_time: slot.end_time,
    is_break: slot.is_break,
  }
  showModal.value = true
}

const handleSave = async () => {
  if (!form.value.start_time || !form.value.end_time) return alert('Jam mulai dan selesai wajib diisi')
  if (form.value.end_time <= form.value.start_time) return alert('Jam selesai harus lebih besar dari jam mulai')

  saving.value = true
  try {
    if (editingSlot.value) {
      await api.put(`/api/school-admin/time-slots/${editingSlot.value.id}`, form.value)
    } else {
      await api.post('/api/school-admin/time-slots', form.value)
    }
    showModal.value = false
    fetchData()
  } catch (err) {
    alert(err.response?.data?.error || 'Gagal menyimpan jam')
  } finally {
    saving.value = false
  }
}

const handleDelete = async () => {
  if (!deleteTarget.value) return
  deleting.value = true
  try {
    await api.delete(`/api/school-admin/time-slots/${deleteTarget.value.id}`)
    deleteTarget.value = null
    fetchData()
    fetchOverrides()
  } catch (err) {
    alert(err.response?.data?.error || 'Gagal menghapus')
  } finally {
    deleting.value = false
  }
}

// --- Auto Generate ---
const handleAutoGenerate = async () => {
  if (timeSlots.value.length > 0) {
    if (!confirm('Generate otomatis akan MENGHAPUS semua jadwal jam default yang sudah ada. Lanjutkan?')) return
  }
  generating.value = true
  try {
    for (const slot of timeSlots.value) {
      await api.delete(`/api/school-admin/time-slots/${slot.id}`)
    }

    let currentTime = new Date(`1970-01-01T${genForm.value.start_time}:00`)
    let currentPeriod = 1

    for (let i = 1; i <= genForm.value.total_jp; i++) {
      const start = currentTime.toTimeString().slice(0, 5)
      currentTime.setMinutes(currentTime.getMinutes() + genForm.value.jp_duration)
      const end = currentTime.toTimeString().slice(0, 5)

      await api.post('/api/school-admin/time-slots', {
        period_number: currentPeriod, start_time: start, end_time: end, is_break: false,
      })

      currentPeriod++

      if (i === genForm.value.break_after_jp) {
        const bStart = currentTime.toTimeString().slice(0, 5)
        currentTime.setMinutes(currentTime.getMinutes() + genForm.value.break_duration)
        const bEnd = currentTime.toTimeString().slice(0, 5)

        await api.post('/api/school-admin/time-slots', {
          period_number: currentPeriod, start_time: bStart, end_time: bEnd, is_break: true,
        })
        currentPeriod++
      }
    }
    showGenerate.value = false
    fetchData()
  } catch (err) {
    alert(err.response?.data?.error || 'Gagal generate otomatis')
  } finally {
    generating.value = false
  }
}

// --- Override ---
const openCreateOverride = () => {
  const firstSlot = timeSlots.value[0]
  editingOverride.value = null
  overrideForm.value = {
    day_of_week: 5,
    period_number: firstSlot?.period_number ?? 1,
    start_time: firstSlot?.start_time ?? '',
    end_time: firstSlot?.end_time ?? '',
    is_break: firstSlot?.is_break ?? false,
    notes: '',
  }
  showOverrideModal.value = true
}

const openEditOverride = (o) => {
  editingOverride.value = o
  overrideForm.value = {
    day_of_week: o.day_of_week,
    period_number: o.period_number,
    start_time: o.start_time,
    end_time: o.end_time,
    is_break: o.is_break,
    notes: o.notes ?? '',
  }
  showOverrideModal.value = true
}

const handleOverridePeriodChange = (periodNumber) => {
  const def = timeSlots.value.find((s) => s.period_number === periodNumber)
  if (def) {
    overrideForm.value.start_time = def.start_time
    overrideForm.value.end_time = def.end_time
    overrideForm.value.is_break = def.is_break
  }
  overrideForm.value.period_number = periodNumber
}

const handleSaveOverride = async () => {
  if (!overrideForm.value.start_time || !overrideForm.value.end_time) return alert('Jam mulai dan selesai wajib diisi')
  if (overrideForm.value.end_time <= overrideForm.value.start_time) return alert('Jam selesai harus lebih besar dari jam mulai')

  const duplicate = overrides.value.find(
    (o) => o.day_of_week === overrideForm.value.day_of_week &&
           o.period_number === overrideForm.value.period_number &&
           o.id !== editingOverride.value?.id
  )
  if (duplicate) {
    return alert(`Override untuk ${DAY_LABELS[overrideForm.value.day_of_week]} JP ${overrideForm.value.period_number} sudah ada.`)
  }

  savingOverride.value = true
  try {
    if (editingOverride.value) {
      await api.put(`/api/school-admin/time-slot-overrides/${editingOverride.value.id}`, overrideForm.value)
    } else {
      await api.post('/api/school-admin/time-slot-overrides', overrideForm.value)
    }
    showOverrideModal.value = false
    fetchOverrides()
  } catch (err) {
    alert(err.response?.data?.error || 'Gagal menyimpan override')
  } finally {
    savingOverride.value = false
  }
}

const handleDeleteOverride = async () => {
  if (!deleteOverrideTarget.value) return
  deletingOverride.value = true
  try {
    await api.delete(`/api/school-admin/time-slot-overrides/${deleteOverrideTarget.value.id}`)
    deleteOverrideTarget.value = null
    fetchOverrides()
  } catch (err) {
    alert(err.response?.data?.error || 'Gagal menghapus override')
  } finally {
    deletingOverride.value = false
  }
}

// Group overrides by day
const overridesByDay = computed(() => {
  const map = {}
  
  for (const o of overrides.value) {
    const dayArr = map[o.day_of_week] || []
    dayArr.push(o)
    map[o.day_of_week] = dayArr
  }
  
  for (const day of Object.keys(map)) {
    const dayArr = map[Number(day)]
    if (dayArr) {
      dayArr.sort((a, b) => a.period_number - b.period_number)
    }
  }
  return map
})
</script>

<template>
  <div class="flex flex-col gap-6">
    <!-- Header -->
    <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 class="flex items-center gap-2 text-xl font-bold text-gray-800 sm:text-2xl">
          <ClockIcon class="w-6 h-6 text-green-600" />
          Pengaturan Jam Pelajaran
        </h1>
        <p class="mt-1 text-sm text-gray-500">Tentukan durasi setiap Jam Pelajaran (JP) agar tampil di jadwal.</p>
      </div>
      <div class="flex flex-wrap gap-2">
        <button @click="openCreateOverride" :disabled="timeSlots.length === 0" class="inline-flex items-center gap-2 rounded-xl border border-amber-500 bg-white px-4 py-2.5 text-sm font-semibold text-amber-600 hover:bg-amber-50 disabled:opacity-50 disabled:cursor-not-allowed">
          <CalendarDaysIcon class="w-5 h-5" /> Override per Hari
        </button>
        <button @click="showGenerate = true" class="inline-flex items-center gap-2 rounded-xl border border-green-600 bg-white px-4 py-2.5 text-sm font-semibold text-green-600 hover:bg-green-50">
          <SparklesIcon class="w-5 h-5" /> Generate Otomatis
        </button>
        <button @click="openCreateManual" class="inline-flex items-center gap-2 rounded-xl bg-green-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-green-700">
          <PlusIcon class="w-5 h-5" /> Tambah Manual
        </button>
      </div>
    </div>

    <!-- Error -->
    <div v-if="error" class="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
      <ExclamationCircleIcon class="w-5 h-5 shrink-0" />
      <span>{{ error }}</span>
    </div>

    <!-- Loading -->
    <div v-if="loading" class="flex items-center justify-center rounded-2xl border border-gray-200 bg-white p-12">
      <ArrowPathIcon class="w-8 h-8 animate-spin text-green-600" />
    </div>

    <!-- List Default -->
    <div v-else-if="timeSlots.length === 0" class="flex flex-col items-center gap-3 rounded-2xl border border-gray-200 bg-white p-12 text-center">
      <ClockIcon class="w-12 h-12 text-gray-300" />
      <p class="text-sm font-medium text-gray-800">Belum ada konfigurasi jam</p>
      <p class="text-xs text-gray-500">Gunakan "Generate Otomatis" untuk membuat slot jam dengan cepat.</p>
    </div>

    <div v-else class="space-y-6">
      <div>
        <h2 class="mb-3 text-sm font-bold text-gray-800">Jam Default (Semua Hari)</h2>
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div v-for="slot in timeSlots" :key="slot.id" :class="['flex items-center justify-between rounded-xl border p-4 shadow-sm', slot.is_break ? 'border-amber-200 bg-amber-50' : 'border-gray-200 bg-white']">
            <div class="flex items-center gap-4">
              <div :class="['flex h-10 w-10 items-center justify-center rounded-full font-bold text-sm', slot.is_break ? 'bg-amber-200 text-amber-800' : 'bg-green-100 text-green-700']">
                <ComputerDesktopIcon v-if="slot.is_break" class="w-5 h-5" />
                <span v-else>J{{ slot.period_number }}</span>
              </div>
              <div>
                <p :class="['text-sm font-semibold', slot.is_break ? 'text-amber-900' : 'text-gray-800']">
                  {{ slot.start_time }} - {{ slot.end_time }}
                </p>
                <p class="text-[11px] text-gray-500">
                  {{ slot.is_break ? 'Waktu Istirahat' : `Jam Pelajaran ke-${slot.period_number}` }}
                </p>
              </div>
            </div>
            <div class="flex items-center gap-1">
              <button @click="openEdit(slot)" class="p-2 text-gray-500 hover:text-green-600 rounded-lg hover:bg-green-50">
                <PencilIcon class="w-4 h-4" />
              </button>
              <button @click="deleteTarget = slot" class="p-2 text-gray-500 hover:text-rose-600 rounded-lg hover:bg-rose-50">
                <TrashIcon class="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Overrides -->
      <div class="rounded-2xl border border-amber-200 bg-amber-50/50 p-4">
        <div class="mb-3 flex items-center justify-between">
          <div class="flex items-center gap-2">
            <CalendarDaysIcon class="w-5 h-5 text-amber-600" />
            <h2 class="text-sm font-bold text-amber-900">Override Jam (Hari Khusus)</h2>
            <span v-if="overrides.length > 0" class="rounded-full bg-amber-200 px-2 py-0.5 text-[10px] font-bold text-amber-800">{{ overrides.length }}</span>
          </div>
          <ArrowPathIcon v-if="loadingOverrides" class="w-4 h-4 animate-spin text-amber-600" />
        </div>

        <div v-if="overrides.length === 0" class="rounded-xl border border-dashed border-amber-300 bg-white/60 p-6 text-center">
          <p class="text-xs text-amber-800">Belum ada override. Klik <strong>"Override per Hari"</strong> di atas untuk membuat jam khusus.</p>
        </div>

        <div v-else class="flex flex-col gap-3">
          <div v-for="(daySlots, day) in overridesByDay" :key="day" class="rounded-xl border border-amber-200 bg-white p-3">
            <div class="mb-2 flex items-center gap-2">
              <span class="rounded-md bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-800">{{ DAY_LABELS[day] }}</span>
              <span class="text-[11px] text-amber-700">{{ daySlots.length }} override</span>
            </div>
            <div class="grid grid-cols-1 gap-2 md:grid-cols-2">
              <div v-for="o in daySlots" :key="o.id" class="flex items-center justify-between rounded-lg border border-amber-100 bg-amber-50/40 p-2.5">
                <div class="flex items-center gap-2.5">
                  <div :class="['flex h-8 w-8 items-center justify-center rounded-full text-[10px] font-bold', o.is_break ? 'bg-amber-200 text-amber-800' : 'bg-amber-100 text-amber-700']">
                    <ComputerDesktopIcon v-if="o.is_break" class="w-4 h-4" />
                    <span v-else>J{{ o.period_number }}</span>
                  </div>
                  <div>
                    <p class="text-xs font-semibold text-gray-800">{{ o.start_time }}–{{ o.end_time }}</p>
                    <p class="text-[10px] text-amber-700">
                      {{ o.is_break ? 'Istirahat' : `Override JP ${o.period_number}` }}
                      <span v-if="o.notes"> · {{ o.notes }}</span>
                    </p>
                  </div>
                </div>
                <div class="flex items-center gap-1">
                  <button @click="openEditOverride(o)" class="rounded-lg p-1.5 text-amber-700 hover:bg-amber-100"><PencilIcon class="w-3.5 h-3.5" /></button>
                  <button @click="deleteOverrideTarget = o" class="rounded-lg p-1.5 text-amber-700 hover:bg-rose-50 hover:text-rose-600"><TrashIcon class="w-3.5 h-3.5" /></button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Modal Manual -->
    <div v-if="showModal" class="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div class="absolute inset-0 bg-black/50 backdrop-blur-sm" @click="!saving && (showModal = false)" />
      <div class="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
        <button @click="showModal = false" class="absolute right-4 top-4 text-gray-400 hover:text-gray-600"><XMarkIcon class="w-5 h-5" /></button>
        <h3 class="mb-4 text-lg font-bold text-gray-800">{{ editingSlot ? 'Edit Jam' : 'Tambah Jam Manual' }}</h3>
        <div class="space-y-4">
          <div>
            <label class="mb-1 block text-xs font-semibold text-gray-700">Jam Ke-</label>
            <input v-model.number="form.period_number" type="number" :disabled="form.is_break" class="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-green-500" />
          </div>
          <div class="flex gap-3">
            <div class="flex-1">
              <label class="mb-1 block text-xs font-semibold text-gray-700">Mulai</label>
              <input v-model="form.start_time" type="time" class="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-green-500" />
            </div>
            <div class="flex-1">
              <label class="mb-1 block text-xs font-semibold text-gray-700">Selesai</label>
              <input v-model="form.end_time" type="time" class="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-green-500" />
            </div>
          </div>
          <div class="flex items-center gap-2 mt-2">
            <input id="isBreak" v-model="form.is_break" type="checkbox" class="h-4 w-4 rounded border-gray-300 text-green-600 focus:ring-green-500" />
            <label for="isBreak" class="text-sm text-gray-700 flex items-center gap-1">
              <ComputerDesktopIcon class="w-4 h-4" /> Tandai sebagai Waktu Istirahat
            </label>
          </div>
        </div>
        <div class="mt-6 flex gap-2">
          <button @click="showModal = false" class="flex-1 rounded-xl border border-gray-300 py-2 text-sm font-semibold text-gray-600 hover:bg-gray-50">Batal</button>
          <button @click="handleSave" :disabled="saving" class="flex-1 rounded-xl bg-green-600 py-2 text-sm font-semibold text-white hover:bg-green-700 disabled:opacity-60">
            {{ saving ? 'Menyimpan...' : 'Simpan' }}
          </button>
        </div>
      </div>
    </div>

    <!-- Modal Auto Generate -->
    <div v-if="showGenerate" class="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div class="absolute inset-0 bg-black/50 backdrop-blur-sm" @click="!generating && (showGenerate = false)" />
      <div class="relative w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
        <button @click="showGenerate = false" class="absolute right-4 top-4 text-gray-400 hover:text-gray-600"><XMarkIcon class="w-5 h-5" /></button>
        <div class="flex items-center gap-2 mb-4">
          <SparklesIcon class="w-6 h-6 text-green-600" />
          <h3 class="text-lg font-bold text-gray-800">Generate Otomatis</h3>
        </div>
        <p class="text-sm text-gray-500 mb-4">Isi detail di bawah, sistem akan menghitung dan membuatkan slot jam secara berurutan.</p>
        <div class="grid grid-cols-2 gap-4">
          <div class="col-span-2">
            <label class="mb-1 block text-xs font-semibold text-gray-700">Jam Mulai Sekolah</label>
            <input v-model="genForm.start_time" type="time" class="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-green-500" />
          </div>
          <div>
            <label class="mb-1 block text-xs font-semibold text-gray-700">Durasi 1 JP (Menit)</label>
            <input v-model.number="genForm.jp_duration" type="number" class="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-green-500" />
          </div>
          <div>
            <label class="mb-1 block text-xs font-semibold text-gray-700">Total JP per Hari</label>
            <input v-model.number="genForm.total_jp" type="number" class="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-green-500" />
          </div>
          <div>
            <label class="mb-1 block text-xs font-semibold text-gray-700">Istirahat Setelah Jam Ke-</label>
            <input v-model.number="genForm.break_after_jp" type="number" class="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-green-500" />
          </div>
          <div>
            <label class="mb-1 block text-xs font-semibold text-gray-700">Durasi Istirahat (Menit)</label>
            <input v-model.number="genForm.break_duration" type="number" class="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-green-500" />
          </div>
        </div>
        <div class="mt-6 flex gap-2">
          <button @click="showGenerate = false" class="flex-1 rounded-xl border border-gray-300 py-2 text-sm font-semibold text-gray-600 hover:bg-gray-50">Batal</button>
          <button @click="handleAutoGenerate" :disabled="generating" class="flex-1 rounded-xl bg-green-600 py-2 text-sm font-semibold text-white hover:bg-green-700 flex justify-center items-center gap-2 disabled:opacity-60">
            <ArrowPathIcon v-if="generating" class="w-4 h-4 animate-spin" />
            {{ generating ? 'Memproses...' : 'Generate Sekarang' }}
          </button>
        </div>
      </div>
    </div>

    <!-- Modal Override -->
    <div v-if="showOverrideModal" class="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div class="absolute inset-0 bg-black/50 backdrop-blur-sm" @click="!savingOverride && (showOverrideModal = false)" />
      <div class="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
        <button @click="showOverrideModal = false" class="absolute right-4 top-4 text-gray-400 hover:text-gray-600"><XMarkIcon class="w-5 h-5" /></button>
        <div class="mb-4 flex items-center gap-2">
          <CalendarDaysIcon class="w-5 h-5 text-amber-600" />
          <h3 class="text-lg font-bold text-gray-800">{{ editingOverride ? 'Edit Override' : 'Override Jam per Hari' }}</h3>
        </div>
        <p class="mb-4 text-xs text-gray-500">Jam default akan tetap berlaku untuk hari lain. Override hanya menimpa jam pada hari yang dipilih.</p>
        <div class="space-y-4">
          <div>
            <label class="mb-1 block text-xs font-semibold text-gray-700">Hari</label>
            <select v-model.number="overrideForm.day_of_week" :disabled="!!editingOverride" class="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-green-500 disabled:bg-gray-100">
              <option v-for="(label, val) in DAY_LABELS" :key="val" :value="Number(val)">{{ label }}</option>
            </select>
          </div>
          <div>
            <label class="mb-1 block text-xs font-semibold text-gray-700">Jam Ke-</label>
            <select v-model.number="overrideForm.period_number" @change="handleOverridePeriodChange(overrideForm.period_number)" :disabled="!!editingOverride" class="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-green-500 disabled:bg-gray-100">
              <option v-for="s in timeSlots" :key="s.id" :value="s.period_number">
                JP {{ s.period_number }} {{ s.is_break ? '(Istirahat)' : '' }} — default {{ s.start_time }}–{{ s.end_time }}
              </option>
            </select>
            <p v-if="editingOverride" class="mt-1 text-[10px] text-gray-500">Hari & JP tidak bisa diubah saat edit. Hapus lalu buat baru jika perlu.</p>
          </div>
          <div class="flex gap-3">
            <div class="flex-1">
              <label class="mb-1 block text-xs font-semibold text-gray-700">Mulai</label>
              <input v-model="overrideForm.start_time" type="time" class="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-green-500" />
            </div>
            <div class="flex-1">
              <label class="mb-1 block text-xs font-semibold text-gray-700">Selesai</label>
              <input v-model="overrideForm.end_time" type="time" class="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-green-500" />
            </div>
          </div>
          <div class="flex items-center gap-2">
            <input id="isBreakOverride" v-model="overrideForm.is_break" type="checkbox" class="h-4 w-4 rounded border-gray-300 text-amber-500 focus:ring-amber-500" />
            <label for="isBreakOverride" class="text-sm text-gray-700 flex items-center gap-1">
              <ComputerDesktopIcon class="w-4 h-4" /> Tandai sebagai Waktu Istirahat
            </label>
          </div>
          <div>
            <label class="mb-1 block text-xs font-semibold text-gray-700">Catatan (opsional)</label>
            <input v-model="overrideForm.notes" type="text" placeholder="mis. Jumat pendek, istirahat lebih awal" class="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-green-500" />
          </div>
        </div>
        <div class="mt-6 flex gap-2">
          <button @click="showOverrideModal = false" class="flex-1 rounded-xl border border-gray-300 py-2 text-sm font-semibold text-gray-600 hover:bg-gray-50">Batal</button>
          <button @click="handleSaveOverride" :disabled="savingOverride" class="flex-1 rounded-xl bg-amber-500 py-2 text-sm font-semibold text-white hover:bg-amber-600 disabled:opacity-60">
            {{ savingOverride ? 'Menyimpan...' : editingOverride ? 'Simpan Perubahan' : 'Simpan Override' }}
          </button>
        </div>
      </div>
    </div>

    <!-- Modal Delete Default -->
    <div v-if="deleteTarget" class="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div class="absolute inset-0 bg-black/50 backdrop-blur-sm" @click="!deleting && (deleteTarget = null)" />
      <div class="relative w-full max-w-sm rounded-2xl bg-white p-6 text-center shadow-2xl">
        <TrashIcon class="w-8 h-8 mx-auto text-rose-500 mb-3" />
        <h3 class="mb-2 text-lg font-bold text-gray-800">Hapus Jam?</h3>
        <p class="text-sm text-gray-500 mb-6">
          Jam {{ deleteTarget.is_break ? 'Istirahat' : `Ke-${deleteTarget.period_number}` }} ({{ deleteTarget.start_time }} - {{ deleteTarget.end_time }}) akan dihapus.
        </p>
        <div class="flex gap-2">
          <button @click="deleteTarget = null" class="flex-1 rounded-xl border border-gray-300 py-2 text-sm font-semibold text-gray-600 hover:bg-gray-50">Batal</button>
          <button @click="handleDelete" :disabled="deleting" class="flex-1 rounded-xl bg-rose-600 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60">
            {{ deleting ? 'Menghapus...' : 'Ya, Hapus' }}
          </button>
        </div>
      </div>
    </div>

    <!-- Modal Delete Override -->
    <div v-if="deleteOverrideTarget" class="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div class="absolute inset-0 bg-black/50 backdrop-blur-sm" @click="!deletingOverride && (deleteOverrideTarget = null)" />
      <div class="relative w-full max-w-sm rounded-2xl bg-white p-6 text-center shadow-2xl">
        <TrashIcon class="w-8 h-8 mx-auto text-rose-500 mb-3" />
        <h3 class="mb-2 text-lg font-bold text-gray-800">Hapus Override?</h3>
        <p class="text-sm text-gray-500 mb-6">
          Override <strong>{{ DAY_LABELS[deleteOverrideTarget.day_of_week] }} — {{ deleteOverrideTarget.is_break ? 'Istirahat' : `JP ${deleteOverrideTarget.period_number}` }}</strong> ({{ deleteOverrideTarget.start_time }}–{{ deleteOverrideTarget.end_time }}) akan dihapus.
        </p>
        <div class="flex gap-2">
          <button @click="deleteOverrideTarget = null" class="flex-1 rounded-xl border border-gray-300 py-2 text-sm font-semibold text-gray-600 hover:bg-gray-50">Batal</button>
          <button @click="handleDeleteOverride" :disabled="deletingOverride" class="flex-1 rounded-xl bg-rose-600 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60">
            {{ deletingOverride ? 'Menghapus...' : 'Ya, Hapus' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>