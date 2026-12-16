<script setup>
import { FEATURES } from '../../data/landingContent'
import SectionHeading from './SectionHeading.vue'
</script>

<template>
  <section id="fitur" class="scroll-mt-20 bg-emerald-50/70 py-16 dark:bg-gray-900 sm:py-24">
    <div class="mx-auto max-w-6xl px-4 sm:px-6">
      <SectionHeading title="Solusi Digital untuk Sekolah Anda" />

      <div class="mt-12 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
        <article
          v-for="f in FEATURES"
          :key="f.title"
          class="flex flex-col items-center text-center"
          data-aos="fade-up"
        >
          <span class="flex h-20 w-20 items-center justify-center rounded-full bg-white text-emerald-700 shadow-sm dark:bg-gray-800 dark:text-emerald-400">
            <component :is="f.icon" class="h-9 w-9" aria-hidden="true" />
          </span>
          <h3 class="mt-5 text-lg font-bold text-gray-900 dark:text-white">{{ f.title }}</h3>
          <p class="mt-2 max-w-xs text-sm leading-relaxed text-gray-600 dark:text-gray-300">
            {{ f.description }}
          </p>
        </article>

        <aside class="flex flex-col justify-center rounded-3xl bg-emerald-700 p-6 text-white sm:p-8">
          <h3 class="text-xl font-bold">Belum menemukan yang Anda cari?</h3>
          <p class="mt-2 text-sm text-emerald-50">
            Kami siap membantu.
            <a href="#harga" class="font-semibold underline underline-offset-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
              Hubungi kami
            </a>
          </p>
        </aside>
      </div>
    </div>
  </section>
</template>