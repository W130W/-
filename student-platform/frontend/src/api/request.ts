import axios from 'axios'
import { ElMessage } from 'element-plus'

const request = axios.create({
  baseURL: '/api',
  timeout: 60000, // 60秒，支持 AI 接口
})

// 请求拦截器：自动附加 Token
request.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

// 响应拦截器：统一错误处理
request.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const status = error.response?.status
    const message = error.response?.data?.message || '网络错误，请稍后重试'

    if (status === 401) {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      ElMessage.error('登录已过期，请重新登录')
      const currentPath = window.location.pathname
      if (currentPath !== '/login' && currentPath !== '/register') {
        window.location.href = '/login'
      }
    } else if (status === 403) {
      ElMessage.error(message || '权限不足')
    } else if (status === 404) {
      // 404 不弹提示，由业务层处理
    } else if (status === 409) {
      ElMessage.warning(message)
    } else if (status === 400) {
      ElMessage.warning(message)
    } else if (status >= 500) {
      ElMessage.error('服务器错误，请稍后重试')
    } else if (!error.response) {
      // 网络断开
      ElMessage.error('网络连接失败，请检查网络')
    } else {
      ElMessage.error(message)
    }

    return Promise.reject(error)
  }
)

export default request
