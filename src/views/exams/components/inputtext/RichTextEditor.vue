<script>
import { Editor, EditorContent } from '@tiptap/vue-3'
import StarterKit from '@tiptap/starter-kit'
import Underline from '@tiptap/extension-underline'
import Link from '@tiptap/extension-link'
import Placeholder from '@tiptap/extension-placeholder'
import { Table, TableRow, TableCell, TableHeader } from '@tiptap/extension-table'
import { Mathematics } from '@tiptap/extension-mathematics'
import 'katex/dist/katex.min.css'

import {
  BoldIcon,
  ItalicIcon,
  UnderlineIcon,
  StrikethroughIcon,
  ListBulletIcon,
  NumberedListIcon,
  ChatBubbleBottomCenterTextIcon,
  LinkIcon,
  TableCellsIcon,
  ArrowUturnLeftIcon,
  ArrowUturnRightIcon,
  PhotoIcon,
  MinusIcon,
  VariableIcon,
} from '@heroicons/vue/24/outline'

import MathModal from '../modal/MathModal.vue'
import ImageLibraryModal from '../modal/ImageLibraryModal.vue'
import { uploadImage, validateImageFile } from '../imageUploadHelper.js'
import { ResizableImage } from '../ResizableImage.js'

export default {
  name: 'RichTextEditor',

  components: {
    EditorContent,
    BoldIcon,
    ItalicIcon,
    UnderlineIcon,
    StrikethroughIcon,
    ListBulletIcon,
    NumberedListIcon,
    ChatBubbleBottomCenterTextIcon,
    LinkIcon,
    TableCellsIcon,
    ArrowUturnLeftIcon,
    ArrowUturnRightIcon,
    PhotoIcon,
    MinusIcon,
    VariableIcon,
    MathModal,
    ImageLibraryModal,
  },

  props: {
    value: {
      type: String,
      default: '',
    },
    placeholder: {
      type: String,
      default: 'Tulis pertanyaan...',
    },
    disabled: {
      type: Boolean,
      default: false,
    },
  },

  emits: ['change'],

  data() {
    return {
      editor: null,
      mathModalOpen: false,
      imageModalOpen: false,
      isInternalUpdate: false,
    }
  },

  watch: {
    value(newVal) {
      if (!this.editor || this.isInternalUpdate) return
      const currentHtml = this.editor.getHTML()
      if ((newVal || '') !== currentHtml) {
        this.editor.commands.setContent(newVal || '', false)
      }
    },
    disabled(isDisabled) {
      if (this.editor) {
        this.editor.setEditable(!isDisabled)
      }
    },
  },

  mounted() {
    this.initEditor()
  },

  beforeUnmount() {
    if (this.editor) {
      this.editor.destroy()
      this.editor = null
    }
  },

  methods: {
    initEditor() {
      this.editor = new Editor({
        extensions: [
          StarterKit.configure({
            heading: { levels: [1, 2, 3] },
            codeBlock: false,
          }),
          Underline,
          Link.configure({
            openOnClick: false,
            HTMLAttributes: {
              class: 'text-green-600 underline',
              rel: 'noopener noreferrer',
              target: '_blank',
            },
          }),
          Placeholder.configure({ placeholder: this.placeholder }),
          Table.configure({ resizable: true }),
          TableRow,
          TableHeader,
          TableCell,
          ResizableImage.configure({
            inline: true,
            allowBase64: false,
            HTMLAttributes: {
              class: 'my-2 rounded-lg',
            },
          }),
          Mathematics,
        ],
        content: this.value || '',
        editable: !this.disabled,
        onUpdate: ({ editor }) => {
          this.isInternalUpdate = true
          this.$emit('change', editor.getHTML())
          this.$nextTick(() => {
            this.isInternalUpdate = false
          })
        },
        editorProps: {
          attributes: {
            class:
              'prose prose-sm max-w-none min-h-[120px] px-3.5 py-3 text-gray-800 focus:outline-none',
          },
          handleDrop: this.handleDropImage,
          handlePaste: this.handlePasteContent,
        },
      })
    },

    handleDropImage(view, event, _slice, moved) {
      if (moved) return false

      const dt = event.dataTransfer
      if (!dt?.files?.length) return false

      const file = Array.from(dt.files).find((f) => f.type.startsWith('image/'))
      if (!file) return false

      event.preventDefault()

      const validationError = validateImageFile(file)
      if (validationError) {
        console.error('[RichTextEditor] Invalid image:', validationError)
        return true
      }

      const coords = view.posAtCoords({
        left: event.clientX,
        top: event.clientY,
      })

      uploadImage(file)
        .then((result) => {
          const pos = coords?.pos ?? view.state.selection.from
          const { schema } = view.state
          const node = schema.nodes.image.create({
            src: result.publicUrl,
            alt: file.name,
          })
          const tr = view.state.tr.insert(pos, node)
          view.dispatch(tr)
        })
        .catch((err) => {
          console.error('[RichTextEditor] Upload drop gagal:', err)
        })

      return true
    },

    handlePasteContent(view, event) {
      const items = Array.from(event.clipboardData?.items || [])
      const imageItem = items.find((item) => item.type.startsWith('image/'))
      if (imageItem) {
        const file = imageItem.getAsFile()
        if (!file) return false

        event.preventDefault()

        const validationError = validateImageFile(file)
        if (validationError) {
          console.error('[RichTextEditor] Invalid image:', validationError)
          return true
        }

        uploadImage(file)
          .then((result) => {
            const { schema } = view.state
            const node = schema.nodes.image.create({
              src: result.publicUrl,
              alt: 'Pasted image',
            })
            const tr = view.state.tr.replaceSelectionWith(node)
            view.dispatch(tr)
          })
          .catch((err) => {
            console.error('[RichTextEditor] Upload paste gagal:', err)
          })

        return true
      }

      const textData = event.clipboardData?.getData('text/plain')
      if (!textData || !/\$[^$]+\$/.test(textData)) return false

      event.preventDefault()

      const parts = textData.split(/\$([^$]+)\$/)
      const { schema } = view.state
      const inlineMathType = schema.nodes.inlineMath

      if (!inlineMathType) {
        console.warn('[RichTextEditor] Node inlineMath tidak ditemukan di schema')
        return false
      }

      const nodes = []
      for (let i = 0; i < parts.length; i++) {
        const chunk = parts[i]
        if (!chunk) continue
        if (i % 2 === 1) {
          nodes.push(inlineMathType.create({ latex: chunk }))
        } else {
          nodes.push(schema.text(chunk))
        }
      }

      if (nodes.length === 0) return false

      const tr = view.state.tr.replaceSelectionWith(
        schema.nodes.paragraph.create(null, nodes)
      )
      view.dispatch(tr)
      return true
    },

    handleInsertMath(latex) {
      if (!this.editor) return
      this.editor.chain().focus().insertInlineMath({ latex }).run()
    },

    handleInsertImage(publicUrl) {
      if (!this.editor) return
      this.editor.chain().focus().setImage({ src: publicUrl }).run()
    },

    handleAddLink() {
      if (!this.editor) return
      const previousUrl = this.editor.getAttributes('link').href
      const url = window.prompt('URL:', previousUrl || 'https://')
      if (url === null) return
      if (url === '') {
        this.editor.chain().focus().extendMarkRange('link').unsetLink().run()
        return
      }
      this.editor.chain().focus().extendMarkRange('link').setLink({ href: url }).run()
    },

    handleInsertTable() {
      if (!this.editor) return
      this.editor
        .chain()
        .focus()
        .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
        .run()
    },

    getBtnClass(active = false, tone = 'default') {
      const base =
        'grid h-8 w-8 place-items-center rounded-md transition-colors disabled:cursor-not-allowed disabled:opacity-30'
      if (active) {
        if (tone === 'math') return `${base} bg-purple-100 text-purple-700`
        if (tone === 'image') return `${base} bg-blue-100 text-blue-700`
        return `${base} bg-green-50 text-green-700`
      }
      if (tone === 'math') return `${base} text-purple-600 hover:bg-purple-50`
      if (tone === 'image') return `${base} text-blue-600 hover:bg-blue-50`
      return `${base} text-gray-500 hover:bg-gray-200/60 hover:text-gray-800`
    },
  },
}
</script>

<template>
  <div
    v-if="editor"
    class="overflow-hidden rounded-xl border border-gray-200/80 bg-white shadow-2xs transition-colors focus-within:border-green-500"
  >
    <!-- Toolbar -->
    <div class="flex flex-wrap items-center gap-0.5 border-b border-gray-100 bg-gray-50/60 px-2 py-1.5">
      <button
        type="button"
        :disabled="disabled || !editor.can().undo()"
        title="Undo (Ctrl+Z)"
        :class="getBtnClass(false)"
        @click="editor.chain().focus().undo().run()"
      >
        <ArrowUturnLeftIcon class="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        :disabled="disabled || !editor.can().redo()"
        title="Redo (Ctrl+Y)"
        :class="getBtnClass(false)"
        @click="editor.chain().focus().redo().run()"
      >
        <ArrowUturnRightIcon class="h-3.5 w-3.5" />
      </button>

      <div class="mx-1 h-5 w-px bg-gray-200" />

      <button
        type="button"
        :disabled="disabled"
        title="Heading 1"
        :class="getBtnClass(editor.isActive('heading', { level: 1 }))"
        @click="editor.chain().focus().toggleHeading({ level: 1 }).run()"
      >
        <span class="text-[11px] font-bold">H1</span>
      </button>
      <button
        type="button"
        :disabled="disabled"
        title="Heading 2"
        :class="getBtnClass(editor.isActive('heading', { level: 2 }))"
        @click="editor.chain().focus().toggleHeading({ level: 2 }).run()"
      >
        <span class="text-[11px] font-bold">H2</span>
      </button>
      <button
        type="button"
        :disabled="disabled"
        title="Heading 3"
        :class="getBtnClass(editor.isActive('heading', { level: 3 }))"
        @click="editor.chain().focus().toggleHeading({ level: 3 }).run()"
      >
        <span class="text-[11px] font-bold">H3</span>
      </button>

      <div class="mx-1 h-5 w-px bg-gray-200" />

      <button
        type="button"
        :disabled="disabled"
        title="Bold (Ctrl+B)"
        :class="getBtnClass(editor.isActive('bold'))"
        @click="editor.chain().focus().toggleBold().run()"
      >
        <BoldIcon class="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        :disabled="disabled"
        title="Italic (Ctrl+I)"
        :class="getBtnClass(editor.isActive('italic'))"
        @click="editor.chain().focus().toggleItalic().run()"
      >
        <ItalicIcon class="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        :disabled="disabled"
        title="Underline (Ctrl+U)"
        :class="getBtnClass(editor.isActive('underline'))"
        @click="editor.chain().focus().toggleUnderline().run()"
      >
        <UnderlineIcon class="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        :disabled="disabled"
        title="Strikethrough"
        :class="getBtnClass(editor.isActive('strike'))"
        @click="editor.chain().focus().toggleStrike().run()"
      >
        <StrikethroughIcon class="h-3.5 w-3.5" />
      </button>

      <div class="mx-1 h-5 w-px bg-gray-200" />

      <button
        type="button"
        :disabled="disabled"
        title="Bullet List"
        :class="getBtnClass(editor.isActive('bulletList'))"
        @click="editor.chain().focus().toggleBulletList().run()"
      >
        <ListBulletIcon class="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        :disabled="disabled"
        title="Numbered List"
        :class="getBtnClass(editor.isActive('orderedList'))"
        @click="editor.chain().focus().toggleOrderedList().run()"
      >
        <NumberedListIcon class="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        :disabled="disabled"
        title="Blockquote"
        :class="getBtnClass(editor.isActive('blockquote'))"
        @click="editor.chain().focus().toggleBlockquote().run()"
      >
        <ChatBubbleBottomCenterTextIcon class="h-3.5 w-3.5" />
      </button>

      <div class="mx-1 h-5 w-px bg-gray-200" />

      <button
        type="button"
        :disabled="disabled"
        title="Sisipkan Link"
        :class="getBtnClass(editor.isActive('link'))"
        @click="handleAddLink"
      >
        <LinkIcon class="h-3.5 w-3.5" />
      </button>

      <button
        type="button"
        :disabled="disabled"
        title="Sisipkan Gambar"
        :class="getBtnClass(editor.isActive('image'), 'image')"
        @click="imageModalOpen = true"
      >
        <PhotoIcon class="h-3.5 w-3.5" />
      </button>

      <button
        type="button"
        :disabled="disabled"
        title="Sisipkan Tabel (3x3)"
        :class="getBtnClass(false)"
        @click="handleInsertTable"
      >
        <TableCellsIcon class="h-3.5 w-3.5" />
      </button>

      <button
        type="button"
        :disabled="disabled"
        title="Sisipkan Rumus Matematika"
        :class="getBtnClass(false, 'math')"
        @click="mathModalOpen = true"
      >
        <VariableIcon class="h-3.5 w-3.5" />
      </button>

      <div class="mx-1 h-5 w-px bg-gray-200" />

      <button
        type="button"
        :disabled="disabled"
        title="Garis Horizontal"
        :class="getBtnClass(false)"
        @click="editor.chain().focus().setHorizontalRule().run()"
      >
        <MinusIcon class="h-3.5 w-3.5" />
      </button>
    </div>

    <EditorContent :editor="editor" />

    <MathModal
      :open="mathModalOpen"
      @close="mathModalOpen = false"
      @insert="handleInsertMath"
    />

    <ImageLibraryModal
      :open="imageModalOpen"
      :allow-school-tab="false"
      @close="imageModalOpen = false"
      @select="handleInsertImage"
    />
  </div>
</template>