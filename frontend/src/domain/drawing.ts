import type { EntryRow } from '@/data/types'

export const MODULE = 'drawing'
export const ENTITY = '实测图纸'
export const NAME = '实测图纸'
export const OPERATION_TERM = "提交确认"
export const FIELDS = ["图纸编号", "绘图比例", "绘图对象", "登记编号", "负责人", "生效版本", "附注"]
export const REQUIRED_FIELDS = ["图纸编号", "绘图比例", "绘图对象"]
export const STATUS_ORDER = ["草稿", "待确认", "已确认", "已撤回"]
export const ACTION_RULES: Record<string, string> = {"提交确认": "待确认", "确认实测图纸": "已确认", "撤回记录": "已撤回"}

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
  const code = (values["图纸编号"] || '').trim()
  if (code && !/^D\d{3,}$/.test(code)) {
    errors.push(`图纸编号格式应为D后跟至少三位数字，当前值：${code}`)
  }
  const scale = (values["绘图比例"] || '').trim()
  if (scale && !/^1:\d+$/.test(scale)) {
    errors.push(`绘图比例格式应为'1:N'，如1:50，当前值：${scale}`)
  }
  const duplicate = allRows.find(r => r["图纸编号"] === code && r.id !== Number(values.id || 0))
  if (duplicate) {
    errors.push(`图纸编号 ${code} 已存在，不能重复创建`)
  }
  return errors
}

export function crossReference(rows: EntryRow[], otherModuleRows: EntryRow[]): { ok: boolean; issues: string[] } {
  const issues: string[] = []
  const otherIds = new Set(otherModuleRows.map(r => String(r["登记编号"] || '')))
  rows.forEach((row, i) => {
    const ref = String(row["登记编号"] || '').trim()
    if (ref && !otherIds.has(ref)) {
      issues.push(`实测图纸第${i + 1}条引用的登记编号"${ref}"在关联模块中不存在`)
    }
  })
  return { ok: issues.length === 0, issues }
}
