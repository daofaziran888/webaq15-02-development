<template>
  <div class="app-shell">
    <aside class="app-side">
      <h1 class="app-title">考古探方记录台</h1>
      <nav class="nav-list">
        <RouterLink v-for="item in navItems" :key="item.path" :to="item.path" class="nav-item">
          {{ item.label }}
        </RouterLink>
        <a href="/desk.html" class="nav-item">性能剖析看板</a>
      </nav>
    </aside>
    <main class="app-main">
      <header class="app-head">
        <span class="head-desc">记录考古发掘的探方、层位、遗物和遗迹单位数据。</span>
      </header>
      <RouterView :key="$route.path" />
    </main>
  </div>
</template>

<script setup lang="ts">
const navItems = [{ label: "运营概览", path: "/" }, { label: "现场交班", path: "/handover" }, { label: "关联案卷", path: "/dossier" }, { label: "发掘复核", path: "/review" }, { label: "测绘证据", path: "/evidence" }, { label: "探方记录", path: "/trench" }, { label: "层位记录", path: "/layer" }, { label: "遗物登记", path: "/artifact" }, { label: "遗迹单位", path: "/feature" }, { label: "考古摄影", path: "/photo_arch" }, { label: "实测图纸", path: "/drawing" }, { label: "测年样品", path: "/sample_arch" }, { label: "单位记录", path: "/context_sheet" }, { label: "地表采集", path: "/grid_survey" }, { label: "剖面绘图", path: "/section_dwg" }, { label: "保护处理", path: "/conservation" }, { label: "陶片统计", path: "/ceramic" }, { label: "骨骼鉴定", path: "/bone_report" }, { label: "土样分析", path: "/soil_lab" }, { label: "物探记录", path: "/geo_survey" }, { label: "水平记录", path: "/level_log" }, { label: "三维建模", path: "/three_d_model" }, { label: "发掘简报", path: "/digest_report" }]
</script>
