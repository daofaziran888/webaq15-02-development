import type { EntryRow } from '@/data/types'

export const MODULE = 'level_log'
export const ENTITY = '水平记录'
export const NAME = '水平记录'
export const OPERATION_TERM = "提交确认"
export const FIELDS = ["记录日期", "水平标高", "记录人员", "登记编号", "负责人", "生效版本", "附注"]
export const REQUIRED_FIELDS = ["记录日期", "水平标高", "记录人员"]
export const STATUS_ORDER = ["草稿", "待确认", "已确认", "已撤回"]
export const ACTION_RULES: Record<string, string> = {"提交确认": "待确认", "确认水平记录": "已确认", "撤回记录": "已撤回"}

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
