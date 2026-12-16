import {
  BookOpenIcon,
  CalendarDaysIcon,
  ClipboardDocumentCheckIcon,
  DocumentTextIcon,
  LifebuoyIcon,
  ChatBubbleLeftRightIcon,
  RocketLaunchIcon,
  ShieldCheckIcon,
  RectangleStackIcon,
  UsersIcon,
} from '@heroicons/vue/24/outline'

export const LOGIN_PATH = '/pilih-portal'
export const BRAND_NAME = 'SkoolaGo'
export const CONTACT_EMAIL = 'support@skoolago.com'
export const CONTACT_PHONE = '+62 858-6444-3850'
export const ADDRESS = 'Ngaglik, Sleman, Daerah Istimewa Yogyakarta'

export const NAV_ITEMS = [
  { label: 'Tentang Kami', href: '#tentang-kami' },
  { label: 'Fitur', href: '#fitur' },
  { label: 'FAQ', href: '#faq' },
  { label: 'Harga', href: '#harga' },
]

export const HERO_POINTS = [
  'Kelas, nilai, dan presensi dalam satu tempat',
  'Analisis AI untuk melihat siswa yang perlu dibantu',
  'Cocok untuk guru mandiri maupun seluruh sekolah',
]

export const FEATURES = [
  { icon: CalendarDaysIcon, title: 'Jadwal Mengajar', description: 'Memantau jadwal kegiatan belajar mengajar harian secara terstruktur.' },
  { icon: DocumentTextIcon, title: 'Jurnal Mengajar', description: 'Mencatat laporan dan catatan harian aktivitas pembelajaran di kelas dengan mudah.' },
  { icon: ClipboardDocumentCheckIcon, title: 'Ujian', description: 'Mengelola dan mendistribusikan evaluasi pembelajaran kepada siswa secara digital.' },
  { icon: BookOpenIcon, title: 'Materi Bahan Ajar', description: 'Menyediakan dan membagikan sumber belajar digital untuk mendukung proses KBM.' },
  { icon: ShieldCheckIcon, title: 'Manajemen Sekolah', description: 'Pengaturan profil dan informasi dasar operasional sekolah.' },
  { icon: RectangleStackIcon, title: 'Manajemen Akademik', description: 'Pengaturan kurikulum, tahun ajaran, dan struktur pembelajaran.' },
  { icon: UsersIcon, title: 'Manajemen Kelas & Siswa', description: 'Pengelolaan data rombongan belajar, penempatan kelas, dan data induk siswa.' },
  { icon: DocumentTextIcon, title: 'Kelola Jurnal & Soal Ujian', description: 'Pengawasan terhadap jurnal guru serta pengelolaan bank soal dan jadwal ujian sekolah.' },
]

export const REASONS = [
  { title: 'Sesuai Kebutuhan Sekolah Anda', description: 'Pengaturan kelas, format rapor, dan hak akses bisa disesuaikan untuk jenjang SD, SMP, SMA, hingga SMK.' },
  { title: 'Pendampingan oleh Tim Berpengalaman', description: 'Tim kami membantu migrasi data dan melatih guru agar semua orang nyaman memakai platform sejak hari pertama.' },
  { title: 'Hemat Waktu Guru dan Staf', description: 'Input data cukup sekali. Rekap, rapor, dan laporan tersusun otomatis sehingga guru punya lebih banyak waktu untuk mengajar.' },
  { title: 'Data Aman dan Terkontrol', description: 'Akses dibatasi berdasarkan peran: guru, kepala sekolah, dan admin hanya melihat data yang menjadi tanggung jawabnya.' },
]

export const STEPS = [
  { icon: ChatBubbleLeftRightIcon, title: 'Konsultasi Awal', description: 'Kami mendengar kebutuhan dan kebiasaan kerja sekolah Anda, lalu menyusun rencana penerapan yang realistis.' },
  { icon: RocketLaunchIcon, title: 'Penerapan Platform', description: 'Data siswa dan guru dipindahkan, akun dibuat, dan guru dilatih langsung sampai siap dipakai di kelas.' },
  { icon: LifebuoyIcon, title: 'Dukungan Berkelanjutan', description: 'Tim kami tetap tersedia untuk pertanyaan, pembaruan fitur, dan evaluasi pemakaian secara berkala.' },
]

export const FAQS = [
  { question: `Apa itu ${BRAND_NAME}?`, answer: `${BRAND_NAME} adalah platform untuk guru dan sekolah dalam mengelola kelas, nilai, presensi, rapor, dan bahan ajar digital dari satu akun.` },
  { question: 'Siapa saja yang bisa memakai platform ini?', answer: 'Guru yang ingin memakai secara mandiri, maupun sekolah yang ingin memakainya untuk seluruh guru, staf, dan siswa.' },
  { question: 'Berapa biaya berlangganan?', answer: 'Guru bisa mulai gratis. Untuk sekolah, biaya disesuaikan dengan jumlah guru dan siswa. Isi formulir di bawah dan tim kami akan mengirimkan penawaran.' },
  { question: 'Apakah data siswa aman?', answer: 'Akses data dibatasi berdasarkan peran, sehingga setiap pengguna hanya melihat data yang menjadi tanggung jawabnya.' },
  { question: 'Berapa lama proses penerapan di sekolah?', answer: 'Tergantung jumlah data dan guru yang terlibat. Dalam konsultasi awal, kami akan memberi perkiraan waktu yang sesuai dengan sekolah Anda.' },
  { question: 'Apakah bisa dipakai lewat ponsel?', answer: 'Ya. Tampilan menyesuaikan layar sehingga bisa dibuka dari ponsel, tablet, maupun komputer.' },
]

export const SOURCE_OPTIONS = [
  'Instagram',
  'LinkedIn',
  'Pencarian Google',
  'Rekomendasi rekan atau sekolah lain',
  'Lainnya',
]