<template>
  <section class="page">
    <header class="page-head">
      <div><h2>关联案卷</h2><p class="page-desc">凭登记编号检查相关记录，再进入原模块办理。</p></div>
      <button v-if="groups.length" class="btn" type="button" @click="download">下载本案卷索引</button>
    </header>
    <form class="filter-bar" @submit.prevent="search">
      <label class="filter-item"><span>登记编号</span><input v-model="query" required /></label>
      <button class="btn primary" type="submit">查找案卷</button>
    </form>
    <p v-if="searched && !groups.length" role="status">没有匹配登记编号的记录</p>
    <RouterLink v-if="searched" :to="{ name: 'evidence', query: { register: searched } }">按登记编号查测绘证据</RouterLink>
    <article v-for="group in groups" :key="group.module">
      <h3>{{ moduleMeta(group.module).name }}</h3>
      <ul>
        <li v-for="row in group.rows" :key="row.id">
          <RouterLink :to="{ name: 'module', params: { moduleKey: group.module }, hash: `#entry-${row.id}` }">
            {{ row[moduleMeta(group.module).fields[0]] }}
          </RouterLink>
          <span> · {{ row.status }} · {{ row['负责人'] || '未登记负责人' }}</span>
        </li>
      </ul>
    </article>
  </section>
</template>

<script setup lang="ts">
import { ref, shallowRef } from 'vue'
import { useRoute } from 'vue-router'
import { listCrossModuleEntries, moduleMeta } from '@/api/local-service'

const registerFromEvidence = useRoute().query.register
const query = ref(typeof registerFromEvidence === 'string' ? registerFromEvidence : '')
const searched = ref('')
const groups = shallowRef<ReturnType<typeof listCrossModuleEntries>>([])

function search() {
  searched.value = query.value.trim()
  groups.value = searched.value ? listCrossModuleEntries(searched.value) : []
}

if (query.value) search()

function download() {
  const entries = groups.value.flatMap((group) => group.rows.map((row) => ({ module: group.module, ...row })))
  const url = URL.createObjectURL(new Blob([JSON.stringify({ version: 1, register: searched.value, entries })], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'dossier-index-v1.json'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
</script>
