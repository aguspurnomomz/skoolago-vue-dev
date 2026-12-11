<script>
import {
  ChevronDownIcon,
  ChevronUpIcon,
  TrashIcon,
  Bars3Icon,
  PhotoIcon,
} from '@heroicons/vue/24/outline'
import MCQEditor from './MCQEditor.vue'
import EssayEditor from './inputtext/EssayEditor.vue'
import { getImageUrl } from './imageUploadHelper'

export default {
  name: 'QuestionCard',

  components: {
    ChevronDownIcon,
    ChevronUpIcon,
    TrashIcon,
    Bars3Icon,
    PhotoIcon,
    MCQEditor,
    EssayEditor,
  },

  props: {
    question: {
      type: Object,
      required: true,
    },
    index: {
      type: Number,
      required: true,
    },
    canMoveUp: {
      type: Boolean,
      default: false,
    },
    canMoveDown: {
      type: Boolean,
      default: false,
    },
  },

  emits: ['change', 'remove', 'move-up', 'move-down'],

  data() {
    return {
      collapsed: false,
    }
  },

  computed: {
    isMCQ() {
      return this.question.type === 'multiple_choice'
    },
  },

  methods: {
    getImageUrl,

    handleQuestionChange(updated) {
      this.$emit('change', updated)
    },

    handleImageError(event) {
      if (event?.currentTarget) {
        event.currentTarget.style.display = 'none'
      }
    },
  },
}
</script>

<template>
  <div class="rounded-2xl border border-gray-200/80 bg-white p-5 shadow-2xs transition-all hover:border-green-500/35 hover:shadow-sm">
    <div class="mb-4 flex items-center justify-between gap-3">
      <div class="flex min-w-0 items-center gap-3">
        <Bars3Icon class="h-4 w-4 shrink-0 cursor-move text-gray-300" />
        <span class="text-sm font-bold text-gray-800">Soal #{{ index + 1 }}</span>
        <span
          class="rounded-md px-2 py-0.5 text-[10px] font-bold uppercase"
          :class="isMCQ ? 'bg-blue-100 text-blue-700' : 'bg-amber-100 text-amber-700'"
        >
          {{ isMCQ ? 'PG' : 'Essay' }}
        </span>

        <!-- Preview thumbnail gambar soal -->
        <div v-if="question.image_url" class="relative shrink-0">
          <img
            :src="getImageUrl(question.image_url)"
            alt=""
            class="h-7 w-7 rounded-md border border-gray-200 object-cover"
            title="Soal ini memiliki gambar"
            @error="handleImageError"
          />
          <PhotoIcon
            class="pointer-events-none absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-sm bg-white p-[1px] text-green-600"
          />
        </div>

        <span v-if="question.score > 0" class="text-[11px] text-gray-500">
          {{ question.score }} poin
        </span>
      </div>

      <div class="flex shrink-0 items-center gap-1">
        <button
          type="button"
          :disabled="!canMoveUp"
          @click="$emit('move-up')"
          class="grid h-8 w-8 place-items-center rounded-lg text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-800 disabled:opacity-30"
          title="Pindah ke atas"
        >
          <ChevronUpIcon class="h-4 w-4" />
        </button>
        <button
          type="button"
          :disabled="!canMoveDown"
          @click="$emit('move-down')"
          class="grid h-8 w-8 place-items-center rounded-lg text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-800 disabled:opacity-30"
          title="Pindah ke bawah"
        >
          <ChevronDownIcon class="h-4 w-4" />
        </button>
        <button
          type="button"
          @click="collapsed = !collapsed"
          class="hidden h-8 items-center rounded-lg px-2 text-[11px] font-medium text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-800 sm:flex"
        >
          {{ collapsed ? 'Perluas' : 'Ringkas' }}
        </button>
        <button
          type="button"
          @click="$emit('remove')"
          class="grid h-8 w-8 place-items-center rounded-lg text-rose-500 transition-colors hover:bg-rose-50"
          title="Hapus soal"
        >
          <TrashIcon class="h-4 w-4" />
        </button>
      </div>
    </div>

    <template v-if="!collapsed">
      <MCQEditor
        v-if="isMCQ"
        :question="question"
        @change="handleQuestionChange"
      />
      <EssayEditor
        v-else
        :question="question"
        @change="handleQuestionChange"
      />
    </template>
  </div>
</template>