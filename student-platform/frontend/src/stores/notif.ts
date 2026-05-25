import { defineStore } from 'pinia'
import { ref } from 'vue'
import { notificationApi } from '@/api'

export const useNotifStore = defineStore('notif', () => {
  const unreadCount = ref(0)
  let timer: ReturnType<typeof setInterval> | null = null

  async function fetchUnread() {
    try {
      const res: any = await notificationApi.getUnreadCount()
      unreadCount.value = res.data?.count || 0
    } catch (err) {
      console.error('[NOTIF] 获取未读通知数量失败:', err)
    }
  }

  function startPolling(interval = 15000) {
    fetchUnread()
    if (timer) clearInterval(timer)
    timer = setInterval(fetchUnread, interval)
  }

  function stopPolling() {
    if (timer) { clearInterval(timer); timer = null }
  }

  function decrement() {
    if (unreadCount.value > 0) unreadCount.value--
  }

  function clear() {
    unreadCount.value = 0
  }

  return { unreadCount, fetchUnread, startPolling, stopPolling, decrement, clear }
})
