import * as trench from './trench'
import * as layer from './layer'
import * as artifact from './artifact'
import * as feature from './feature'
import * as photo_arch from './photo_arch'
import * as drawing from './drawing'
import * as sample_arch from './sample_arch'
import * as context_sheet from './context_sheet'
import * as grid_survey from './grid_survey'
import * as section_dwg from './section_dwg'
import * as conservation from './conservation'
import * as ceramic from './ceramic'
import * as bone_report from './bone_report'
import * as soil_lab from './soil_lab'
import * as geo_survey from './geo_survey'
import * as level_log from './level_log'
import * as three_d_model from './three_d_model'
import * as digest_report from './digest_report'

const DOMAINS = {
  trench,
  layer,
  artifact,
  feature,
  photo_arch,
  drawing,
  sample_arch,
  context_sheet,
  grid_survey,
  section_dwg,
  conservation,
  ceramic,
  bone_report,
  soil_lab,
  geo_survey,
  level_log,
  three_d_model,
  digest_report,
}

export function domainFor(key: string) {
  const domain = DOMAINS[key as keyof typeof DOMAINS]
  if (!domain) throw new Error(`没有登记名为 ${key} 的本地领域模块`)
  return domain
}
