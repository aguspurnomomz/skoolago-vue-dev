<script>
import { ExclamationCircleIcon } from '@heroicons/vue/24/outline'

export default {
  name: 'SchoolInactiveBanner',

  components: {
    ExclamationCircleIcon,
  },
}
</script>

<template>
  <div class="rounded-2xl border border-red-200 bg-red-50 p-8 text-center">
    <div class="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-full bg-red-100">
      <ExclamationCircleIcon class="w-7 h-7 text-red-600" />
    </div>
    <h3 class="text-base font-bold text-red-900 mb-2">Sekolah Anda Sedang Dinonaktifkan</h3>
    <p class="text-xs text-red-700 mb-1 max-w-md mx-auto">
      Akses ke fitur Kelola Kelas untuk sementara waktu ditutup.
    </p>
    <p class="text-xs text-red-700 max-w-md mx-auto">
      Silakan hubungi administrator untuk informasi lebih lanjut.
    </p>
  </div>
</template>