# 考古探方记录台

记录考古发掘的探方、层位、遗物和遗迹单位数据。

界面使用 Vue 3 + Vite + TypeScript。业务数据由
`frontend/src/data/` 下的本地数据层提供：首次打开用示例数据播种，之后的登记、筛选与状态流转
结果都持久化在浏览器 `localStorage` 里，刷新或重开浏览器都还在。dev server 已关掉自动打开页面，
启动后按终端打印的地址手工打开。

## 目录结构

```text
.
├── frontend/                 Vue 3 + Vite + TypeScript 前端（唯一运行单元）
│   ├── src/views/WorkbenchView.vue|tsx  全部模块共享工作台
│   ├── src/domain/           每个模块独立数据计算与状态逻辑
│   ├── src/api/local-service.ts   本地数据服务：列表、筛选、动作流转、导出
│   ├── src/data/             模块元数据 / 示例数据 / localStorage 持久化
│   └── vite.config.ts        dev server 配置（open: false，无 /api 代理）
├── .gitignore
└── docker-compose.yml
```

## 启动

```bash
cd frontend
npm ci
npm run dev
```

前端默认监听 `http://127.0.0.1:5173/`，dev server 不会自动打开浏览器，需要自己访问。

现场交班支持在两台浏览器之间下载和接收第一版 JSON 副本。关联案卷可按登记编号跳转到原记录并下载索引。发掘复核可按负责人筛待办并办理确认。测绘证据可通过关联案卷核对原始点表并取回测量单。性能剖析看板通过侧栏打开。

生产构建：

```bash
cd frontend
npm run build
```

## 业务模块

| 模块 | 目录 | 业务对象 | 主要字段 |
| --- | --- | --- | --- |
| 探方记录 | `trench` | 探方记录 | 探方编号、探方尺寸、方位角 |
| 层位记录 | `layer` | 层位记录 | 层位编号、土质土色、包含物 |
| 遗物登记 | `artifact` | 遗物登记 | 遗物编号、器物类型、出土层位 |
| 遗迹单位 | `feature` | 遗迹单位 | 遗迹编号、遗迹类型、开口层位 |
| 考古摄影 | `photo_arch` | 考古摄影 | 照片编号、拍摄对象、拍摄方向 |
| 实测图纸 | `drawing` | 实测图纸 | 图纸编号、绘图比例、绘图对象 |
| 测年样品 | `sample_arch` | 测年样品 | 样品编号、样品材质、取样位置 |
| 单位记录 | `context_sheet` | 单位记录 | 记录编号、堆积性质、叠压关系 |
| 地表采集 | `grid_survey` | 地表采集 | 采集编号、网格坐标、遗物类型 |
| 剖面绘图 | `section_dwg` | 剖面绘图 | 剖面编号、剖面方位、比例尺 |
| 保护处理 | `conservation` | 保护处理 | 处理编号、处理方法、处理日期 |
| 陶片统计 | `ceramic` | 陶片统计 | 统计编号、陶系分类、数量 |
| 骨骼鉴定 | `bone_report` | 骨骼鉴定 | 鉴定编号、种属、部位 |
| 土样分析 | `soil_lab` | 土样分析 | 分析编号、分析项目、结果值 |
| 物探记录 | `geo_survey` | 物探记录 | 测线编号、探测方法、异常区域 |
| 水平记录 | `level_log` | 水平记录 | 记录日期、水平标高、记录人员 |
| 三维建模 | `three_d_model` | 三维建模 | 模型编号、建模范围、精度等级 |
| 发掘简报 | `digest_report` | 发掘简报 | 简报编号、编写人、完成日期 |

## 约定

- 所有模块共享 `frontend/src/views/WorkbenchView.vue|tsx`，读写统一走
  `frontend/src/api/local-service.ts`。
- 字段、状态、动作与流转目标集中在 `frontend/src/data/modules.ts`；示例数据在
  `frontend/src/data/seed.ts`。
- 状态流转由 `local-service.ts` 统一落盘，模块级字段校验和动作规则在
  `frontend/src/domain/<模块>.ts`，共享页面不写业务判断。
- 想回到初始数据：清掉浏览器里 `archaeo-desk:entries` 这一项，或调用 `resetModule(模块)`。
