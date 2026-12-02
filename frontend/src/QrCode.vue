<script setup>
import { computed } from 'vue'
import { qrToSvg } from './services/qr'

const props = defineProps({
  value: { type: String, required: true },
  size: { type: Number, default: 200 }
})

// The SVG is generated locally from the order code (only digits/paths), never from user HTML.
const svg = computed(() => qrToSvg(props.value))
</script>

<template>
  <div class="qr-code" :style="{ width: `${size}px`, height: `${size}px` }" v-html="svg"></div>
</template>

<style>
.qr-code { background: #fff; border-radius: 6px; padding: 6px; box-sizing: content-box; line-height: 0; }
.qr-code svg { width: 100%; height: 100%; display: block; }
</style>
