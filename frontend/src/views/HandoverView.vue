<template>
  <section class="page">
    <header class="page-head">
      <div>
        <h2>现场交班</h2>
        <p class="page-desc">用交班副本在另一台电脑接续工作。本次只替换文件包含的模块。</p>
      </div>
      <button class="btn" type="button" @click="download">下载交班副本</button>
    </header>
    <label class="filter-item">
      <span>第一版交班文件</span>
      <input type="file" accept=".json,application/json" @change="readFile" />
    </label>
    <template v-if="draft">
      <h3>待接收模块</h3>
      <table class="data-table">
        <thead><tr><th>模块</th><th>记录数</th></tr></thead>
        <tbody>
          <tr v-for="(rows, key) in draft.entries" :key="key">
            <td>{{ moduleMeta(key).name }}</td><td>{{ rows.length }}</td>
          </tr>
        </tbody>
      </table>
      <button class="btn primary" type="button" @click="receive">确认接班</button>
    </template>
    <p role="status">{{ message }}</p>
  </section>
</template>

<script setup lang="ts">
import { shallowRef, ref } from 'vue'
import { moduleMeta } from '@/api/local-service'
import { applyHandover, readHandover, serializeHandover, type FieldHandover } from '@/data/field-handover'

const draft = shallowRef<FieldHandover>()
const message = ref('')
let selection = 0

async function readFile(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0]
  const current = ++selection
  draft.value = undefined
  message.value = ''
  if (!file) return
  try {
    const candidate = readHandover(await file.text())
    if (current === selection) draft.value = candidate
  } catch (error) {
    if (current === selection) message.value = error instanceof Error ? error.message : '读取交班文件失败'
  }
}

function receive() {
  if (!draft.value) return
  try {
    applyHandover(draft.value)
    draft.value = undefined
    message.value = '已接班，可返回各模块办理'
  } catch {
    message.value = '交班文件未写入，请检查浏览器存储空间'
  }
}

function download() {
  const url = URL.createObjectURL(new Blob([serializeHandover()], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'field-handover-v1.json'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
</script>
