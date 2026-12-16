<script setup>
import { ref, computed } from 'vue'
import { useTheme } from '@/composables/useTheme'
import { RouterLink } from 'vue-router'
import { Bars3Icon, MoonIcon, SunIcon, XMarkIcon } from '@heroicons/vue/24/outline'
import logoBrand from '../../assets/landingicon/skoolago_typograph_brand.webp'
import { BRAND_NAME, LOGIN_PATH, NAV_ITEMS } from '../../data/landingContent'

const mobileMenuOpen = ref(false)
const { theme, toggleTheme } = useTheme()
const isDark = computed(() => theme.value === 'dark')
</script>

<template>
  <header class="sticky top-0 z-50 px-4 pt-3 sm:px-6">
    <nav
      class="mx-auto flex max-w-6xl items-center justify-between rounded-full border border-gray-100 bg-white px-4 py-2.5 shadow-md dark:border-gray-800 dark:bg-gray-900 sm:px-6"
      aria-label="Navigasi utama"
    >
      <RouterLink to="/" class="flex items-center" :aria-label="`${BRAND_NAME} beranda`">
        <img :src="logoBrand" :alt="`Logo ${BRAND_NAME}`" class="h-10 w-auto object-contain" />
      </RouterLink>

      <ul class="hidden items-center gap-8 md:flex">
        <li v-for="item in NAV_ITEMS" :key="item.href">
          <a
            :href="item.href"
            class="rounded-sm text-sm font-medium text-gray-600 transition hover:text-emerald-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 dark:text-gray-300 dark:hover:text-emerald-400"
          >
            {{ item.label }}
          </a>
        </li>
      </ul>

      <div class="flex items-center gap-2">
        <button
          type="button"
          @click="toggleTheme"
          :aria-label="isDark ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'"
          :aria-pressed="isDark"
          class="rounded-full p-2 text-gray-600 transition hover:bg-gray-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 dark:text-gray-300 dark:hover:bg-gray-800"
        >
          <SunIcon v-if="isDark" class="h-5 w-5" aria-hidden="true" />
          <MoonIcon v-else class="h-5 w-5" aria-hidden="true" />
        </button>

        <RouterLink
          :to="LOGIN_PATH"
          class="rounded-full bg-emerald-700 px-5 py-2 text-sm font-semibold text-white transition hover:bg-emerald-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
        >
          Masuk
        </RouterLink>

        <button
          type="button"
          @click="mobileMenuOpen = !mobileMenuOpen"
          :aria-label="mobileMenuOpen ? 'Tutup menu' : 'Buka menu'"
          :aria-expanded="mobileMenuOpen"
          aria-controls="mobile-menu"
          class="rounded-full p-2 text-gray-600 transition hover:bg-gray-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 dark:text-gray-300 dark:hover:bg-gray-800 md:hidden"
        >
          <XMarkIcon v-if="mobileMenuOpen" class="h-6 w-6" aria-hidden="true" />
          <Bars3Icon v-else class="h-6 w-6" aria-hidden="true" />
        </button>
      </div>
    </nav>

    <div
      v-if="mobileMenuOpen"
      id="mobile-menu"
      class="mx-auto mt-2 max-w-6xl rounded-3xl border border-gray-100 bg-white p-2 shadow-md dark:border-gray-800 dark:bg-gray-900 md:hidden"
    >
      <ul class="space-y-1">
        <li v-for="item in NAV_ITEMS" :key="item.href">
          <a
            :href="item.href"
            @click="mobileMenuOpen = false"
            class="block rounded-2xl px-4 py-2.5 text-base font-medium text-gray-700 hover:bg-emerald-50 hover:text-emerald-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 dark:text-gray-200 dark:hover:bg-gray-800 dark:hover:text-emerald-400"
          >
            {{ item.label }}
          </a>
        </li>
      </ul>
    </div>
  </header>
</template>