import type { EntryRow } from '@/data/types'

export const MODULE = 'photo_arch'
export const ENTITY = '考古摄影'
export const NAME = '考古摄影'
export const OPERATION_TERM = "提交确认"
export const FIELDS = ["照片编号", "拍摄对象", "拍摄方向", "登记编号", "负责人", "生效版本", "附注"]
export const REQUIRED_FIELDS = ["照片编号", "拍摄对象", "拍摄方向"]
export const STATUS_ORDER = ["草稿", "待确认", "已确认", "已撤回"]
export const ACTION_RULES: Record<string, string> = {"提交确认": "待确认", "确认考古摄影": "已确认", "撤回记录": "已撤回"}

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
  const code = (values["照片编号"] || '').trim()
  if (code && !/^P\d{3,}$/.test(code)) {
    errors.push(`照片编号格式应为P后跟至少三位数字，当前值：${code}`)
  }
  const directions = ["正北", "正南", "正东", "正西", "东北", "西北", "东南", "西南", "顶部", "底部"]
  const dir = (values["拍摄方向"] || '').trim()
  if (dir && !directions.includes(dir)) {
    errors.push(`拍摄方向需为已知方向之一：${directions.join('、')}，当前值：${dir}`)
  }
  const subject = (values["拍摄对象"] || '').trim()
  if (subject && subject.length < 2) {
    errors.push(`拍摄对象描述至少需要2个字符，当前值：${subject}`)
  }
  const duplicate = allRows.find(r => r["照片编号"] === code && r.id !== Number(values.id || 0))
  if (duplicate) {
    errors.push(`照片编号 ${code} 已存在，不能重复创建`)
  }
  return errors
}

export function crossReference(rows: EntryRow[], otherModuleRows: EntryRow[]): { ok: boolean; issues: string[] } {
  const issues: string[] = []
  const otherIds = new Set(otherModuleRows.map(r => String(r["登记编号"] || '')))
  rows.forEach((row, i) => {
    const ref = String(row["登记编号"] || '').trim()
    if (ref && !otherIds.has(ref)) {
      issues.push(`考古摄影第${i + 1}条引用的登记编号"${ref}"在关联模块中不存在`)
    }
  })
  return { ok: issues.length === 0, issues }
}
