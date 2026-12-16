<script setup>
import { ref } from 'vue'
import { ChevronDownIcon } from '@heroicons/vue/24/outline'
import { FAQS } from '../../data/landingContent'
import SectionHeading from './SectionHeading.vue'

const openFaqIndex = ref(0)

const toggleFaq = (i) => {
  openFaqIndex.value = openFaqIndex.value === i ? null : i
}
</script>

<template>
  <section id="faq" class="scroll-mt-20 bg-white py-16 dark:bg-gray-950 sm:py-24">
    <div class="mx-auto max-w-6xl px-4 sm:px-6">
      <SectionHeading title="Pertanyaan yang Sering Diajukan" />

      <div class="mt-10 grid items-start gap-4 md:grid-cols-2">
        <div
          v-for="(faq, i) in FAQS"
          :key="faq.question"
          class="rounded-xl border border-gray-200 bg-white transition hover:border-emerald-300 dark:border-gray-800 dark:bg-gray-900 dark:hover:border-emerald-700"
        >
          <h3>
            <button
              type="button"
              :id="`faq-trigger-${i}`"
              :aria-expanded="openFaqIndex === i"
              :aria-controls="`faq-panel-${i}`"
              @click="toggleFaq(i)"
              class="flex w-full items-center justify-between gap-4 rounded-xl px-5 py-4 text-left text-sm font-semibold text-gray-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 dark:text-gray-100"
            >
              {{ faq.question }}
              <ChevronDownIcon
                class="h-5 w-5 shrink-0 text-gray-500 transition-transform"
                :class="{ 'rotate-180': openFaqIndex === i }"
                aria-hidden="true"
              />
            </button>
          </h3>
          <div
            v-if="openFaqIndex === i"
            :id="`faq-panel-${i}`"
            role="region"
            :aria-labelledby="`faq-trigger-${i}`"
            class="px-5 pb-4 text-sm leading-relaxed text-gray-600 dark:text-gray-300"
          >
            {{ faq.answer }}
          </div>
        </div>
      </div>
    </div>
  </section>
</template>