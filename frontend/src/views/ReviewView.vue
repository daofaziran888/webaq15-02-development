<template>
  <section class="page">
    <header class="page-head">
      <div><h2>发掘复核</h2><p class="page-desc">按模块、负责人查看待复核和撤回的记录。</p></div>
    </header>
    <form class="filter-bar" @submit.prevent="reload">
      <label class="filter-item">
        <span>复核模块</span>
        <select v-model="moduleKey"><option value="">全部模块</option><option v-for="meta in MODULES" :key="meta.key" :value="meta.key">{{ meta.name }}</option></select>
      </label>
      <label class="filter-item"><span>负责人</span><input v-model="owner" /></label>
      <button class="btn primary" type="submit">更新复核清单</button>
    </form>
    <p role="status">找到 {{ results.length }} 笔待办</p>
    <div class="table-scroll">
      <table class="data-table">
        <thead><tr><th>模块</th><th>记录</th><th>登记编号</th><th>负责人</th><th>当前状态</th><th>办理</th></tr></thead>
        <tbody>
          <tr v-for="item in results" :key="`${item.meta.key}:${item.row.id}`">
            <td>{{ item.meta.name }}</td>
            <td><RouterLink :to="{ name: 'module', params: { moduleKey: item.meta.key }, hash: `#entry-${item.row.id}` }">{{ item.row[item.meta.fields[0]] }}</RouterLink></td>
            <td>{{ item.row['登记编号'] }}</td><td>{{ item.row['负责人'] }}</td><td>{{ item.row.status }}</td>
            <td><button v-if="item.row.pending" class="link" @click="confirm(item.meta, item.row)">确认</button></td>
          </tr>
        </tbody>
      </table>
    </div>
    <p v-if="message" role="alert">{{ message }}</p>
  </section>
</template>

<script setup lang="ts">
import { ref, shallowRef } from 'vue'
import { listEntries, runAction } from '@/api/local-service'
import { MODULES } from '@/data/modules'
import type { EntryRow, ModuleMeta } from '@/data/types'

const moduleKey = ref('')
const owner = ref('')
const message = ref('')
const results = shallowRef<{ meta: ModuleMeta; row: EntryRow }[]>([])

function reload() {
  results.value = MODULES.filter((meta) => !moduleKey.value || meta.key === moduleKey.value).flatMap((meta) =>
    listEntries(meta.key, { 负责人: owner.value }).items.filter((row) => row.pending || row.abnormal).map((row) => ({ meta, row })),
  )
}

function confirm(meta: ModuleMeta, row: EntryRow) {
  const action = meta.actions.find((candidate) => meta.actionTargets[candidate] === '已确认')
  if (!action) {
    message.value = '此模块需在原页面办理'
    return
  }
  const result = runAction(meta.key, row.id, action)
  message.value = result.message
  if (result.ok) reload()
}

reload()
</script>
