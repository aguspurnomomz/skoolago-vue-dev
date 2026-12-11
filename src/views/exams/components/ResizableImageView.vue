<script>
import { NodeViewWrapper, nodeViewProps } from '@tiptap/vue-3'
import {
  Bars3BottomLeftIcon,
  Bars3Icon,
  Bars3BottomRightIcon,
  ArrowsPointingOutIcon,
} from '@heroicons/vue/24/outline'

export default {
  name: 'ResizableImageView',

  components: {
    NodeViewWrapper,
    Bars3BottomLeftIcon,
    Bars3Icon,
    Bars3BottomRightIcon,
    ArrowsPointingOutIcon,
  },

  props: nodeViewProps,

  data() {
    return {
      startDrag: null,
    }
  },

  computed: {
    src() {
      return this.node?.attrs?.src || ''
    },
    alt() {
      return this.node?.attrs?.alt || ''
    },
    width() {
      return this.node?.attrs?.width ?? null
    },
    alignment() {
      return this.node?.attrs?.alignment || 'center'
    },
  },

  beforeUnmount() {
    this.cleanupListeners()
  },

  methods: {
    onResizeMouseDown(e) {
      e.preventDefault()
      e.stopPropagation()

      const img = this.$refs.imgRef
      if (!img) return

      const rect = img.getBoundingClientRect()
      this.startDrag = {
        x: e.clientX,
        y: e.clientY,
        width: rect.width,
      }

      document.addEventListener('mousemove', this.onResizeMouseMove)
      document.addEventListener('mouseup', this.onResizeMouseUp)
    },

    onResizeMouseMove(moveEvent) {
      if (!this.startDrag) return
      const dx = moveEvent.clientX - this.startDrag.x
      const newWidth = Math.max(80, this.startDrag.width + dx)
      this.updateAttributes({ width: Math.round(newWidth) })
    },

    onResizeMouseUp() {
      this.startDrag = null
      this.cleanupListeners()
    },

    cleanupListeners() {
      document.removeEventListener('mousemove', this.onResizeMouseMove)
      document.removeEventListener('mouseup', this.onResizeMouseUp)
    },

    setAlignment(nextAlign) {
      this.updateAttributes({ alignment: nextAlign })
    },

    resetWidth() {
      this.updateAttributes({ width: null })
    },
  },
}
</script>

<template>
  <NodeViewWrapper
    ref="wrapperRef"
    :class="['image-resizer', { selected }]"
    :data-alignment="alignment"
  >
    <div class="image-resizer-inner relative inline-flex flex-col">
      <img
        ref="imgRef"
        :src="src"
        :alt="alt"
        :width="width || undefined"
        draggable="false"
        class="block h-auto max-w-full rounded-lg"
        :style="{ width: width ? `${width}px` : undefined }"
      />

      <!-- Toolbar muncul saat gambar dipilih -->
      <div
        v-if="selected"
        contenteditable="false"
        class="image-toolbar absolute -top-11 left-1/2 z-10 flex -translate-x-1/2 items-center gap-0.5 rounded-lg border border-gray-200/80 bg-white p-1 shadow-md"
      >
        <button
          type="button"
          title="Rata kiri"
          class="grid h-7 w-7 place-items-center rounded-md transition-colors"
          :class="
            alignment === 'left'
              ? 'bg-emerald-100 text-emerald-600'
              : 'text-gray-500 hover:bg-gray-100 hover:text-gray-800'
          "
          @click="setAlignment('left')"
        >
          <Bars3BottomLeftIcon class="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          title="Rata tengah"
          class="grid h-7 w-7 place-items-center rounded-md transition-colors"
          :class="
            alignment === 'center' || !alignment
              ? 'bg-emerald-100 text-emerald-600'
              : 'text-gray-500 hover:bg-gray-100 hover:text-gray-800'
          "
          @click="setAlignment('center')"
        >
          <Bars3Icon class="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          title="Rata kanan"
          class="grid h-7 w-7 place-items-center rounded-md transition-colors"
          :class="
            alignment === 'right'
              ? 'bg-emerald-100 text-emerald-600'
              : 'text-gray-500 hover:bg-gray-100 hover:text-gray-800'
          "
          @click="setAlignment('right')"
        >
          <Bars3BottomRightIcon class="h-3.5 w-3.5" />
        </button>

        <div class="mx-0.5 h-4 w-px bg-gray-200" />

        <button
          type="button"
          title="Reset ukuran"
          class="grid h-7 w-7 place-items-center rounded-md text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-800"
          @click="resetWidth"
        >
          <ArrowsPointingOutIcon class="h-3.5 w-3.5" />
        </button>
      </div>

      <!-- Resize handle sudut kanan bawah -->
      <div
        v-if="selected"
        title="Seret untuk mengubah ukuran"
        class="image-resize-handle absolute -bottom-1.5 -right-1.5 z-10 h-3.5 w-3.5 cursor-nwse-resize rounded-full border-2 border-white bg-emerald-500 shadow-xs"
        @mousedown="onResizeMouseDown"
      />
    </div>
  </NodeViewWrapper>
</template>