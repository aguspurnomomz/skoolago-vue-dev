<script setup>
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { ArrowRightIcon, CheckCircleIcon } from '@heroicons/vue/24/outline'
import heroBg from '../../assets/hero/Teaching-bro-green.webp'
import heroBgDark from '../../assets/hero/Teaching-bro-yellow.webp'
import { BRAND_NAME, HERO_POINTS, LOGIN_PATH } from '../../data/landingContent'

const props = defineProps({
  isDark: { type: Boolean, default: false },
})

const heroImage = computed(() => (props.isDark ? heroBgDark : heroBg))
</script>

<template>
  <section
    class="relative -mt-[68px] min-h-[640px] overflow-hidden bg-gradient-to-b from-emerald-100 via-emerald-50 to-white pt-[68px] dark:from-emerald-950 dark:via-gray-900 dark:to-gray-950 lg:min-h-[760px]"
  >
    <img
      :src="heroImage"
      :alt="`Guru dan siswa memakai ${BRAND_NAME}`"
      class="pointer-events-none absolute bottom-0 right-0 z-0 h-[300px] w-auto max-w-none sm:h-[400px] lg:right-[4%] lg:h-[620px]"
      fetchpriority="high"
      data-aos="fade-left"
      data-aos-delay="150"
    />

    <div class="relative z-10 mx-auto max-w-6xl px-4 pb-80 pt-12 sm:px-6 sm:pb-96 lg:pb-40 lg:pt-20">
      <div class="max-w-xl">
        <p class="text-sm font-semibold text-emerald-700 dark:text-emerald-400">#GuruLebihFokus</p>
        <h1 class="mt-3 text-3xl font-extrabold leading-tight tracking-tight text-gray-900 dark:text-white sm:text-4xl lg:text-5xl">
          Ringankan Administrasi Kelas, Tingkatkan Kualitas Mengajar
        </h1>

        <ul class="mt-6 space-y-2.5">
          <li
            v-for="point in HERO_POINTS"
            :key="point"
            class="flex items-start gap-2.5 text-sm text-gray-700 dark:text-gray-300 sm:text-base"
          >
            <CheckCircleIcon class="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" aria-hidden="true" />
            {{ point }}
          </li>
        </ul>

        <div class="mt-8 flex flex-col gap-3 sm:flex-row">
          <RouterLink
            :to="LOGIN_PATH"
            class="inline-flex items-center justify-center gap-2 rounded-full bg-emerald-700 px-7 py-3 text-base font-semibold text-white shadow-sm transition hover:bg-emerald-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
          >
            Mulai Sekarang
            <ArrowRightIcon class="h-5 w-5" aria-hidden="true" />
          </RouterLink>
          <a
            href="#fitur"
            class="inline-flex items-center justify-center rounded-full border border-emerald-700 bg-white px-7 py-3 text-base font-semibold text-emerald-700 transition hover:bg-emerald-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 dark:border-emerald-500 dark:bg-transparent dark:text-emerald-300 dark:hover:bg-emerald-950"
          >
            Pelajari Fitur
          </a>
        </div>
      </div>
    </div>
  </section>
</template>