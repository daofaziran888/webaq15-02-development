import type { EntryRow } from '@/data/types'
import { listRows } from '@/data/local-store'

export const MODULE = 'trench'
export const ENTITY = '探方记录'
export const NAME = '探方记录'
export const OPERATION_TERM = "提交确认"
export const FIELDS = ["探方编号", "探方尺寸", "方位角", "登记编号", "负责人", "生效版本", "附注"]
export const REQUIRED_FIELDS = ["探方编号", "探方尺寸", "方位角"]
export const STATUS_ORDER = ["草稿", "待确认", "已确认", "已撤回"]
export const ACTION_RULES: Record<string, string> = {"提交确认": "待确认", "确认探方记录": "已确认", "撤回记录": "已撤回"}

export function validate(values: Record<string, string>): string[] {
  return REQUIRED_FIELDS.filter((field) => !values[field]?.trim())
}

export function actionTarget(action: string): string | undefined {
  return ACTION_RULES[action]
}

export function domainSnapshot(rows: EntryRow[]) {
  return {
    module: MODULE,
    entity: ENTITY,
    artifact: `${ENTITY}状态记录`,
    count: rows.length,
    abnormal: rows.filter((row) => row.abnormal).length,
    byStatus: Object.fromEntries(
      STATUS_ORDER.map((status) => [status, rows.filter((row) => row.status === status).length]),
    ),
  }
}

export function validateBusiness(values: Record<string, string>, allRows: EntryRow[]): string[] {
  const errors: string[] = []
  const code = (values["探方编号"] || '').trim()
  if (code && !/^T\d{2,}$/.test(code)) {
    errors.push(`探方编号格式应为T后跟至少两位数字，当前值：${code}`)
  }
  const size = (values["探方尺寸"] || '').trim()
  if (size && !/^\d+x\d+$/.test(size)) {
    errors.push(`探方尺寸格式应为'长x宽'，如5x5，当前值：${size}`)
  }
  const az = (values["方位角"] || '').trim()
  if (az) {
    const n = Number(az)
    if (isNaN(n) || n < 0 || n > 360) {
      errors.push(`方位角需为0-360之间的数值，当前值：${az}`)
    }
  }
  const duplicate = allRows.find(r => r["探方编号"] === code && r.id !== Number(values.id || 0))
  if (duplicate) {
    errors.push(`探方编号 ${code} 已存在，不能重复创建`)
  }
  return errors
}

export function crossReference(rows: EntryRow[], otherModuleRows: EntryRow[]): { ok: boolean; issues: string[] } {
  const issues: string[] = []
  const otherIds = new Set(otherModuleRows.map(r => String(r["登记编号"] || '')))
  rows.forEach((row, i) => {
    const ref = String(row["登记编号"] || '').trim()
    if (ref && !otherIds.has(ref)) {
      issues.push(`探方记录第${i + 1}条引用的登记编号"${ref}"在关联模块中不存在`)
    }
  })
  return { ok: issues.length === 0, issues }
}
