import { defineStore } from 'pinia'
import { ref } from 'vue'
import { statsApi } from '@/api'

export const useStatsStore = defineStore('stats', () => {
  const learningStats = ref<any[]>([])
  const lastUpdated = ref(0)

  // 刷新学习统计（强制或超过30秒自动刷新）
  async function refreshLearning(force = false) {
    const now = Date.now()
    if (!force && now - lastUpdated.value < 30000) return // 30秒内不重复请求
    try {
      const res: any = await statsApi.getMyLearning()
      learningStats.value = res.data || []
      lastUpdated.value = now
    } catch {}
  }

  // 计算汇总数据
  function getSummary() {
    const zones = learningStats.value.length
    const completed = learningStats.value.reduce((s, z) => s + (z.completed_materials || 0), 0)
    const totalSec = learningStats.value.reduce((s, z) => s + (z.total_duration || 0), 0)
    const duration = totalSec > 0 ? `${Math.floor(totalSec / 60)}分钟` : '0分钟'
    return { zones, completed, duration }
  }

  return { learningStats, lastUpdated, refreshLearning, getSummary }
})
