import { MODULE_BY_KEY } from './modules'
import { allRows, replaceRows } from './local-store'
import type { EntryRow } from './types'

export type FieldHandover = { version: 1; entries: Record<string, EntryRow[]> }

export function serializeHandover(): string {
  return JSON.stringify({ version: 1, entries: allRows() } satisfies FieldHandover)
}

export function readHandover(text: string): FieldHandover {
  const value = JSON.parse(text) as Partial<FieldHandover> | null
  if (value?.version !== 1 || !value.entries || typeof value.entries !== 'object' || Array.isArray(value.entries)) {
    throw new Error('请选择第一版交班文件')
  }
  const entries: FieldHandover['entries'] = {}
  for (const [key, rows] of Object.entries(value.entries)) {
    const meta = MODULE_BY_KEY.get(key)
    if (!meta || !Array.isArray(rows)) throw new Error(`交班模块无效：${key}`)
    const ids = new Set<number>()
    entries[key] = rows.map((row) => {
      if (!row || !Number.isSafeInteger(row.id) || row.id < 1 || ids.has(row.id) ||
          !meta.statuses.includes(row.status) || typeof row.pending !== 'boolean' || typeof row.abnormal !== 'boolean' ||
          meta.fields.some((field) => !['string', 'number', 'boolean'].includes(typeof row[field]))) {
        throw new Error(`${meta.name}存在无效或重复的记录`)
      }
      ids.add(row.id)
      const fields = Object.fromEntries(meta.fields.map((field) => [field, row[field]]))
      return { ...fields, id: row.id, status: row.status, pending: row.pending, abnormal: row.abnormal }
    })
  }
  if (!Object.keys(entries).length) throw new Error('交班文件没有业务模块')
  return { version: 1, entries }
}

export function applyHandover(handover: FieldHandover): void {
  replaceRows({ ...allRows(), ...handover.entries })
}
