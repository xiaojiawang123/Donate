import axios from 'axios'

export const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api',
  timeout: 30000, // 增加到30秒
  headers: {
    'Content-Type': 'application/json',
  },
})

// 请求拦截器
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// 响应拦截器
api.interceptors.response.use(
  (response) => {
    // 确保返回的数据格式正确
    if (response.data && typeof response.data === 'object') {
      // 如果数据有嵌套结构，尝试提取数组
      if (response.data.projects && Array.isArray(response.data.projects)) {
        response.data = response.data.projects
      } else if (response.data.data && Array.isArray(response.data.data)) {
        response.data = response.data.data
      }
    }
    return response
  },
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token')
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

// 项目黑名单管理API
export const updateProjectBlacklistStatus = async (projectId: string, blacklisted: boolean) => {
  try {
    const response = await api.put(`/projects/${projectId}/blacklist`, { blacklisted })
    return response.data
  } catch (error) {
    console.error('更新项目黑名单状态失败:', error)
    throw error
  }
}