<script setup>
import { ref, computed, onMounted } from 'vue'
import api from '@/lib/api'
import { useToast } from '@/composables/useToast'
import InfoField from '@/components/InfoField.vue'
import ConfirmDialog from '@/components/ConfirmDialog.vue'
import {
  PencilSquareIcon,
  CheckCircleIcon,
  XMarkIcon,
  StarIcon,
  HashtagIcon,
  TrophyIcon,
  FlagIcon,
  PhoneIcon,
  EnvelopeIcon,
  GlobeAltIcon,
  BuildingLibraryIcon,
  ArrowTopRightOnSquareIcon,
  MapPinIcon,
  ArrowPathIcon,
  ExclamationTriangleIcon,
} from '@heroicons/vue/24/outline'

// ---------- Toast ----------
const toast = useToast()

// ---------- State: Data ----------
const school = ref(null)
const isFetching = ref(true)
const fetchError = ref('')

// ---------- State: Edit ----------
const isEditing = ref(false)
const submitting = ref(false)
const submitError = ref('')

// ---------- State: Confirm Dialog ----------
const confirmState = ref({
  open: false,
  title: '',
  message: '',
  confirmText: 'Ya, Lanjutkan',
  variant: 'primary',
  onConfirm: null,
})

// ---------- Form ----------
const createEmptyForm = () => ({
  school_name: '',
  npsn: '',
  address: '',
  city: '',
  email: '',
  accreditation: '',
  school_status: 'Negeri',
  phone: '',
  website: '',
  latitude: 0,
  longitude: 0,
  foundation_name: '',
})

const form = ref(createEmptyForm())
const originalSnapshot = ref('') // JSON string untuk deteksi dirty

const hydrateForm = (data = {}) => {
  const empty = createEmptyForm()
  Object.keys(empty).forEach((key) => {
    form.value[key] = data[key] ?? empty[key]
  })
  originalSnapshot.value = JSON.stringify(form.value)
}

const isDirty = computed(() => {
  return isEditing.value && JSON.stringify(form.value) !== originalSnapshot.value
})

// ---------- Fetch ----------
const fetchSchoolProfile = async () => {
  fetchError.value = ''
  try {
    isFetching.value = true
    const res = await api.get('/api/school-admin/profile')
    school.value = res.data.school
    hydrateForm(school.value)
  } catch (err) {
    console.error('[School Profile] Gagal fetch:', err)
    fetchError.value =
      err.response?.data?.error ||
      'Gagal memuat data sekolah. Periksa koneksi Anda dan coba lagi.'
  } finally {
    isFetching.value = false
  }
}

onMounted(fetchSchoolProfile)

// ---------- Edit mode ----------
const startEditing = () => {
  submitError.value = ''
  isEditing.value = true
}

const doCancelEditing = () => {
  hydrateForm(school.value || {})
  submitError.value = ''
  isEditing.value = false
}

const requestCancelEditing = () => {
  if (!isDirty.value) return doCancelEditing()
  askConfirm({
    title: 'Batalkan Perubahan?',
    message: 'Perubahan yang belum disimpan akan hilang. Yakin ingin membatalkan?',
    confirmText: 'Ya, Batalkan',
    variant: 'danger',
    onConfirm: () => doCancelEditing(),
  })
}

// ---------- Submit ----------
const handleUpdateProfile = async () => {
  submitError.value = ''
  try {
    submitting.value = true
    await api.put('/api/school-admin/profile', {
      ...form.value,
      latitude: Number(form.value.latitude) || 0,
      longitude: Number(form.value.longitude) || 0,
    })
    isEditing.value = false
    await fetchSchoolProfile()
    toast.success('Data sekolah berhasil diperbarui!')
  } catch (err) {
    console.error('[School Profile] Gagal update:', err)
    submitError.value =
      err.response?.data?.error ||
      'Gagal menyimpan perubahan. Silakan coba lagi.'
  } finally {
    submitting.value = false
  }
}

// ---------- Confirm helper ----------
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

// ---------- Utils ----------
const normalizeWebsite = (url) => {
  if (!url) return null
  return url.startsWith('http') ? url : `https://${url}`
}

const npsnLink = (npsn) =>
  `https://sekolah.data.kemendikdasmen.go.id/sekolah?keyword=${npsn}`

const fullAddress = computed(() => {
  if (!school.value) return '-'
  const { address, city } = school.value
  if (!address && !city) return '-'
  return city ? `${address || '-'}, ${city}` : address
})
</script>

<template>
  <div class="space-y-6 w-full max-w-5xl mx-auto">
    <!-- Header -->
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div>
        <h1 class="text-xl font-bold text-gray-800">Kelola Profil Sekolah</h1>
        <p class="text-xs text-gray-500 mt-1">
          Informasi detail institusi dan identitas operasional sekolah Anda.
        </p>
      </div>
      <button
        v-if="!isEditing && !isFetching && school"
        @click="startEditing"
        class="inline-flex items-center gap-2 rounded-xl bg-green-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-green-700 transition-colors"
      >
        <PencilSquareIcon class="w-4 h-4" />
        Ubah Data Sekolah
      </button>
    </div>

    <!-- Fetch Error -->
    <div
      v-if="fetchError && !isFetching"
      class="rounded-2xl border border-red-200 bg-red-50 p-4 text-red-900 flex items-start gap-3"
    >
      <ExclamationTriangleIcon class="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
      <div class="flex-1">
        <p class="text-xs font-semibold">{{ fetchError }}</p>
        <button
          @click="fetchSchoolProfile"
          class="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-red-700 hover:underline"
        >
          <ArrowPathIcon class="w-3.5 h-3.5" /> Coba lagi
        </button>
      </div>
    </div>

    <!-- Loading -->
    <div v-if="isFetching" class="py-12 text-center text-sm text-gray-500">
      Memuat data informasi sekolah...
    </div>

    <!-- Main Card -->
    <div
      v-else-if="school"
      class="rounded-2xl border border-gray-200 bg-white shadow-sm overflow-hidden"
    >
      <!-- ============ VIEW MODE ============ -->
      <div v-if="!isEditing" class="grid grid-cols-1 md:grid-cols-2 gap-2 p-6">
        <InfoField
          :icon="StarIcon"
          label="Akreditasi"
          :value="school.accreditation"
        />
        <InfoField
          :icon="TrophyIcon"
          label="Status Sekolah"
          :value="school.school_status"
        />
        <InfoField
          :icon="HashtagIcon"
          label="NPSN"
          :value="school.npsn"
          :href="school.npsn ? npsnLink(school.npsn) : null"
        />
        <InfoField
          :icon="FlagIcon"
          label="Jenjang"
          :value="school.jenjang"
        />
        <InfoField
          :icon="PhoneIcon"
          label="Telepon"
          :value="school.phone"
        />
        <InfoField
          :icon="EnvelopeIcon"
          label="Email"
          :value="school.email"
        />
        <InfoField
          :icon="GlobeAltIcon"
          label="Website Sekolah"
          :value="school.website"
          :href="normalizeWebsite(school.website)"
          link-text="Lihat Laman"
        />
        <InfoField
          :icon="BuildingLibraryIcon"
          label="Yayasan"
          :value="school.foundation_name"
        />

        <!-- Alamat (full width, custom slot) -->
        <div class="md:col-span-2 border-t border-slate-100 mt-2 pt-4">
          <InfoField :icon="MapPinIcon" label="Alamat Lengkap">
            <template #value>
              <p class="text-base font-semibold text-slate-800 leading-relaxed whitespace-pre-line">
                {{ fullAddress }}
              </p>
            </template>
          </InfoField>
        </div>
      </div>

      <!-- ============ EDIT MODE ============ -->
      <form v-else @submit.prevent="handleUpdateProfile" class="space-y-5 p-6" novalidate>
        <div
          v-if="submitError"
          class="rounded-xl border border-red-200 bg-red-50 p-3 text-red-800 flex items-start gap-2"
        >
          <ExclamationTriangleIcon class="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
          <span class="text-xs font-semibold">{{ submitError }}</span>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label for="school_name" class="block text-xs font-semibold text-gray-600 mb-1">
              Nama Sekolah *
            </label>
            <input
              id="school_name"
              v-model="form.school_name"
              type="text"
              required
              class="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-green-500 focus:ring-1 focus:ring-green-500"
            />
          </div>
          <div>
            <label for="npsn" class="block text-xs font-semibold text-gray-600 mb-1">
              NPSN *
            </label>
            <input
              id="npsn"
              v-model="form.npsn"
              type="text"
              required
              class="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-green-500 focus:ring-1 focus:ring-green-500"
            />
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label for="accreditation" class="block text-xs font-semibold text-gray-600 mb-1">
              Akreditasi (Opsional)
            </label>
            <input
              id="accreditation"
              v-model="form.accreditation"
              type="text"
              placeholder="Contoh: A"
              class="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-green-500 focus:ring-1 focus:ring-green-500"
            />
          </div>
          <div>
            <label for="school_status" class="block text-xs font-semibold text-gray-600 mb-1">
              Status Sekolah
            </label>
            <select
              id="school_status"
              v-model="form.school_status"
              class="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-green-500 focus:ring-1 focus:ring-green-500"
            >
              <option value="Negeri">Negeri</option>
              <option value="Swasta">Swasta</option>
            </select>
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label for="city" class="block text-xs font-semibold text-gray-600 mb-1">
              Kota / Kabupaten
            </label>
            <input
              id="city"
              v-model="form.city"
              type="text"
              class="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-green-500 focus:ring-1 focus:ring-green-500"
            />
          </div>
          <div>
            <label for="email" class="block text-xs font-semibold text-gray-600 mb-1">
              Email Resmi Sekolah
            </label>
            <input
              id="email"
              v-model="form.email"
              type="email"
              class="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-green-500 focus:ring-1 focus:ring-green-500"
            />
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label for="phone" class="block text-xs font-semibold text-gray-600 mb-1">
              Telepon (Opsional)
            </label>
            <input
              id="phone"
              v-model="form.phone"
              type="text"
              class="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-green-500 focus:ring-1 focus:ring-green-500"
            />
          </div>
          <div>
            <label for="website" class="block text-xs font-semibold text-gray-600 mb-1">
              Website (Opsional)
            </label>
            <input
              id="website"
              v-model="form.website"
              type="text"
              placeholder="https://"
              class="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-green-500 focus:ring-1 focus:ring-green-500"
            />
          </div>
        </div>

        <div>
          <label for="address" class="block text-xs font-semibold text-gray-600 mb-1">
            Alamat Lengkap
          </label>
          <textarea
            id="address"
            v-model="form.address"
            rows="3"
            class="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-green-500 focus:ring-1 focus:ring-green-500 resize-none"
          ></textarea>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label for="latitude" class="block text-xs font-semibold text-gray-600 mb-1">
              Latitude (Opsional)
            </label>
            <input
              id="latitude"
              v-model.number="form.latitude"
              type="number"
              step="any"
              class="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-green-500 focus:ring-1 focus:ring-green-500"
            />
          </div>
          <div>
            <label for="longitude" class="block text-xs font-semibold text-gray-600 mb-1">
              Longitude (Opsional)
            </label>
            <input
              id="longitude"
              v-model.number="form.longitude"
              type="number"
              step="any"
              class="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-green-500 focus:ring-1 focus:ring-green-500"
            />
          </div>
        </div>

        <div>
          <label for="foundation_name" class="block text-xs font-semibold text-gray-600 mb-1">
            Yayasan (Opsional)
          </label>
          <input
            id="foundation_name"
            v-model="form.foundation_name"
            type="text"
            class="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-green-500 focus:ring-1 focus:ring-green-500"
          />
        </div>

        <div class="flex justify-end gap-3 pt-4 border-t border-gray-200">
          <button
            type="button"
            @click="requestCancelEditing"
            :disabled="submitting"
            class="inline-flex items-center gap-1.5 rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-xs font-semibold text-gray-600 hover:bg-gray-50 transition-colors disabled:opacity-50"
          >
            <XMarkIcon class="w-4 h-4" /> Batal
          </button>
          <button
            type="submit"
            :disabled="submitting"
            class="inline-flex items-center gap-1.5 rounded-xl bg-green-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-green-700 transition-colors disabled:opacity-50"
          >
            <ArrowPathIcon v-if="submitting" class="w-4 h-4 animate-spin" />
            <CheckCircleIcon v-else class="w-4 h-4" />
            {{ submitting ? 'Menyimpan...' : 'Simpan Perubahan' }}
          </button>
        </div>
      </form>
    </div>

    <!-- Confirm Dialog (untuk cancel edit kalau dirty) -->
    <ConfirmDialog
      :open="confirmState.open"
      :title="confirmState.title"
      :message="confirmState.message"
      :confirm-text="confirmState.confirmText"
      :variant="confirmState.variant"
      @confirm="handleConfirm"
      @cancel="closeConfirm"
    />
  </div>
</template>