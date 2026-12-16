<script setup>
import aboutUsImage from '../../assets/landingicon/Design-team-bro-green.webp'
import aboutUsImageDark from '../../assets/landingicon/Design-team-bro-yellow.webp'
import { BRAND_NAME } from '../../data/landingContent'
import SectionHeading from './SectionHeading.vue'

defineProps({
  isDark: { type: Boolean, default: false },
})
</script>

<template>
  <section id="tentang-kami" class="scroll-mt-20 bg-white py-16 dark:bg-gray-950 sm:py-24">
    <div class="mx-auto max-w-6xl px-4 sm:px-6">
      <SectionHeading
        title="Tentang Kami"
        :subtitle="`Mengenal lebih dekat ${BRAND_NAME} dan misi kami untuk memajukan pendidikan Indonesia.`"
      />

      <div class="mt-12 grid items-center gap-12 lg:grid-cols-2">
        <div class="space-y-6" data-aos="fade-right">
          <h3 class="text-2xl font-bold text-gray-900 dark:text-white">
            Membangun Ekosistem Pendidikan yang Lebih Efisien
          </h3>
          <p class="text-base leading-relaxed text-gray-600 dark:text-gray-300">
            {{ BRAND_NAME }} lahir dari kepedulian terhadap beban administrasi yang dihadapi oleh para pendidik di Indonesia. Kami percaya bahwa waktu guru lebih berharga jika digunakan untuk mendidik dan membimbing siswa, bukan tenggelam dalam tumpukan kertas dan rekap data manual.
          </p>
          <p class="text-base leading-relaxed text-gray-600 dark:text-gray-300">
            Kami mengembangkan platform yang tidak hanya memodernisasi administrasi, tetapi juga mendukung pembelajaran akademik secara terintegrasi.
          </p>
          <div class="grid gap-4 pt-4 sm:grid-cols-2">
            <div class="rounded-xl border border-emerald-100 bg-emerald-50 p-5 dark:border-emerald-900 dark:bg-emerald-950/30">
              <h4 class="font-bold text-emerald-800 dark:text-emerald-300">Visi</h4>
              <p class="mt-2 text-sm text-emerald-700 dark:text-emerald-400">
                Menjadi platform digitalisasi sekolah terdepan yang memberdayakan pendidik dan institusi pendidikan.
              </p>
            </div>
            <div class="rounded-xl border border-emerald-100 bg-emerald-50 p-5 dark:border-emerald-900 dark:bg-emerald-950/30">
              <h4 class="font-bold text-emerald-800 dark:text-emerald-300">Misi</h4>
              <p class="mt-2 text-sm text-emerald-700 dark:text-emerald-400">
                Menyederhanakan administrasi sekolah dan memperlancar proses belajar mengajar melalui teknologi yang inklusif.
              </p>
            </div>
          </div>
        </div>

        <div class="relative flex items-center justify-center lg:justify-end" data-aos="fade-left">
          <img
            :src="isDark ? aboutUsImageDark : aboutUsImage"
            alt="Tim pengembang SkoolaGo sedang berdiskusi"
            class="h-auto w-full max-w-md object-contain"
            loading="lazy"
            decoding="async"
          />
        </div>
      </div>
    </div>
  </section>
</template>