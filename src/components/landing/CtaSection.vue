<script setup>
import { ArrowRightIcon } from '@heroicons/vue/24/outline'
import ctaLeft from '../../assets/landingicon/college-class-bro-green.webp'
import ctaLeftDark from '../../assets/landingicon/college-class-bro-yellow.webp'
import ctaRight from '../../assets/landingicon/Work-in-progress-bro-green.webp'
import ctaRightDark from '../../assets/landingicon/Work-in-progress-bro-yellow.webp'
import { BRAND_NAME } from '../../data/landingContent'

defineProps({
  isDark: { type: Boolean, default: false },
})
</script>

<template>
  <section class="relative overflow-hidden bg-emerald-700 dark:bg-emerald-800">
    <div class="mx-auto grid max-w-6xl items-center gap-6 px-4 pt-16 sm:px-6 md:grid-cols-[1fr_auto_1fr] md:pt-20">
      <div class="hidden h-60 w-full md:block lg:h-72">
        <img
          :src="isDark ? ctaLeftDark : ctaLeft"
          alt="Ilustrasi siswa belajar"
          class="h-full w-full object-contain"
          loading="lazy"
          decoding="async"
        />
      </div>

      <div class="pb-16 text-center md:max-w-md md:pb-20 lg:max-w-xl">
        <h2 class="text-3xl font-bold leading-tight text-white sm:text-4xl">
          Wujudkan sekolah yang siap digital
        </h2>
        <p class="mt-4 text-sm text-emerald-50 sm:text-base">
          Hubungi kami dan temukan cara {{ BRAND_NAME }} membantu guru serta sekolah Anda bekerja lebih ringan.
        </p>
        <a
          href="#harga"
          class="mt-8 inline-flex items-center justify-center gap-2 rounded-full bg-white px-8 py-3 text-base font-semibold text-emerald-700 transition hover:bg-emerald-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          Hubungi Kami
          <ArrowRightIcon class="h-5 w-5" aria-hidden="true" />
        </a>
      </div>

      <div class="hidden h-60 w-full md:block lg:h-72">
        <img
          :src="isDark ? ctaRightDark : ctaRight"
          alt="Ilustrasi guru menyusun materi"
          class="h-full w-full object-contain"
          loading="lazy"
          decoding="async"
        />
      </div>
    </div>
  </section>
</template>