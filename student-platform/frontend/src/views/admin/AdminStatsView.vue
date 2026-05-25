<template>
  <div class="page-container">
    <h2 class="page-title">📊 平台统计</h2>

    <el-row :gutter="16" style="margin-bottom: 20px;">
      <el-col :xs="24" :sm="12">
        <div class="chart-card">
          <div class="chart-title">用户角色分布</div>
          <div ref="roleChartRef" style="height: 220px;" />
        </div>
      </el-col>
      <el-col :xs="24" :sm="12">
        <div class="chart-card">
          <div class="chart-title">专区学习人数</div>
          <div ref="zoneChartRef" style="height: 220px;" />
        </div>
      </el-col>
    </el-row>
    <div class="chart-card">
      <div class="chart-title-row">
        <span class="chart-title">近30天平台趋势</span>
        <el-radio-group v-model="trendType" size="small" @change="renderTrendChart">
          <el-radio-button value="reg">注册人数</el-radio-button>
          <el-radio-button value="learning">学习人次</el-radio-button>
        </el-radio-group>
      </div>
      <div ref="trendChartRef" style="height: 280px;" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, nextTick } from 'vue'
import * as echarts from 'echarts'
import { adminApi } from '@/api'

const roleChartRef = ref<HTMLElement>()
const zoneChartRef = ref<HTMLElement>()
const trendChartRef = ref<HTMLElement>()
const trendType = ref('reg')
const trendData = ref<any>(null)

function renderRoleChart(data: any[]) {
  if (!roleChartRef.value) return
  const chart = echarts.init(roleChartRef.value)
  const roleMap: Record<string, string> = { student: '学生', teacher: '老师', admin: '管理员' }
  chart.setOption({
    tooltip: { trigger: 'item', formatter: '{b}: {c}人 ({d}%)' },
    legend: { bottom: 0, textStyle: { fontSize: 12 } },
    series: [{
      type: 'pie', radius: ['40%', '65%'], center: ['50%', '45%'],
      data: data.map(d => ({ name: roleMap[d.role] || d.role, value: d.count })),
      itemStyle: { borderRadius: 6 }, label: { show: false },
    }],
    color: ['#67c23a', '#e6a23c', '#f56c6c'],
  })
}

function renderZoneChart(data: any[]) {
  if (!zoneChartRef.value) return
  const chart = echarts.init(zoneChartRef.value)
  chart.setOption({
    tooltip: { trigger: 'axis' },
    grid: { left: 80, right: 20, top: 20, bottom: 30 },
    xAxis: { type: 'value', show: false },
    yAxis: { type: 'category', data: data.map(d => d.name), axisLabel: { fontSize: 11 } },
    series: [{
      type: 'bar', data: data.map(d => d.student_count),
      itemStyle: { color: '#6366f1', borderRadius: [0, 4, 4, 0] },
      label: { show: true, position: 'right', fontSize: 11 },
    }],
  })
}

function renderTrendChart() {
  if (!trendChartRef.value || !trendData.value) return
  const chart = echarts.init(trendChartRef.value)
  const typeMap: Record<string, { key: string; color: string }> = {
    reg: { key: 'reg_trend', color: '#10b981' },
    learning: { key: 'learning_trend', color: '#f59e0b' },
  }
  const cfg = typeMap[trendType.value]
  const raw = trendData.value[cfg.key] || []
  chart.setOption({
    tooltip: { trigger: 'axis' },
    grid: { left: 40, right: 20, top: 20, bottom: 40 },
    xAxis: { type: 'category', show: false },
    yAxis: { type: 'value', axisLabel: { fontSize: 11 } },
    series: [{
      type: 'line', smooth: true,
      data: raw.map((d: any) => d.count),
      itemStyle: { color: cfg.color },
      areaStyle: { color: cfg.color + '20' },
      lineStyle: { width: 2 },
    }],
  })
}

onMounted(async () => {
  try {
    const res: any = await adminApi.getPlatformTrend()
    trendData.value = res.data
    await nextTick()
    renderRoleChart(res.data.role_distribution || [])
    renderZoneChart(res.data.zone_stats || [])
    renderTrendChart()
  } catch {}
})
</script>

<style scoped>
.page-container { width: 100%; }
.page-title { font-size: 20px; font-weight: 700; color: var(--text-primary); margin-bottom: 20px; }

.chart-card {
  background: var(--bg-card);
  border-radius: var(--radius-md);
  padding: 20px;
  border: 1px solid var(--border-color);
}
.chart-title {
  font-size: 15px;
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: 12px;
  padding-left: 10px;
  border-left: 3px solid var(--brand-primary);
}
.chart-title-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}
</style>
