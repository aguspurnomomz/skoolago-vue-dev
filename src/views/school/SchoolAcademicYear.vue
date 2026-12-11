<script setup>
import { ref, onMounted, computed, nextTick } from 'vue'
import api from '@/lib/api'
import { useToast } from '@/composables/useToast'
import ConfirmDialog from '@/components/ConfirmDialog.vue'
import {
  PlusIcon,
  CalendarIcon,
  CheckCircleIcon,
  XMarkIcon,
  ArrowPathIcon,
  ExclamationCircleIcon,
  XCircleIcon,
} from '@heroicons/vue/24/outline'

// ---------- Toast ----------
const toast = useToast()

// ---------- State: List ----------
const academicYears = ref([])
const loading = ref(true)
const fetchError = ref('')
const activatingId = ref(null)

// ---------- State: Modal Tambah ----------
const isModalOpen = ref(false)
const formSubmitting = ref(false)
const formError = ref('')
const formNameInputRef = ref(null)

// ---------- State: Confirm Dialog ----------
const confirmState = ref({
  open: false,
  title: '',
  message: '',
  confirmText: 'Ya, Lanjutkan',
  variant: 'primary',
  onConfirm: null,
})

// ---------- Form helper ----------
const createEmptyForm = () => ({
  name: '',
  semester: 'Ganjil',
  start_date: '',
  end_date: '',
})
const form = ref(createEmptyForm())

// ---------- Fetch ----------
const fetchAcademicYears = async () => {
  loading.value = true
  fetchError.value = ''
  try {
    const res = await api.get('/api/school-admin/academic-years')
    academicYears.value = res.data?.academic_years ?? []
  } catch (error) {
    console.error('[Academic Years] Gagal fetch:', error)
    academicYears.value = []
    fetchError.value =
      error.response?.data?.error ||
      'Gagal memuat data tahun akademik. Periksa koneksi Anda.'
  } finally {
    loading.value = false
  }
}

onMounted(fetchAcademicYears)

// ---------- Modal Tambah ----------
const handleOpenAddModal = async () => {
  form.value = createEmptyForm()
  formError.value = ''
  isModalOpen.value = true
  await nextTick()
  formNameInputRef.value?.focus()
}

const handleCloseModal = () => {
  if (formSubmitting.value) return // guard: jangan tutup saat submit
  isModalOpen.value = false
  formError.value = ''
}

const validateForm = () => {
  const name = form.value.name.trim()
  if (!name) return 'Nama Tahun Ajaran wajib diisi.'
  if (name.length < 4) return 'Nama Tahun Ajaran minimal 4 karakter.'

  if (form.value.start_date && form.value.end_date) {
    if (form.value.start_date > form.value.end_date) {
      return 'Tanggal selesai tidak boleh sebelum tanggal mulai.'
    }
  }
  return null
}

const handleSubmitYear = async () => {
  const err = validateForm()
  if (err) {
    formError.value = err
    return
  }

  formSubmitting.value = true
  formError.value = ''

  try {
    await api.post('/api/school-admin/academic-years', {
      name: form.value.name.trim(),
      semester: form.value.semester,
      start_date: form.value.start_date || null,
      end_date: form.value.end_date || null,
    })

    isModalOpen.value = false
    toast.success('Tahun akademik berhasil ditambahkan!')
    await fetchAcademicYears()
  } catch (error) {
    formError.value =
      error.response?.data?.error ||
      error.message ||
      'Terjadi kesalahan saat menyimpan.'
  } finally {
    formSubmitting.value = false
  }
}

// ---------- Activate (dengan confirm dialog) ----------
const askConfirm = ({ title, message, confirmText, variant, onConfirm }) => {
  confirmState.value = {
    open: true,
    title,
    message,
    confirmText: confirmText || 'Ya, Lanjutkan',
    variant: variant || 'primary',
    onConfirm,
  }
}

const closeConfirm = () => {
  confirmState.value.open = false
  confirmState.value.onConfirm = null
}

const handleConfirm = async () => {
  const fn = confirmState.value.onConfirm
  if (!fn) return closeConfirm()
  await fn()
  closeConfirm()
}

const handleSetActive = (item) => {
  askConfirm({
    title: 'Aktifkan Tahun Akademik',
    message: `Jadikan "${item.name}" (${item.semester}) sebagai acuan aktif? Tahun akademik lain akan dinonaktifkan.`,
    confirmText: 'Ya, Aktifkan',
    variant: 'primary',
    onConfirm: () => activateYear(item),
  })
}

const activateYear = async (item) => {
  activatingId.value = item.id
  try {
    await api.patch(`/api/school-admin/academic-years/${item.id}/activate`, {})
    toast.success('Status tahun akademik berhasil diubah menjadi Aktif.')
    await fetchAcademicYears()
  } catch (error) {
    const msg =
      error.response?.data?.error ||
      error.message ||
      'Terjadi kesalahan.'
    toast.error(`Gagal mengaktifkan tahun akademik: ${msg}`)
  } finally {
    activatingId.value = null
  }
}

// ---------- Utils ----------
const formatDate = (d) => {
  if (!d) return '-'
  try {
    return new Date(d).toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    })
  } catch {
    return d
  }
}

const canDeactivate = computed(() => academicYears.value.filter((y) => y.is_active).length)
</script>

<template>
  <div class="space-y-6">
    <!-- Header -->
    <div class="flex items-start justify-between gap-3">
      <div>
        <h1 class="text-xl font-bold text-gray-800">Tahun Akademik Sekolah</h1>
        <p class="text-xs text-gray-500 mt-1">
          Kelola periode tahun ajaran dan semester aktif untuk institusi Anda.
        </p>
      </div>
      <button
        @click="handleOpenAddModal"
        class="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-xl bg-green-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-green-700 transition-colors"
      >
        <PlusIcon class="w-4 h-4" />
        Tambah Tahun Akademik
      </button>
    </div>

    <!-- Info Banner -->
    <div class="rounded-2xl border border-blue-200 bg-blue-50/60 p-4 text-blue-900 flex items-start gap-3">
      <ExclamationCircleIcon class="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
      <div class="text-xs leading-relaxed">
        <p class="font-semibold mb-0.5">Catatan Penting Pengaturan Akademik</p>
        Tahun akademik yang berstatus
        <strong class="text-blue-700">Aktif</strong> akan menjadi acuan utama bagi
        seluruh aktifitas di sekolah Anda.
      </div>
    </div>

    <!-- Tabel Utama -->
    <div class="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm space-y-4">
      <!-- Loading -->
      <div v-if="loading" class="text-center text-xs text-gray-500 py-8">
        Memuat data tahun akademik...
      </div>

      <!-- Fetch Error -->
      <div
        v-else-if="fetchError"
        class="rounded-2xl border border-red-200 bg-red-50 p-4 text-red-900 flex items-start gap-3"
      >
        <XCircleIcon class="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
        <div class="flex-1">
          <p class="text-xs font-semibold">{{ fetchError }}</p>
          <button
            @click="fetchAcademicYears"
            class="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-red-700 hover:underline"
          >
            <ArrowPathIcon class="w-3.5 h-3.5" /> Coba lagi
          </button>
        </div>
      </div>

      <!-- Empty -->
      <div v-else-if="academicYears.length === 0" class="text-center py-12 text-gray-500 text-xs">
        <CalendarIcon class="w-8 h-8 mx-auto mb-3 opacity-50" />
        <p class="font-semibold text-gray-800 mb-1">Belum Ada Tahun Akademik</p>
        <p>Klik "Tambah Tahun Akademik" untuk membuat periode baru.</p>
      </div>

      <!-- Data -->
      <div v-else class="overflow-x-auto">
        <table class="w-full min-w-[800px] whitespace-nowrap text-left border-collapse text-sm">
          <thead>
            <tr class="border-b border-gray-200 bg-gray-50 text-xs text-gray-500 uppercase tracking-wider">
              <th class="py-3 px-4">Nama Tahun Ajaran</th>
              <th class="py-3 px-4">Semester</th>
              <th class="py-3 px-4">Rentang Tanggal</th>
              <th class="py-3 px-4 text-center">Status</th>
              <th class="py-3 px-4 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-200">
            <tr v-for="item in academicYears" :key="item.id" class="hover:bg-gray-50">
              <td class="py-3 px-4 font-semibold text-gray-800">
                <div class="flex items-center gap-2.5">
                  <CalendarIcon class="w-4 h-4 text-green-600" />
                  {{ item.name }}
                </div>
              </td>
              <td class="py-3 px-4 text-gray-600">{{ item.semester }}</td>
              <td class="py-3 px-4 text-xs text-gray-500">
                {{ formatDate(item.start_date) }} s/d {{ formatDate(item.end_date) }}
              </td>
              <td class="py-3 px-4 text-center">
                <span
                  v-if="item.is_active"
                  class="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-600 border border-emerald-200"
                >
                  <CheckCircleIcon class="w-3.5 h-3.5" /> Aktif
                </span>
                <span
                  v-else
                  class="inline-flex items-center rounded-full bg-gray-100 px-2.5 py-1 text-[11px] font-medium text-gray-500"
                >
                  Tidak Aktif
                </span>
              </td>
              <td class="py-3 px-4 text-right">
                <button
                  v-if="!item.is_active"
                  @click="handleSetActive(item)"
                  :disabled="activatingId === item.id"
                  class="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-green-50 hover:text-green-700 hover:border-green-200 transition-colors disabled:opacity-50"
                >
                  <ArrowPathIcon
                    v-if="activatingId === item.id"
                    class="w-3.5 h-3.5 animate-spin"
                  />
                  {{ activatingId === item.id ? 'Memproses...' : 'Jadikan Aktif' }}
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- ==============================
         MODAL TAMBAH TAHUN AKADEMIK
    =============================== -->
    <div
      v-if="isModalOpen"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      @click.self="handleCloseModal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
    >
      <div class="flex w-full max-w-md max-h-[90vh] flex-col overflow-hidden rounded-2xl bg-white shadow-xl">
        <!-- Header -->
        <div class="flex shrink-0 items-center justify-between border-b border-gray-200 px-6 py-4">
          <h3 id="modal-title" class="text-sm font-bold text-gray-800 flex items-center gap-2">
            <CalendarIcon class="w-4 h-4 text-green-600" />
            Tambah Tahun Akademik
          </h3>
          <button
            type="button"
            @click="handleCloseModal"
            :disabled="formSubmitting"
            class="text-gray-400 hover:text-gray-600 disabled:opacity-40"
            aria-label="Tutup"
          >
            <XMarkIcon class="w-5 h-5" />
          </button>
        </div>

        <!-- Form -->
        <form @submit.prevent="handleSubmitYear" class="flex min-h-0 flex-1 flex-col" novalidate>
          <div class="flex-1 space-y-4 overflow-y-auto px-6 py-5">
            <div
              v-if="formError"
              class="rounded-xl border border-red-200 bg-red-50 p-3 flex items-start gap-2"
            >
              <XCircleIcon class="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
              <span class="text-[11px] text-red-800 font-medium">{{ formError }}</span>
            </div>

            <div>
              <label for="ay-name" class="block text-xs font-semibold text-gray-600 mb-1">
                Nama Tahun Ajaran *
              </label>
              <input
                id="ay-name"
                ref="formNameInputRef"
                v-model="form.name"
                type="text"
                placeholder="Contoh: 2026/2027"
                class="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-green-500"
                required
              />
            </div>

            <div>
              <label for="ay-semester" class="block text-xs font-semibold text-gray-600 mb-1">
                Semester *
              </label>
              <select
                id="ay-semester"
                v-model="form.semester"
                class="w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-green-500"
              >
                <option value="Ganjil">Ganjil</option>
                <option value="Genap">Genap</option>
              </select>
            </div>

            <div class="grid grid-cols-2 gap-3">
              <div class="min-w-0">
                <label for="ay-start" class="block text-xs font-semibold text-gray-600 mb-1">
                  Tanggal Mulai
                </label>
                <input
                  id="ay-start"
                  v-model="form.start_date"
                  type="date"
                  class="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-green-500"
                />
              </div>
              <div class="min-w-0">
                <label for="ay-end" class="block text-xs font-semibold text-gray-600 mb-1">
                  Tanggal Selesai
                </label>
                <input
                  id="ay-end"
                  v-model="form.end_date"
                  type="date"
                  class="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-green-500"
                />
              </div>
            </div>
          </div>

          <!-- Footer -->
          <div class="flex shrink-0 justify-end gap-3 border-t border-gray-200 bg-white px-6 py-4">
            <button
              type="button"
              @click="handleCloseModal"
              :disabled="formSubmitting"
              class="rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-xs font-semibold text-gray-600 hover:bg-gray-50 disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="submit"
              :disabled="formSubmitting"
              class="inline-flex items-center gap-2 rounded-xl bg-green-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-green-700 disabled:opacity-50"
            >
              <ArrowPathIcon v-if="formSubmitting" class="w-4 h-4 animate-spin" />
              {{ formSubmitting ? 'Menyimpan...' : 'Simpan' }}
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- ==============================
         CONFIRM DIALOG (reusable)
    =============================== -->
    <ConfirmDialog
      :open="confirmState.open"
      :title="confirmState.title"
      :message="confirmState.message"
      :confirm-text="confirmState.confirmText"
      :variant="confirmState.variant"
      :loading="activatingId !== null"
      @confirm="handleConfirm"
      @cancel="closeConfirm"
    />
  </div>
</template>