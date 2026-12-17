<script>
import {
  DocumentDuplicateIcon,
  CheckIcon,
  ArrowDownTrayIcon,
  PrinterIcon,
  LinkIcon,
  ArrowTopRightOnSquareIcon,
  ShareIcon,
} from '@heroicons/vue/24/outline'

export default {
  name: 'ExamAccessPanel',

  components: {
    DocumentDuplicateIcon,
    CheckIcon,
    ArrowDownTrayIcon,
    PrinterIcon,
    LinkIcon,
    ArrowTopRightOnSquareIcon,
    ShareIcon,
  },

  props: {
    accessCode: { type: String, required: true },
    examTitle: { type: String, required: true },
    scheduleDate: { type: String, required: true },
    className: { type: String, default: '' },
  },

  data() {
    return {
      copiedType: null, // 'link' | 'code' | null
      copyTimer: null,
    }
  },

  computed: {
    examUrl() {
      const baseUrl = window.location.origin
      return `${baseUrl}/school-exam?code=${this.accessCode}`
    },
    qrImageUrl() {
      const encoded = encodeURIComponent(this.examUrl)
      return `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encoded}&margin=10`
    },
    origin() {
      return window.location.origin
    },
  },

  beforeUnmount() {
    if (this.copyTimer) clearTimeout(this.copyTimer)
  },

  methods: {
    async handleCopy(text, type) {
      try {
        await navigator.clipboard.writeText(text)
        this._setCopied(type)
      } catch {
        // Fallback: buat input sementara untuk execCommand
        const input = document.createElement('input')
        input.value = text
        document.body.appendChild(input)
        input.select()
        document.execCommand('copy')
        document.body.removeChild(input)
        this._setCopied(type)
      }
    },

    _setCopied(type) {
      this.copiedType = type
      if (this.copyTimer) clearTimeout(this.copyTimer)
      this.copyTimer = setTimeout(() => {
        this.copiedType = null
      }, 2000)
    },

    async handleDownloadQR() {
      try {
        const response = await fetch(this.qrImageUrl)
        const blob = await response.blob()
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `QR_${this.accessCode}_${this.examTitle.replace(/[^a-z0-9]/gi, '_')}.png`
        document.body.appendChild(a)
        a.click()
        document.body.removeChild(a)
        URL.revokeObjectURL(url)
      } catch (e) {
        alert(
          'Gagal download QR: ' +
            (e instanceof Error ? e.message : 'Unknown error')
        )
      }
    },

    handlePrintQR() {
      const printWindow = window.open('', '_blank', 'width=600,height=800')
      if (!printWindow) {
        alert('Popup diblokir. Izinkan popup untuk print QR.')
        return
      }
      const formattedDate = new Date(this.scheduleDate).toLocaleDateString('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })

      printWindow.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
          <title>QR Ujian - ${this.examTitle}</title>
          <style>
            body {
              font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
              text-align: center;
              padding: 40px 20px;
              margin: 0;
            }
            h1 { font-size: 22px; margin: 0 0 8px; color: #1e293b; }
            .date { color: #64748b; font-size: 14px; margin-bottom: 24px; }
            .qr { margin: 20px 0; }
            .qr img { width: 300px; height: 300px; }
            .code {
              display: inline-block;
              font-family: monospace;
              font-size: 28px;
              font-weight: bold;
              letter-spacing: 4px;
              padding: 12px 24px;
              background: #f1f5f9;
              border-radius: 8px;
              margin: 20px 0;
              color: #0f172a;
            }
            .hint { color: #64748b; font-size: 13px; margin-top: 24px; line-height: 1.6; }
            .hint strong { color: #1e293b; }
          </style>
        </head>
        <body>
          <h1>${this.examTitle}</h1>
          <p class="date">${formattedDate}</p>
          <div class="qr">
            <img src="${this.qrImageUrl}" alt="QR Code" />
          </div>
          <div class="code">${this.accessCode}</div>
          <p class="hint">
            <strong>Scan QR Code</strong> atau buka link:<br>
            <a href="${this.examUrl}" style="color: #10b981; word-break: break-all;">${this.examUrl}</a><br><br>
            Atau masukkan <strong>Kode Akses</strong> di halaman ujian.
          </p>
        </body>
        </html>
      `)
      printWindow.document.close()
      setTimeout(() => printWindow.print(), 500)
    },

    async handleShare() {
      if (navigator.share) {
        try {
          await navigator.share({
            title: this.examTitle,
            text: `Akses Ujian: ${this.examTitle}`,
            url: this.examUrl,
          })
        } catch {
          // User cancelled
        }
      } else {
        this.handleCopy(this.examUrl, 'link')
      }
    },

    onQrImageError(e) {
      e.target.src =
        "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200'%3E%3Ctext x='50%25' y='50%25' text-anchor='middle' fill='%2394a3b8' font-size='14'%3EGagal load QR%3C/text%3E%3C/svg%3E"
    },
  },
}
</script>

<template>
  <div class="rounded-2xl border border-tp-border bg-white" :class="className">
    <div class="flex items-center gap-2 border-b border-tp-border px-5 py-3.5">
      <LinkIcon class="w-4 h-4 text-tp-green" />
      <h3 class="text-sm font-bold text-tp-text">Akses Siswa</h3>
      <span class="text-[11px] text-tp-muted">
        • Bagikan ke siswa lewat QR atau link
      </span>
    </div>

    <div class="grid grid-cols-1 gap-5 p-5 sm:grid-cols-[auto_1fr]">
      <!-- QR Section -->
      <div class="flex flex-col items-center gap-3">
        <div class="rounded-2xl border-2 border-dashed border-tp-border bg-slate-50 p-3">
          <img
            :src="qrImageUrl"
            alt="QR Code"
            class="h-[200px] w-[200px] rounded-lg"
            @error="onQrImageError"
          />
        </div>
        <p class="text-[10px] font-semibold uppercase tracking-wider text-tp-muted">
          Scan untuk masuk
        </p>

        <div class="flex items-center gap-1.5">
          <button
            type="button"
            @click="handleDownloadQR"
            class="inline-flex items-center gap-1 rounded-lg border border-tp-border bg-white px-2.5 py-1.5 text-[11px] font-semibold text-tp-muted hover:bg-slate-50"
            title="Download QR"
          >
            <ArrowDownTrayIcon class="w-3 h-3" /> PNG
          </button>
          <button
            type="button"
            @click="handlePrintQR"
            class="inline-flex items-center gap-1 rounded-lg border border-tp-border bg-white px-2.5 py-1.5 text-[11px] font-semibold text-tp-muted hover:bg-slate-50"
            title="Print QR"
          >
            <PrinterIcon class="w-3 h-3" /> Print
          </button>
        </div>
      </div>

      <!-- Link & Code Section -->
      <div class="flex flex-col gap-4">
        <!-- Link -->
        <div>
          <label class="mb-1.5 block text-[11px] font-semibold text-tp-text">
            Link Ujian
          </label>
          <div class="flex items-center gap-2">
            <div class="flex-1 truncate rounded-lg border border-tp-border bg-slate-50 px-3 py-2 font-mono text-[11px] text-tp-muted">
              {{ examUrl }}
            </div>
            <button
              type="button"
              @click="handleCopy(examUrl, 'link')"
              class="inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-2 text-[11px] font-semibold transition"
              :class="
                copiedType === 'link'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  : 'border-tp-border bg-white text-tp-muted hover:bg-slate-50'
              "
            >
              <template v-if="copiedType === 'link'">
                <CheckIcon class="w-3 h-3" /> Tersalin
              </template>
              <template v-else>
                <DocumentDuplicateIcon class="w-3 h-3" /> Copy
              </template>
            </button>
            <a
              :href="examUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-tp-border bg-white text-tp-muted hover:bg-slate-50"
              title="Buka link"
            >
              <ArrowTopRightOnSquareIcon class="w-3 h-3" />
            </a>
          </div>
        </div>

        <!-- Access Code -->
        <div>
          <label class="mb-1.5 block text-[11px] font-semibold text-tp-text">
            Kode Akses (manual input)
          </label>
          <div class="flex items-center gap-2">
            <div class="flex-1 rounded-lg border border-tp-border bg-slate-50 px-3 py-2">
              <code class="font-mono text-sm font-bold tracking-wider text-tp-text">
                {{ accessCode }}
              </code>
            </div>
            <button
              type="button"
              @click="handleCopy(accessCode, 'code')"
              class="inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-2 text-[11px] font-semibold transition"
              :class="
                copiedType === 'code'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  : 'border-tp-border bg-white text-tp-muted hover:bg-slate-50'
              "
            >
              <template v-if="copiedType === 'code'">
                <CheckIcon class="w-3 h-3" /> Tersalin
              </template>
              <template v-else>
                <DocumentDuplicateIcon class="w-3 h-3" /> Copy
              </template>
            </button>
          </div>
        </div>

        <!-- Share button -->
        <button
          type="button"
          @click="handleShare"
          class="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-tp-green px-4 py-2.5 text-xs font-semibold text-white hover:bg-tp-green-hover sm:w-auto"
        >
          <ShareIcon class="w-3.5 h-3.5" /> Bagikan Link
        </button>

        <!-- Info -->
        <div class="rounded-lg bg-blue-50 p-3 text-[11px] text-blue-700">
          <p class="mb-1 font-semibold">💡 Cara siswa akses:</p>
          <ul class="space-y-0.5">
            <li>• <b>Scan QR</b> pakai kamera HP → otomatis buka halaman ujian</li>
            <li>• Atau <b>buka link</b> di browser → isi NISN, Nama, Kode Akses</li>
            <li>
              • Atau <b>ketik manual</b> di halaman ujian:
              <code class="font-mono">{{ origin }}/school-exam</code>
            </li>
          </ul>
        </div>
      </div>
    </div>
  </div>
</template>