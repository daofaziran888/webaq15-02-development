import { MODULE_BY_KEY } from '@/data/modules'
import { allRows, listRows, resetRows, saveRows } from '@/data/local-store'
import type { ActionResult, EntryRow, ModuleMeta, OverviewResult, PageResult } from '@/data/types'
import { domainFor } from '@/domain'

// 会写进数据的「往回走」动作：命中就把这条记录标成异常态，看板上能一眼看出来。
const NEGATIVE_ACTIONS = ['撤回', '撤销', '作废', '拒绝', '驳回', '停用', '忽略', '下线', '回滚']

export function moduleMeta(key: string): ModuleMeta {
  const meta = MODULE_BY_KEY.get(key)
  if (!meta) {
    throw new Error(`没有登记名为 ${key} 的业务模块`)
  }
  return meta
}

export function filterRows(rows: EntryRow[], filters: Record<string, string>): EntryRow[] {
  const pairs = Object.entries(filters).filter(([, value]) => value.trim() !== '')
  if (pairs.length === 0) {
    return rows
  }
  return rows.filter((row) =>
    pairs.every(([field, value]) => String(row[field] ?? '').includes(value.trim())),
  )
}

export function listEntries(key: string, filters: Record<string, string> = {}): PageResult {
  const matched = filterRows(listRows(key), filters)
  return { items: matched, total: matched.length, page: 1, size: matched.length }
}

export function createEntry(key: string, values: Record<string, string>): ActionResult {
  const meta = moduleMeta(key)
  const missing = domainFor(key).validate(values)
  if (missing.length) {
    return { ok: false, message: `缺少必填字段：${missing.join('、')}` }
  }
  const rows = listRows(key)
  const id = Math.max(0, ...rows.map((row) => Number(row.id) || 0)) + 1
  const entry: EntryRow = {
    id,
    ...Object.fromEntries(meta.fields.map((field) => [field, values[field]?.trim() ?? ''])),
    status: meta.statuses[0],
    pending: true,
    abnormal: false,
  }
  saveRows(key, [...rows, entry])
  return { ok: true, message: `${meta.entity}已登记` }
}

export function runAction(key: string, id: number, action: string): ActionResult {
  const meta = moduleMeta(key)
  const target = domainFor(key).actionTarget(action)
  if (!target) {
    return { ok: false, message: `${meta.entity}没有登记「${action}」这个动作` }
  }
  const rows = listRows(key)
  const index = rows.findIndex((row) => Number(row.id) === id)
  if (index < 0) {
    return { ok: false, message: `没有找到编号为 ${id} 的${meta.entity}` }
  }
  const hold = meta.hold
  if (hold && action === hold.action) {
    const link = rows[index][hold.match_field]
    if (!link || listRows(hold.source).some(row => row[hold.match_field] === link && row.status === hold.source_status)) {
      return { ok: false, message: hold.message }
    }
  }
  const lastStatus = meta.statuses[meta.statuses.length - 1]
  const updated: EntryRow = {
    ...rows[index],
    status: target,
    pending: target !== lastStatus && target !== '已确认',
    abnormal: NEGATIVE_ACTIONS.some((verb) => action.startsWith(verb)),
  }
  const next = [...rows]
  next[index] = updated
  saveRows(key, next)
  return { ok: true, message: `${meta.entity}已${action}，当前状态「${target}」` }
}

export function resetModule(key: string): PageResult {
  resetRows(key)
  return listEntries(key)
}

function csvCell(value: unknown): string {
  let text = value === null || value === undefined ? '' : String(value)
  if (/^[=+@-]/.test(text)) text = `'${text}`
  return `"${text.replace(/"/g, '""')}"`
}

export function exportEntries(
  key: string,
  filters: Record<string, string> = {},
): { filename: string; content: string } {
  const meta = moduleMeta(key)
  const header = ['id', ...meta.fields, 'status']
  const lines = [header.map(csvCell).join(',')]
  for (const row of filterRows(listRows(key), filters)) {
    lines.push([row.id, ...meta.fields.map((field) => row[field] ?? ''), row.status].map(csvCell).join(','))
  }
  return { filename: `${meta.key}.csv`, content: `\uFEFF${lines.join('\n')}` }
}

export function downloadEntries(key: string, filters: Record<string, string> = {}): void {
  const { filename, content } = exportEntries(key, filters)
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  document.body.removeChild(anchor)
  URL.revokeObjectURL(url)
}

export function loadOverview(): OverviewResult {
  const rows = allRows()
  const modules = [...MODULE_BY_KEY.values()].map((meta) => {
    const entries = rows[meta.key] ?? []
    return {
      name: meta.name,
      created: entries.length,
      pending: entries.filter((row) => row.pending).length,
      abnormal: entries.filter((row) => row.abnormal).length,
    }
  })
  const cards = [
    { label: '业务模块', value: modules.length },
    { label: '登记总量', value: modules.reduce((sum, item) => sum + item.created, 0) },
    { label: '待处理', value: modules.reduce((sum, item) => sum + item.pending, 0) },
    { label: '异常量', value: modules.reduce((sum, item) => sum + item.abnormal, 0) },
  ]
  return { cards, modules }
}

// 跨模块查询：按登记编号列出所有模块中匹配的记录
export function listCrossModuleEntries(registerId: string): { module: string; rows: EntryRow[] }[] {
  const rows = allRows()
  const result: { module: string; rows: EntryRow[] }[] = []
  for (const meta of MODULE_BY_KEY.values()) {
    const entries = (rows[meta.key] ?? []).filter(
      (row) => String(row["登记编号"] ?? '') === registerId,
    )
    if (entries.length > 0) {
      result.push({ module: meta.key, rows: entries })
    }
  }
  return result
}

// 按父模块查询下游：列出所有hold源为指定模块的记录
export function listEntriesByParent(sourceKey: string): { module: string; rows: EntryRow[] }[] {
  const rows = allRows()
  const result: { module: string; rows: EntryRow[] }[] = []
  for (const meta of MODULE_BY_KEY.values()) {
    if (meta.hold && meta.hold.source === sourceKey) {
      const entries = rows[meta.key] ?? []
      if (entries.length > 0) {
        result.push({ module: meta.key, rows: entries })
      }
    }
  }
  return result
}

// 跨模块汇总：按登记编号聚合所有模块的统计数据
export function aggregateByRegisterId(): { registerId: string; modules: string[]; count: number }[] {
  const rows = allRows()
  const map = new Map<string, { modules: Set<string>; count: number }>()
  for (const meta of MODULE_BY_KEY.values()) {
    for (const row of rows[meta.key] ?? []) {
      const regId = String(row["登记编号"] ?? '').trim()
      if (!regId) continue
      if (!map.has(regId)) {
        map.set(regId, { modules: new Set(), count: 0 })
      }
      const entry = map.get(regId)!
      entry.modules.add(meta.key)
      entry.count++
    }
  }
  return [...map.entries()].map(([registerId, data]) => ({
    registerId,
    modules: [...data.modules],
    count: data.count,
  }))
}

// 跨模块CSV导出
export function exportCrossModule(): { filename: string; content: string } {
  const rows = allRows()
  const lines: string[] = []
  lines.push(`\uFEFF模块,记录ID,登记编号,状态,待处理,异常`)
  for (const meta of MODULE_BY_KEY.values()) {
    for (const row of rows[meta.key] ?? []) {
      const cells = [
        csvCell(meta.key),
        csvCell(row.id),
        csvCell(row["登记编号"] ?? ''),
        csvCell(row.status),
        csvCell(row.pending),
        csvCell(row.abnormal),
      ]
      lines.push(cells.join(','))
    }
  }
  return { filename: 'cross-module-export.csv', content: lines.join('\n') }
}

// 跨模块依赖检查：检查某模块确认前其下游hold依赖
export function checkCrossModuleHold(sourceKey: string): { downstream: string[]; message: string } {
  const downstream: string[] = []
  for (const meta of MODULE_BY_KEY.values()) {
    if (meta.hold && meta.hold.source === sourceKey) {
      downstream.push(meta.key)
    }
  }
  if (downstream.length === 0) {
    return { downstream, message: '该模块无下游约束模块' }
  }
  return {
    downstream,
    message: `确认操作将影响以下模块：${downstream.join('、')}，请确认下游数据状态`,
  }
}
