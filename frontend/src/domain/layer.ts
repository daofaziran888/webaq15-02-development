import type { EntryRow } from '@/data/types'

export const MODULE = 'layer'
export const ENTITY = '层位记录'
export const NAME = '层位记录'
export const OPERATION_TERM = "提交确认"
export const FIELDS = ["层位编号", "土质土色", "包含物", "登记编号", "负责人", "生效版本", "附注"]
export const REQUIRED_FIELDS = ["层位编号", "土质土色", "包含物"]
export const STATUS_ORDER = ["草稿", "待确认", "已确认", "已撤回"]
export const ACTION_RULES: Record<string, string> = {"提交确认": "待确认", "确认层位记录": "已确认", "撤回记录": "已撤回"}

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
  const code = (values["层位编号"] || '').trim()
  if (code && !/^L\d{2,}$/.test(code)) {
    errors.push(`层位编号格式应为L后跟至少两位数字，当前值：${code}`)
  }
  const soil = (values["土质土色"] || '').trim()
  if (soil && soil.length < 2) {
    errors.push(`土质土色描述至少需要2个字符，当前值：${soil}`)
  }
  const inclusion = (values["包含物"] || '').trim()
  if (inclusion && inclusion.length < 2) {
    errors.push(`包含物描述至少需要2个字符，当前值：${inclusion}`)
  }
  const duplicate = allRows.find(r => r["层位编号"] === code && r.id !== Number(values.id || 0))
  if (duplicate) {
    errors.push(`层位编号 ${code} 已存在，不能重复创建`)
  }
  return errors
}

export function crossReference(rows: EntryRow[], otherModuleRows: EntryRow[]): { ok: boolean; issues: string[] } {
  const issues: string[] = []
  const otherIds = new Set(otherModuleRows.map(r => String(r["登记编号"] || '')))
  rows.forEach((row, i) => {
    const ref = String(row["登记编号"] || '').trim()
    if (ref && !otherIds.has(ref)) {
      issues.push(`层位记录第${i + 1}条引用的登记编号"${ref}"在关联模块中不存在`)
    }
  })
  return { ok: issues.length === 0, issues }
}
