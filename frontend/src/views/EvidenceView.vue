<template>
  <section class="page">
    <header class="page-head"><div><h2>测绘证据</h2><p class="page-desc">按登记编号核对布点，取回原始测量单作为复核依据。</p></div></header>
    <p v-if="message" role="status">{{ message }}</p>
    <label v-if="sheets.length" class="filter-item">
      <span>测量单</span>
      <select v-model="active"><option v-for="sheet in sheets" :key="sheet.id" :value="sheet.id">{{ sheet.title }}</option></select>
    </label>
    <article v-if="selected">
      <h3>{{ selected.title }}</h3>
      <p>{{ selected.kind }} · {{ selected.register }}</p>
      <RouterLink :to="{ name: 'dossier', query: { register: selected.register } }">核对关联案卷</RouterLink>
      <p v-if="activeSheet">{{ activeSheet.datum }} · {{ activeSheet.points.length }} 个测点</p>
      <div v-if="activeSheet" class="table-scroll">
        <table class="data-table">
          <thead><tr><th>测点</th><th>东坐标</th><th>北坐标</th><th>标高</th></tr></thead>
          <tbody><tr v-for="point in activeSheet.points" :key="point.point"><td>{{ point.point }}</td><td>{{ point.east }}</td><td>{{ point.north }}</td><td>{{ point.elevation }}</td></tr></tbody>
        </table>
      </div>
      <button v-if="activeSheet" class="btn" type="button" @click="download">取回原始测量单</button>
    </article>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, shallowRef } from 'vue'
import { useRoute } from 'vue-router'

type CatalogEntry = { id: string; register: string; title: string; kind: string; file: string }
type Sheet = { version: 1; id: string; register: string; datum: string; points: { point: string; east: number; north: number; elevation: number }[] }
const base = `${import.meta.env.BASE_URL}evidence/`
const route = useRoute()
const sheets = shallowRef<CatalogEntry[]>([])
const byId = ref<Record<string, Sheet>>({})
const active = ref('')
const message = ref('')
const selected = computed(() => sheets.value.find((sheet) => sheet.id === active.value))
const activeSheet = computed(() => byId.value[active.value])

async function fetchJson<T>(name: string): Promise<T> {
  const response = await fetch(`${base}${name}`)
  if (!response.ok) throw new Error(`读取测量资料失败：${response.status}`)
  return response.json() as Promise<T>
}

onMounted(async () => {
  message.value = '正在读取测绘资料'
  try {
    const catalog = await fetchJson<{ sheets: CatalogEntry[] }>('catalog.json')
    const entries = await Promise.all(catalog.sheets.map(async (sheet) => [sheet.id, await fetchJson<Sheet>(sheet.file)] as const))
    byId.value = Object.fromEntries(entries)
    sheets.value = catalog.sheets
    active.value = (catalog.sheets.find((sheet) => sheet.register === route.query.register) ?? catalog.sheets[0])?.id ?? ''
    message.value = sheets.value.length ? '' : '暂未登记测量单'
  } catch (error) {
    message.value = error instanceof Error ? error.message : '读取测绘资料失败'
  }
})

function download() {
  if (!activeSheet.value) return
  const url = URL.createObjectURL(new Blob([JSON.stringify(activeSheet.value)], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = selected.value?.file || 'measurement.json'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
</script>
