<script setup>
import { CheckCircleIcon } from '@heroicons/vue/24/outline'
import { useContactForm } from '../../composables/useContactForm'
import { BRAND_NAME, SOURCE_OPTIONS } from '../../data/landingContent'
import BaseInput from './BaseInput.vue'
import SectionHeading from './SectionHeading.vue'

const submitToApi = async (payload) => {
  // example: await fetch('/api/contact', { method: 'POST', body: JSON.stringify(payload) })
  console.log('Form kontak:', payload)
}

const { formValues, isSubmitting, isSubmitted, errorMessage, handleSubmit, reset } =
  useContactForm(submitToApi)

const resend = () => {
  reset()
  // isSubmitted direset melalui handler khusus, override di sini
}
</script>

<template>
  <section id="harga" class="scroll-mt-20 bg-emerald-50/70 py-16 dark:bg-gray-900 sm:py-24">
    <div class="mx-auto max-w-xl px-4 sm:px-6">
      <SectionHeading
        title="Minta Penawaran dan Demo Gratis"
        subtitle="Guru bisa mulai gratis. Untuk sekolah, biaya disesuaikan. Isi formulir ini dan tim kami akan menghubungi Anda."
      />

      <div
        v-if="isSubmitted"
        class="mt-10 rounded-2xl border border-emerald-200 bg-white p-8 text-center dark:border-emerald-800 dark:bg-gray-800"
      >
        <CheckCircleIcon class="mx-auto h-10 w-10 text-emerald-700" aria-hidden="true" />
        <p class="mt-3 text-lg font-bold text-gray-900 dark:text-white">
          Terima kasih, data Anda sudah terkirim
        </p>
        <p class="mt-1 text-sm text-gray-600 dark:text-gray-300">
          Tim kami akan menghubungi Anda secepatnya.
        </p>
        <button
          type="button"
          @click="resend"
          class="mt-5 text-sm font-semibold text-emerald-700 underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 dark:text-emerald-400"
        >
          Kirim data lain
        </button>
      </div>

      <form v-else @submit.prevent="handleSubmit" class="mt-10 space-y-5" novalidate>
        <BaseInput
          id="contact-name"
          v-model="formValues.name"
          label="Nama Lengkap"
          autocomplete="name"
          required
        />
        <BaseInput
          id="contact-email"
          v-model="formValues.email"
          type="email"
          label="Email"
          autocomplete="email"
          required
        />
        <BaseInput
          id="contact-whatsapp"
          v-model="formValues.whatsapp"
          type="tel"
          label="No. WhatsApp"
          placeholder="08xxxxxxxxxx"
          autocomplete="tel"
          required
        />
        <BaseInput
          id="contact-school"
          v-model="formValues.school"
          label="Nama Sekolah"
          autocomplete="organization"
          required
        />
        <BaseInput
          id="contact-position"
          v-model="formValues.position"
          label="Posisi dan Jabatan"
          autocomplete="organization-title"
          required
        />

        <div>
          <label for="contact-source" class="block text-sm font-semibold text-gray-800 dark:text-gray-200">
            Dari mana Anda mengetahui {{ BRAND_NAME }}?
          </label>
          <select
            id="contact-source"
            v-model="formValues.source"
            required
            class="mt-2 block w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
          >
            <option value="" disabled>Pilih salah satu</option>
            <option v-for="o in SOURCE_OPTIONS" :key="o" :value="o">{{ o }}</option>
          </select>
        </div>

        <p v-if="errorMessage" role="alert" class="text-sm text-red-600 dark:text-red-400">
          {{ errorMessage }}
        </p>

        <div class="flex flex-col items-center gap-3 pt-2">
          <p class="text-center text-xs text-gray-500 dark:text-gray-400">
            Setelah dikirim, tim kami akan menghubungi Anda.
          </p>
          <button
            type="submit"
            :disabled="isSubmitting"
            class="rounded-full bg-emerald-700 px-10 py-3 text-base font-semibold text-white transition hover:bg-emerald-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {{ isSubmitting ? 'Mengirim...' : 'Kirim' }}
          </button>
        </div>
      </form>
    </div>
  </section>
</template>