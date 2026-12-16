<script setup>
defineProps({
  title: { type: String, required: true },
  subtitle: { type: String, default: '' },
})
</script>

<template>
  <div class="mx-auto max-w-2xl text-center" data-aos="fade-up">
    <h2 class="text-2xl font-bold tracking-tight text-gray-900 dark:text-white sm:text-3xl">
      {{ title }}
    </h2>
    <p v-if="subtitle" class="mt-3 text-sm leading-relaxed text-gray-500 dark:text-gray-400">
      {{ subtitle }}
    </p>
  </div>
</template>