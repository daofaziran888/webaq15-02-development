import type { EntryRow } from '@/data/types'

export const MODULE = 'feature'
export const ENTITY = '遗迹单位'
export const NAME = '遗迹单位'
export const OPERATION_TERM = "提交确认"
export const FIELDS = ["遗迹编号", "遗迹类型", "开口层位", "登记编号", "负责人", "生效版本", "附注"]
export const REQUIRED_FIELDS = ["遗迹编号", "遗迹类型", "开口层位"]
export const STATUS_ORDER = ["草稿", "待确认", "已确认", "已撤回"]
export const ACTION_RULES: Record<string, string> = {"提交确认": "待确认", "确认遗迹单位": "已确认", "撤回记录": "已撤回"}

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
  const code = (values["遗迹编号"] || '').trim()
  if (code && !/^R\d{3,}$/.test(code)) {
    errors.push(`遗迹编号格式应为R后跟至少三位数字，当前值：${code}`)
  }
  const relicTypes = ["房址", "灰坑", "墓葬", "窑址", "沟渠", "道路", "墙基", "柱洞", "其他"]
  const relicType = (values["遗迹类型"] || '').trim()
  if (relicType && !relicTypes.includes(relicType)) {
    errors.push(`遗迹类型需为已知类型之一：${relicTypes.join('、')}，当前值：${relicType}`)
  }
  const layer = (values["开口层位"] || '').trim()
  if (layer && !/^L\d{2,}$/.test(layer)) {
    errors.push(`开口层位格式应为L后跟至少两位数字，当前值：${layer}`)
  }
  const duplicate = allRows.find(r => r["遗迹编号"] === code && r.id !== Number(values.id || 0))
  if (duplicate) {
    errors.push(`遗迹编号 ${code} 已存在，不能重复创建`)
  }
  return errors
}

export function crossReference(rows: EntryRow[], otherModuleRows: EntryRow[]): { ok: boolean; issues: string[] } {
  const issues: string[] = []
  const otherIds = new Set(otherModuleRows.map(r => String(r["登记编号"] || '')))
  rows.forEach((row, i) => {
    const ref = String(row["登记编号"] || '').trim()
    if (ref && !otherIds.has(ref)) {
      issues.push(`遗迹单位第${i + 1}条引用的登记编号"${ref}"在关联模块中不存在`)
    }
  })
  return { ok: issues.length === 0, issues }
}
