<script setup>
import { onMounted, onBeforeUnmount } from 'vue'
import AOS from 'aos'
import 'aos/dist/aos.css'

import { useTheme } from '../composables/useTheme'
import AppNavbar from '../components/landing/AppNavbar.vue'
import HeroSection from '../components/landing/HeroSection.vue'
import AboutSection from '../components/landing/AboutSection.vue'
import FeaturesSection from '../components/landing/FeaturesSection.vue'
import ReasonsSection from '../components/landing/ReasonsSection.vue'
import StepsSection from '../components/landing/StepsSection.vue'
import FaqSection from '../components/landing/FaqSection.vue'
import ContactFormSection from '../components/landing/ContactFormSection.vue'
import CtaSection from '../components/landing/CtaSection.vue'
import AppFooter from '../components/landing/AppFooter.vue'

const { theme, toggleTheme } = useTheme()

const isDark = () => theme.value === 'dark'

onMounted(() => {
  const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  AOS.init({
    duration: 600,
    once: true,
    offset: 50,
    disable: prefersReduced,
  })
})

onBeforeUnmount(() => {
  AOS.refreshHard()
})
</script>

<template>
  <div class="min-h-screen bg-white font-sans text-gray-900 antialiased transition-colors dark:bg-gray-950 dark:text-gray-100 dark:[color-scheme:dark]">
    <AppNavbar :is-dark="isDark()" @toggle-theme="toggleTheme" />

    <main>
      <HeroSection :is-dark="isDark()" />
      <AboutSection :is-dark="isDark()" />
      <FeaturesSection />
      <ReasonsSection />
      <StepsSection />
      <FaqSection />
      <ContactFormSection />
      <CtaSection :is-dark="isDark()" />
    </main>

    <AppFooter />
  </div>
</template>