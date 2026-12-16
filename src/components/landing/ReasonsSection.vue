<script setup>
import { REASONS } from '../../data/landingContent'
import SectionHeading from './SectionHeading.vue'
</script>

<template>
  <section class="bg-white pb-16 dark:bg-gray-950 sm:pb-24">
    <div class="mx-auto max-w-6xl px-4 sm:px-6">
      <SectionHeading title="Mengapa Memilih Kami?" />

      <div class="mt-10 grid gap-5 md:grid-cols-5">
        <article
          v-for="(r, i) in REASONS"
          :key="r.title"
          class="rounded-2xl bg-gray-100 p-6 dark:bg-gray-900 sm:p-8"
          :class="i === 0 || i === 3 ? 'md:col-span-3' : 'md:col-span-2'"
          data-aos="fade-up"
        >
          <h3 class="text-lg font-bold text-gray-900 dark:text-white">{{ r.title }}</h3>
          <p class="mt-2 text-sm leading-relaxed text-gray-600 dark:text-gray-300">
            {{ r.description }}
          </p>
        </article>
      </div>
    </div>
  </section>
</template>