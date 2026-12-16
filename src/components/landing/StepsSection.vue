<script setup>
import { STEPS } from '../../data/landingContent'
import SectionHeading from './SectionHeading.vue'
</script>

<template>
  <section class="bg-emerald-50/70 py-16 dark:bg-gray-900 sm:py-24">
    <div class="mx-auto max-w-6xl px-4 sm:px-6">
      <SectionHeading title="Pendekatan Kami" />

      <div class="mt-12 grid gap-10 md:grid-cols-3">
        <article
          v-for="step in STEPS"
          :key="step.title"
          class="flex flex-col items-center text-center"
        >
          <span class="flex h-28 w-28 items-center justify-center rounded-3xl bg-white text-emerald-700 shadow-sm dark:bg-gray-800 dark:text-emerald-400">
            <component :is="step.icon" class="h-12 w-12" aria-hidden="true" />
          </span>
          <h3 class="mt-5 text-lg font-bold text-gray-900 dark:text-white">{{ step.title }}</h3>
          <p class="mt-2 max-w-xs text-sm leading-relaxed text-gray-600 dark:text-gray-300">
            {{ step.description }}
          </p>
        </article>
      </div>
    </div>
  </section>
</template>