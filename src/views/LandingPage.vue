<script>
import { RouterLink } from 'vue-router'
import AOS from 'aos'
import 'aos/dist/aos.css'

import heroBg from '../assets/hero/Teaching-bro-green.png'
import heroBgDark from '../assets/hero/Teaching-bro-yellow.png'
import logoBrand from '../assets/skoolago_typograph_brand.png'
import ctaLeft from '../assets/landingicon/college class-bro-green.png'
import ctaLeftDark from '../assets/landingicon/college class-bro-yellow.png'
import ctaRight from '../assets/landingicon/Work in progress-bro-green.png'
import ctaRightDark from '../assets/landingicon/Work in progress-bro-yellow.png'
import aboutUsImage from '../assets/Designteam-bro-green.png'
import aboutUsImageDark from '../assets/Designteam-bro-yellow.png'

import {
  ArrowRightIcon,
  BookOpenIcon,
  CalendarDaysIcon,
  CheckCircleIcon,
  ChevronDownIcon,
  ClipboardDocumentCheckIcon,
  LifebuoyIcon,
  EnvelopeIcon,
  Bars3Icon,
  ChatBubbleLeftRightIcon,
  MoonIcon,
  PhoneIcon,
  MapPinIcon,
  RocketLaunchIcon,
  DocumentTextIcon,
  ShieldCheckIcon,
  RectangleStackIcon,
  SunIcon,
  UsersIcon,
  XMarkIcon,
} from '@heroicons/vue/24/outline'

const LOGIN_PATH = '/pilih-portal'
const BRAND_NAME = 'SkoolaGo'
const CONTACT_EMAIL = 'support@skoolago.com'
const CONTACT_PHONE = '+62 858-6444-3850'
const ADDRESSES = 'Ngaglik, Sleman, Daerah Istimewa Yogyakarta'
const THEME_KEY = 'skoolago-theme'

const ASSETS = {
  heroBackground: '',
  hero: heroBg,
  heroDark: heroBgDark,
  logo: logoBrand,
  logoDark: '',
  ctaLeft,
  ctaLeftDark,
  ctaRight,
  ctaRightDark,
  aboutUs: aboutUsImage,
  aboutUsDark: aboutUsImageDark,
}

const getInitialTheme = () => {
  if (typeof window === 'undefined') return 'light'
  try {
    const stored = window.localStorage.getItem(THEME_KEY)
    if (stored === 'light' || stored === 'dark') return stored
  } catch { /* ignore */ }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

const NAV_ITEMS = [
  { label: 'Tentang Kami', href: '#tentang-kami' },
  { label: 'Fitur', href: '#fitur' },
  { label: 'FAQ', href: '#faq' },
  { label: 'Harga', href: '#harga' },
]

const HERO_POINTS = [
  'Kelas, nilai, dan presensi dalam satu tempat',
  'Analisis AI untuk melihat siswa yang perlu dibantu',
  'Cocok untuk guru mandiri maupun seluruh sekolah',
]

const FEATURES = [
  { icon: CalendarDaysIcon, title: 'Jadwal Mengajar', description: 'Memantau jadwal kegiatan belajar mengajar harian secara terstruktur.' },
  { icon: DocumentTextIcon, title: 'Jurnal Mengajar', description: 'Mencatat laporan dan catatan harian aktivitas pembelajaran di kelas dengan mudah.' },
  { icon: ClipboardDocumentCheckIcon, title: 'Ujian', description: 'Mengelola dan mendistribusikan evaluasi pembelajaran kepada siswa secara digital.' },
  { icon: BookOpenIcon, title: 'Materi Bahan Ajar', description: 'Menyediakan dan membagikan sumber belajar digital untuk mendukung proses KBM.' },
  { icon: ShieldCheckIcon, title: 'Manajemen Sekolah', description: 'Pengaturan profil dan informasi dasar operasional sekolah.' },
  { icon: RectangleStackIcon, title: 'Manajemen Akademik', description: 'Pengaturan kurikulum, tahun ajaran, dan struktur pembelajaran.' },
  { icon: UsersIcon, title: 'Manajemen Kelas & Siswa', description: 'Pengelolaan data rombongan belajar, penempatan kelas, dan data induk siswa.' },
  { icon: DocumentTextIcon, title: 'Kelola Jurnal & Soal Ujian', description: 'Pengawasan terhadap jurnal guru serta pengelolaan bank soal dan jadwal ujian sekolah.' },
]

const REASONS = [
  { title: 'Sesuai Kebutuhan Sekolah Anda', description: 'Pengaturan kelas, format rapor, dan hak akses bisa disesuaikan untuk jenjang SD, SMP, SMA, hingga SMK.' },
  { title: 'Pendampingan oleh Tim Berpengalaman', description: 'Tim kami membantu migrasi data dan melatih guru agar semua orang nyaman memakai platform sejak hari pertama.' },
  { title: 'Hemat Waktu Guru dan Staf', description: 'Input data cukup sekali. Rekap, rapor, dan laporan tersusun otomatis sehingga guru punya lebih banyak waktu untuk mengajar.' },
  { title: 'Data Aman dan Terkontrol', description: 'Akses dibatasi berdasarkan peran: guru, kepala sekolah, dan admin hanya melihat data yang menjadi tanggung jawabnya.' },
]

const STEPS = [
  { icon: ChatBubbleLeftRightIcon, title: 'Konsultasi Awal', description: 'Kami mendengar kebutuhan dan kebiasaan kerja sekolah Anda, lalu menyusun rencana penerapan yang realistis.' },
  { icon: RocketLaunchIcon, title: 'Penerapan Platform', description: 'Data siswa dan guru dipindahkan, akun dibuat, dan guru dilatih langsung sampai siap dipakai di kelas.' },
  { icon: LifebuoyIcon, title: 'Dukungan Berkelanjutan', description: 'Tim kami tetap tersedia untuk pertanyaan, pembaruan fitur, dan evaluasi pemakaian secara berkala.' },
]

const FAQS = [
  { question: `Apa itu ${BRAND_NAME}?`, answer: `${BRAND_NAME} adalah platform untuk guru dan sekolah dalam mengelola kelas, nilai, presensi, rapor, dan bahan ajar digital dari satu akun.` },
  { question: 'Siapa saja yang bisa memakai platform ini?', answer: 'Guru yang ingin memakai secara mandiri, maupun sekolah yang ingin memakainya untuk seluruh guru, staf, dan siswa.' },
  { question: 'Berapa biaya berlangganan?', answer: 'Guru bisa mulai gratis. Untuk sekolah, biaya disesuaikan dengan jumlah guru dan siswa. Isi formulir di bawah dan tim kami akan mengirimkan penawaran.' },
  { question: 'Apakah data siswa aman?', answer: 'Akses data dibatasi berdasarkan peran, sehingga setiap pengguna hanya melihat data yang menjadi tanggung jawabnya.' },
  { question: 'Berapa lama proses penerapan di sekolah?', answer: 'Tergantung jumlah data dan guru yang terlibat. Dalam konsultasi awal, kami akan memberi perkiraan waktu yang sesuai dengan sekolah Anda.' },
  { question: 'Apakah bisa dipakai lewat ponsel?', answer: 'Ya. Tampilan menyesuaikan layar sehingga bisa dibuka dari ponsel, tablet, maupun komputer.' },
]

const SOURCE_OPTIONS = [
  'Instagram',
  'LinkedIn',
  'Pencarian Google',
  'Rekomendasi rekan atau sekolah lain',
  'Lainnya',
]

const initialForm = {
  name: '',
  email: '',
  whatsapp: '',
  school: '',
  position: '',
  source: '',
}

export default {
  name: 'LandingPage',

  components: {
    RouterLink,
    ArrowRightIcon,
    BookOpenIcon,
    CalendarDaysIcon,
    CheckCircleIcon,
    ChevronDownIcon,
    ClipboardDocumentCheckIcon,
    LifebuoyIcon,
    EnvelopeIcon,
    Bars3Icon,
    ChatBubbleLeftRightIcon,
    MoonIcon,
    PhoneIcon,
    MapPinIcon,
    RocketLaunchIcon,
    DocumentTextIcon,
    ShieldCheckIcon,
    RectangleStackIcon,
    SunIcon,
    UsersIcon,
    XMarkIcon,
  },

  data() {
    return {
      LOGIN_PATH,
      BRAND_NAME,
      CONTACT_EMAIL,
      CONTACT_PHONE,
      ADDRESSES,
      ASSETS,
      NAV_ITEMS,
      HERO_POINTS,
      FEATURES,
      REASONS,
      STEPS,
      FAQS,
      SOURCE_OPTIONS,

      theme: getInitialTheme(),

      mobileMenuOpen: false,
      openFaqIndex: 0, 

      formValues: { ...initialForm },
      isSubmitted: false,

      theme: getInitialTheme(),
      mobileMenuOpen: false,
      openFaqIndex: 0,
      formValues: { ...initialForm },
      isSubmitted: false,
    }
  },

  computed: {
    isDark() {
      return this.theme === 'dark'
    },
  },

  mounted() {
    AOS.init({ duration: 800, once: false, offset: 50 })
  },

  methods: {
    toggleTheme() {
      this.theme = this.theme === 'dark' ? 'light' : 'dark'
      try {
        window.localStorage.setItem(THEME_KEY, this.theme)
      } catch { /* ignore */ }
    },

    handleSubmit() {
      console.log('Form kontak:', this.formValues)
      this.isSubmitted = true
      this.formValues = { ...initialForm }
    },
  },
  watch: {
    isDark: {
      handler(newVal) {
        if (typeof document !== 'undefined') {
          if (newVal) {
            document.documentElement.classList.add('dark')
          } else {
            document.documentElement.classList.remove('dark')
          }
        }
      },
      immediate: true 
    }
  },
}
</script>

<template>
     <div class="min-h-screen scroll-smooth bg-white font-sans text-gray-900 antialiased transition-colors dark:bg-gray-950 dark:text-gray-100 dark:[color-scheme:dark]">
      <header class="sticky top-0 z-50 px-4 pt-3 sm:px-6">
        <nav class="mx-auto flex max-w-6xl items-center justify-between rounded-full border border-gray-100 bg-white px-4 py-2.5 shadow-md dark:border-gray-800 dark:bg-gray-900 sm:px-6">
          <RouterLink to="/" class="flex items-center" :aria-label="`${BRAND_NAME} beranda`">
            <img :src="ASSETS.logoDark || ASSETS.logo" :alt="`Logo ${BRAND_NAME}`" class="h-10 w-auto object-contain" />
          </RouterLink>

          <ul class="hidden items-center gap-8 md:flex">
            <li v-for="item in NAV_ITEMS" :key="item.href">
              <a :href="item.href" class="text-sm font-medium text-gray-600 transition hover:text-emerald-600 dark:text-gray-300 dark:hover:text-emerald-400">
                {{ item.label }}
              </a>
            </li>
          </ul>

          <div class="flex items-center gap-2">
            <button type="button" @click="toggleTheme" class="rounded-full p-2 text-gray-600 transition hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800">
              <SunIcon v-if="isDark" class="h-5 w-5" />
              <MoonIcon v-else class="h-5 w-5" />
            </button>

            <RouterLink :to="LOGIN_PATH" class="rounded-full bg-emerald-600 px-5 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700">
              Masuk
            </RouterLink>

            <button type="button" @click="mobileMenuOpen = !mobileMenuOpen" class="rounded-full p-2 text-gray-600 transition hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800 md:hidden">
              <XMarkIcon v-if="mobileMenuOpen" class="h-6 w-6" />
              <Bars3Icon v-else class="h-6 w-6" />
            </button>
          </div>
        </nav>

        <div v-if="mobileMenuOpen" class="mx-auto mt-2 max-w-6xl rounded-3xl border border-gray-100 bg-white p-2 shadow-md dark:border-gray-800 dark:bg-gray-900 md:hidden">
          <ul class="space-y-1">
            <li v-for="item in NAV_ITEMS" :key="item.href">
              <a :href="item.href" @click="mobileMenuOpen = false" class="block rounded-2xl px-4 py-2.5 text-base font-medium text-gray-700 hover:bg-emerald-50 hover:text-emerald-700 dark:text-gray-200 dark:hover:bg-gray-800 dark:hover:text-emerald-400">
                {{ item.label }}
              </a>
            </li>
          </ul>
        </div>
      </header>

      <main>
        <!-- HERO -->
        <section class="relative -mt-[68px] min-h-[640px] overflow-hidden bg-gradient-to-b from-emerald-100 via-emerald-50 to-white pt-[68px] dark:from-emerald-950 dark:via-gray-900 dark:to-gray-950 lg:min-h-[760px]">
          <svg v-if="!ASSETS.heroBackground" class="absolute inset-x-0 bottom-0 h-16 w-full text-white dark:text-gray-950 sm:h-20" viewBox="0 0 1440 120" preserveAspectRatio="none">
            <path fill="currentColor" d="M0,80 C240,10 480,10 720,60 C960,110 1200,110 1440,50 L1440,120 L0,120 Z" />
          </svg>

          <template v-if="ASSETS.hero">
            <img :src="ASSETS.hero" :alt="`Guru dan siswa memakai ${BRAND_NAME}`" class="pointer-events-none absolute bottom-0 right-0 z-0 h-[300px] w-auto max-w-none dark:hidden sm:h-[400px] lg:right-[4%] lg:h-[620px]" />
            <img v-if="ASSETS.heroDark" :src="ASSETS.heroDark" :alt="`Guru dan siswa memakai ${BRAND_NAME}`" class="pointer-events-none absolute bottom-0 right-0 z-0 hidden h-[300px] w-auto max-w-none dark:block sm:h-[400px] lg:right-[4%] lg:h-[620px]" />
          </template>

          <div class="relative z-10 mx-auto max-w-6xl px-4 pb-80 pt-12 sm:px-6 sm:pb-96 lg:pb-40 lg:pt-20">
            <div class="max-w-xl" data-aos="fade-left">
              <p class="text-sm font-semibold text-emerald-700 dark:text-emerald-400">#GuruLebihFokus</p>
              <h1 class="mt-3 text-3xl font-extrabold leading-tight tracking-tight text-gray-900 dark:text-white sm:text-4xl lg:text-5xl">
                Ringankan Administrasi Kelas, Tingkatkan Kualitas Mengajar
              </h1>

              <ul class="mt-6 space-y-2.5">
                <li v-for="point in HERO_POINTS" :key="point" class="flex items-start gap-2.5 text-sm text-gray-700 dark:text-gray-300 sm:text-base">
                  <CheckCircleIcon class="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                  {{ point }}
                </li>
              </ul>

              <div class="mt-8 flex flex-col gap-3 sm:flex-row">
                <RouterLink :to="LOGIN_PATH" class="inline-flex items-center justify-center gap-2 rounded-full bg-emerald-600 px-7 py-3 text-base font-semibold text-white shadow-sm transition hover:bg-emerald-700">
                  Mulai Sekarang
                  <ArrowRightIcon class="h-5 w-5" />
                </RouterLink>
                <a href="#fitur" class="inline-flex items-center justify-center rounded-full border border-emerald-600 bg-white px-7 py-3 text-base font-semibold text-emerald-700 transition hover:bg-emerald-50 dark:border-emerald-500 dark:bg-transparent dark:text-emerald-300 dark:hover:bg-emerald-950">
                  Pelajari Fitur
                </a>
              </div>
            </div>
          </div>
        </section>

        <section id="tentang-kami" class="scroll-mt-20 bg-white py-16 dark:bg-gray-950 sm:py-24">
          <div class="mx-auto max-w-6xl px-4 sm:px-6">
            <div class="mx-auto max-w-2xl text-center" data-aos="fade-up">
              <h2 class="text-2xl font-bold tracking-tight text-gray-900 dark:text-white sm:text-3xl">Tentang Kami</h2>
              <p class="mt-3 text-sm leading-relaxed text-gray-500 dark:text-gray-400">Mengenal lebih dekat {{ BRAND_NAME }} dan misi kami untuk memajukan pendidikan Indonesia.</p>
            </div>

            <div class="mt-12 grid items-center gap-12 lg:grid-cols-2">
              <div class="space-y-6" data-aos="fade-right">
                <h3 class="text-2xl font-bold text-gray-900 dark:text-white">Membangun Ekosistem Pendidikan yang Lebih Efisien</h3>
                <p class="text-base leading-relaxed text-gray-600 dark:text-gray-300">
                  {{ BRAND_NAME }} lahir dari kepedulian terhadap beban administrasi yang dihadapi oleh para pendidik di Indonesia. Kami percaya bahwa waktu guru lebih berharga jika digunakan untuk mendidik dan membimbing siswa, bukan tenggelam dalam tumpukan kertas dan rekap data manual.
                </p>
                <p class="text-base leading-relaxed text-gray-600 dark:text-gray-300">
                  Kami mengembangkan platform yang tidak hanya memodernisasi administrasi, tetapi juga mendukung pembelajaran akademik secara terintegrasi.
                </p>
                <div class="grid gap-4 pt-4 sm:grid-cols-2">
                  <div class="rounded-xl border border-emerald-100 bg-emerald-50 p-5 dark:border-emerald-900 dark:bg-emerald-950/30">
                    <h4 class="font-bold text-emerald-800 dark:text-emerald-300">Visi</h4>
                    <p class="mt-2 text-sm text-emerald-700 dark:text-emerald-400">Menjadi platform digitalisasi sekolah terdepan yang memberdayakan pendidik dan institusi pendidikan.</p>
                  </div>
                  <div class="rounded-xl border border-emerald-100 bg-emerald-50 p-5 dark:border-emerald-900 dark:bg-emerald-950/30">
                    <h4 class="font-bold text-emerald-800 dark:text-emerald-300">Misi</h4>
                    <p class="mt-2 text-sm text-emerald-700 dark:text-emerald-400">Menyederhanakan administrasi sekolah dan memperlancar proses belajar mengajar melalui teknologi yang inklusif.</p>
                  </div>
                </div>
              </div>
              <div class="relative flex items-center justify-center lg:justify-end" data-aos="fade-left">
                <img :src="ASSETS.aboutUs" alt="Tim" class="h-auto w-full max-w-md object-contain dark:hidden" />
                <img :src="ASSETS.aboutUsDark" alt="Tim" class="hidden h-auto w-full max-w-md object-contain dark:block" />
              </div>
            </div>
          </div>
        </section>

        <section id="fitur" class="scroll-mt-20 bg-emerald-50/70 py-16 dark:bg-gray-900 sm:py-24">
          <div class="mx-auto max-w-6xl px-4 sm:px-6">
            <div class="mx-auto max-w-2xl text-center" data-aos="fade-up">
              <h2 class="text-2xl font-bold tracking-tight text-gray-900 dark:text-white sm:text-3xl">Solusi Digital untuk Sekolah Anda</h2>
            </div>
            <div class="mt-12 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
              <article v-for="f in FEATURES" :key="f.title" class="flex flex-col items-center text-center" data-aos="zoom-in">
                <span class="flex h-20 w-20 items-center justify-center rounded-full bg-white text-emerald-600 shadow-sm dark:bg-gray-800 dark:text-emerald-400">
                  <component :is="f.icon" class="h-9 w-9" />
                </span>
                <h3 class="mt-5 text-lg font-bold text-gray-900 dark:text-white">{{ f.title }}</h3>
                <p class="mt-2 max-w-xs text-sm leading-relaxed text-gray-600 dark:text-gray-300">{{ f.description }}</p>
              </article>
              <aside class="flex flex-col justify-center rounded-3xl bg-emerald-600 p-6 text-white sm:p-8">
                <h3 class="text-xl font-bold">Belum menemukan yang Anda cari?</h3>
                <p class="mt-2 text-sm text-emerald-50">Kami siap membantu. <a href="#harga" class="font-semibold underline underline-offset-2">Hubungi kami</a></p>
              </aside>
            </div>
          </div>
        </section>

        <section class="bg-white pb-16 dark:bg-gray-950 sm:pb-24">
          <div class="mx-auto max-w-6xl px-4 sm:px-6">
            <div class="mx-auto max-w-2xl text-center" data-aos="fade-up">
              <h2 class="text-2xl font-bold tracking-tight text-gray-900 dark:text-white sm:text-3xl">Mengapa Memilih Kami?</h2>
            </div>
            <div class="mt-10 grid gap-5 md:grid-cols-5">
              <article v-for="(r, i) in REASONS" :key="r.title" class="rounded-2xl bg-gray-100 p-6 dark:bg-gray-900 sm:p-8" :class="i === 0 || i === 3 ? 'md:col-span-3' : 'md:col-span-2'" data-aos="fade-up">
                <h3 class="text-lg font-bold text-gray-900 dark:text-white">{{ r.title }}</h3>
                <p class="mt-2 text-sm leading-relaxed text-gray-600 dark:text-gray-300">{{ r.description }}</p>
              </article>
            </div>
          </div>
        </section>

        <section class="bg-emerald-50/70 py-16 dark:bg-gray-900 sm:py-24">
          <div class="mx-auto max-w-6xl px-4 sm:px-6">
            <div class="mx-auto max-w-2xl text-center" data-aos="fade-up">
              <h2 class="text-2xl font-bold tracking-tight text-gray-900 dark:text-white sm:text-3xl">Pendekatan Kami</h2>
            </div>
            <div class="mt-12 grid gap-10 md:grid-cols-3">
              <article v-for="step in STEPS" :key="step.title" class="flex flex-col items-center text-center">
                <span class="flex h-28 w-28 items-center justify-center rounded-3xl bg-white text-emerald-600 shadow-sm dark:bg-gray-800 dark:text-emerald-400">
                  <component :is="step.icon" class="h-12 w-12" />
                </span>
                <h3 class="mt-5 text-lg font-bold text-gray-900 dark:text-white">{{ step.title }}</h3>
                <p class="mt-2 max-w-xs text-sm leading-relaxed text-gray-600 dark:text-gray-300">{{ step.description }}</p>
              </article>
            </div>
          </div>
        </section>

        <section id="faq" class="scroll-mt-20 bg-white py-16 dark:bg-gray-950 sm:py-24">
          <div class="mx-auto max-w-6xl px-4 sm:px-6">
            <div class="mx-auto max-w-2xl text-center" data-aos="fade-up">
              <h2 class="text-2xl font-bold tracking-tight text-gray-900 dark:text-white sm:text-3xl">Pertanyaan yang Sering Diajukan</h2>
            </div>
            <div class="mt-10 grid items-start gap-4 md:grid-cols-2">
              <div v-for="(faq, i) in FAQS" :key="faq.question" class="rounded-xl border border-gray-200 bg-white transition hover:border-emerald-300 dark:border-gray-800 dark:bg-gray-900 dark:hover:border-emerald-700">
                <h3>
                  <button type="button" @click="openFaqIndex = openFaqIndex === i ? null : i" class="flex w-full items-center justify-between gap-4 rounded-xl px-5 py-4 text-left text-sm font-semibold text-gray-900 dark:text-gray-100">
                    {{ faq.question }}
                    <ChevronDownIcon class="h-5 w-5 shrink-0 text-gray-400 transition-transform" :class="{ 'rotate-180': openFaqIndex === i }" />
                  </button>
                </h3>
                <div v-if="openFaqIndex === i" class="px-5 pb-4 text-sm leading-relaxed text-gray-600 dark:text-gray-300">
                  {{ faq.answer }}
                </div>
              </div>
            </div>
          </div>
        </section>

        <!-- FORM KONTAK -->
        <section id="harga" class="scroll-mt-20 bg-emerald-50/70 py-16 dark:bg-gray-900 sm:py-24">
          <div class="mx-auto max-w-xl px-4 sm:px-6">
            <div class="mx-auto max-w-2xl text-center" data-aos="fade-up">
              <h2 class="text-2xl font-bold tracking-tight text-gray-900 dark:text-white sm:text-3xl">Minta Penawaran dan Demo Gratis</h2>
              <p class="mt-3 text-sm text-gray-500 dark:text-gray-400">Guru bisa mulai gratis. Untuk sekolah, biaya disesuaikan. Isi formulir ini dan tim kami akan menghubungi Anda.</p>
            </div>

            <div v-if="isSubmitted" class="mt-10 rounded-2xl border border-emerald-200 bg-white p-8 text-center dark:border-emerald-800 dark:bg-gray-800">
              <CheckCircleIcon class="mx-auto h-10 w-10 text-emerald-600" />
              <p class="mt-3 text-lg font-bold text-gray-900 dark:text-white">Terima kasih, data Anda sudah terkirim</p>
              <p class="mt-1 text-sm text-gray-600 dark:text-gray-300">Tim kami akan menghubungi Anda secepatnya.</p>
              <button @click="isSubmitted = false" class="mt-5 text-sm font-semibold text-emerald-700 underline dark:text-emerald-400">Kirim data lain</button>
            </div>

            <form v-else @submit.prevent="handleSubmit" class="mt-10 space-y-5">
              <div>
                <label class="block text-sm font-semibold text-gray-800 dark:text-gray-200">Nama Lengkap</label>
                <input v-model="formValues.name" type="text" required class="mt-2 block w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100 focus:border-emerald-600 focus:outline-none focus:ring-2" />
              </div>
              <div>
                <label class="block text-sm font-semibold text-gray-800 dark:text-gray-200">Email</label>
                <input v-model="formValues.email" type="email" required class="mt-2 block w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100 focus:border-emerald-600 focus:outline-none focus:ring-2" />
              </div>
              <div>
                <label class="block text-sm font-semibold text-gray-800 dark:text-gray-200">No. WhatsApp</label>
                <input v-model="formValues.whatsapp" type="tel" required placeholder="08xxxxxxxxxx" class="mt-2 block w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100 focus:border-emerald-600 focus:outline-none focus:ring-2" />
              </div>
              <div>
                <label class="block text-sm font-semibold text-gray-800 dark:text-gray-200">Nama Sekolah</label>
                <input v-model="formValues.school" type="text" required class="mt-2 block w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100 focus:border-emerald-600 focus:outline-none focus:ring-2" />
              </div>
              <div>
                <label class="block text-sm font-semibold text-gray-800 dark:text-gray-200">Posisi dan Jabatan</label>
                <input v-model="formValues.position" type="text" required class="mt-2 block w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100 focus:border-emerald-600 focus:outline-none focus:ring-2" />
              </div>
              <div>
                <label class="block text-sm font-semibold text-gray-800 dark:text-gray-200">Dari mana Anda mengetahui {{ BRAND_NAME }}?</label>
                <select v-model="formValues.source" required class="mt-2 block w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100 focus:border-emerald-600 focus:outline-none focus:ring-2">
                  <option value="" disabled>Pilih salah satu</option>
                  <option v-for="o in SOURCE_OPTIONS" :key="o" :value="o">{{ o }}</option>
                </select>
              </div>
              <div class="flex flex-col items-center gap-3 pt-2">
                <p class="text-center text-xs text-gray-500 dark:text-gray-400">Setelah dikirim, tim kami akan menghubungi Anda.</p>
                <button type="submit" class="rounded-full bg-emerald-600 px-10 py-3 text-base font-semibold text-white transition hover:bg-emerald-700">Kirim</button>
              </div>
            </form>
          </div>
        </section>

        <!-- CTA BAWAH -->
        <section class="relative overflow-hidden bg-emerald-600 dark:bg-emerald-800">
          <div class="mx-auto grid max-w-6xl items-center gap-6 px-4 pt-16 sm:px-6 md:grid-cols-[1fr_auto_1fr] md:pt-20">
            <div class="hidden h-60 w-full md:block lg:h-72">
              <img :src="ASSETS.ctaLeft" alt="Ilustrasi siswa" class="h-full w-full object-contain dark:hidden" />
              <img :src="ASSETS.ctaLeftDark" alt="Ilustrasi siswa" class="hidden h-full w-full object-contain dark:block" />
            </div>
            <div class="pb-16 text-center md:max-w-md md:pb-20 lg:max-w-xl">
              <h2 class="text-3xl font-bold leading-tight text-white sm:text-4xl">Wujudkan sekolah yang siap digital</h2>
              <p class="mt-4 text-sm text-emerald-50 sm:text-base">Hubungi kami dan temukan cara {{ BRAND_NAME }} membantu guru serta sekolah Anda bekerja lebih ringan.</p>
              <a href="#harga" class="mt-8 inline-flex items-center justify-center gap-2 rounded-full bg-white px-8 py-3 text-base font-semibold text-emerald-700 transition hover:bg-emerald-50">
                Hubungi Kami
                <ArrowRightIcon class="h-5 w-5" />
              </a>
            </div>
            <div class="hidden h-60 w-full md:block lg:h-72">
              <img :src="ASSETS.ctaRight" alt="Ilustrasi guru" class="h-full w-full object-contain dark:hidden" />
              <img :src="ASSETS.ctaRightDark" alt="Ilustrasi guru" class="hidden h-full w-full object-contain dark:block" />
            </div>
          </div>
        </section>
      </main>

      <!-- FOOTER -->
      <footer class="bg-emerald-900 dark:bg-emerald-950">
        <div class="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <RouterLink to="/" class="flex items-center">
              <img :src="ASSETS.logoDark || ASSETS.logo" :alt="`Logo ${BRAND_NAME}`" class="h-10 w-auto object-contain" />
            </RouterLink>
            <p class="mt-4 max-w-xs text-sm leading-relaxed text-emerald-100">Platform untuk guru dan sekolah mengelola kelas, nilai, presensi, dan bahan ajar dalam satu tempat.</p>
            <ul class="mt-5 space-y-2 text-sm text-emerald-100">
              <li class="flex items-center gap-2">
                <EnvelopeIcon class="h-4 w-4" />
                <a :href="`mailto:${CONTACT_EMAIL}`" class="hover:text-white">{{ CONTACT_EMAIL }}</a>
              </li>
              <li class="flex items-center gap-2">
                <PhoneIcon class="h-4 w-4" />
                <span>{{ CONTACT_PHONE }}</span>
              </li>
              <li class="flex items-center gap-2">
                <MapPinIcon class="h-4 w-4" />
                <span>{{ ADDRESSES }}</span>
              </li>
            </ul>
          </div>
          <div>
            <h3 class="text-sm font-bold text-white">Layanan</h3>
            <ul class="mt-4 space-y-2.5 text-sm text-emerald-100">
              <li><a href="#fitur" class="hover:text-white">Manajemen Kelas</a></li>
              <li><a href="#fitur" class="hover:text-white">Ujian CBT</a></li>
              <li><a href="#fitur" class="hover:text-white">Jurnal Mengajar</a></li>
            </ul>
          </div>
          <div>
            <h3 class="text-sm font-bold text-white">Perusahaan</h3>
            <ul class="mt-4 space-y-2.5 text-sm text-emerald-100">
              <li><a href="#testimoni" class="hover:text-white">Testimoni</a></li>
              <li><a href="#harga" class="hover:text-white">Minta Demo</a></li>
            </ul>
          </div>
          <div>
            <h3 class="text-sm font-bold text-white">Bantuan</h3>
            <ul class="mt-4 space-y-2.5 text-sm text-emerald-100">
              <li><a href="#faq" class="hover:text-white">FAQ</a></li>
              <li><RouterLink to="/privasi" class="hover:text-white">Kebijakan Privasi</RouterLink></li>
              <li><RouterLink to="/syarat-ketentuan" class="hover:text-white">Syarat dan Ketentuan</RouterLink></li>
            </ul>
          </div>
        </div>
        <div class="border-t border-emerald-800 dark:border-emerald-900">
          <p class="mx-auto max-w-6xl px-4 py-5 text-center text-xs text-emerald-200 sm:px-6">
            &copy; 2005 - {{ new Date().getFullYear() }} {{ BRAND_NAME }}. All Rights Reserved.
          </p>
        </div>
      </footer>

    </div>
</template>