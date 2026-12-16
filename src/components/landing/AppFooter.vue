<script setup>
import { RouterLink } from 'vue-router'
import { EnvelopeIcon, MapPinIcon, PhoneIcon } from '@heroicons/vue/24/outline'
import logoBrand from '../../assets/landingicon/skoolago_typograph_brand.webp'
import { ADDRESS, BRAND_NAME, CONTACT_EMAIL, CONTACT_PHONE } from '../../data/landingContent'

const currentYear = new Date().getFullYear()
</script>

<template>
  <footer class="bg-emerald-900 dark:bg-emerald-950">
    <div class="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
      <div>
        <RouterLink to="/" class="flex items-center">
          <img :src="logoBrand" :alt="`Logo ${BRAND_NAME}`" class="h-10 w-auto object-contain" />
        </RouterLink>
        <p class="mt-4 max-w-xs text-sm leading-relaxed text-emerald-100">
          Platform untuk guru dan sekolah mengelola kelas, nilai, presensi, dan bahan ajar dalam satu tempat.
        </p>
        <ul class="mt-5 space-y-2 text-sm text-emerald-100">
          <li class="flex items-center gap-2">
            <EnvelopeIcon class="h-4 w-4" aria-hidden="true" />
            <a :href="`mailto:${CONTACT_EMAIL}`" class="hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
              {{ CONTACT_EMAIL }}
            </a>
          </li>
          <li class="flex items-center gap-2">
            <PhoneIcon class="h-4 w-4" aria-hidden="true" />
            <span>{{ CONTACT_PHONE }}</span>
          </li>
          <li class="flex items-center gap-2">
            <MapPinIcon class="h-4 w-4" aria-hidden="true" />
            <span>{{ ADDRESS }}</span>
          </li>
        </ul>
      </div>

      <div>
        <h3 class="text-sm font-bold text-white">Layanan</h3>
        <ul class="mt-4 space-y-2.5 text-sm text-emerald-100">
          <li><a href="#fitur" class="hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">Manajemen Kelas</a></li>
          <li><a href="#fitur" class="hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">Ujian CBT</a></li>
          <li><a href="#fitur" class="hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">Jurnal Mengajar</a></li>
        </ul>
      </div>

      <div>
        <h3 class="text-sm font-bold text-white">Perusahaan</h3>
        <ul class="mt-4 space-y-2.5 text-sm text-emerald-100">
          <li><a href="#tentang-kami" class="hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">Tentang Kami</a></li>
          <li><a href="#harga" class="hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">Minta Demo</a></li>
        </ul>
      </div>

      <div>
        <h3 class="text-sm font-bold text-white">Bantuan</h3>
        <ul class="mt-4 space-y-2.5 text-sm text-emerald-100">
          <li><a href="#faq" class="hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">FAQ</a></li>
          <li><RouterLink to="/privasi" class="hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">Kebijakan Privasi</RouterLink></li>
          <li><RouterLink to="/syarat-ketentuan" class="hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">Syarat dan Ketentuan</RouterLink></li>
        </ul>
      </div>
    </div>

    <div class="border-t border-emerald-800 dark:border-emerald-900">
      <p class="mx-auto max-w-6xl px-4 py-5 text-center text-xs text-emerald-200 sm:px-6">
        &copy; {{ currentYear }} {{ BRAND_NAME }}. All Rights Reserved.
      </p>
    </div>
  </footer>
</template>