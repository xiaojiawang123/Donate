'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { api } from '@/lib/api'
import { 
  Clock, 
  RefreshCw, 
  Trash2, 
  CheckCircle, 
  AlertCircle, 
  Play, 
  Pause,
  Activity,
  Calendar,
  DollarSign
} from 'lucide-react'
import toast from 'react-hot-toast'

interface SchedulerStatus {
  isInitialized: boolean
  contractAddress: string
  signerAddress: string
  timestamp: string
}

interface ExpiredProject {
  _id: string
  title: string
  deadline: string
  targetAmount: number
  currentAmount: number
  status: string
  creator: {
    name: string
    email: string
  }
}

export default function SchedulerAdmin() {
  const { user } = useAuth()
  const [status, setStatus] = useState<SchedulerStatus | null>(null)
  const [expiredProjects, setExpiredProjects] = useState<ExpiredProject[]>([])
  const [loading, setLoading] = useState(true)
  const [processing, setProcessing] = useState(false)

  useEffect(() => {
    if (user?.role === 'admin') {
      fetchStatus()
      fetchExpiredProjects()
    }
  }, [user])

  const fetchStatus = async () => {
    try {
      const response = await api.get('/scheduler/status')
      setStatus(response.data.data)
    } catch (error) {
      console.error('获取定时任务状态失败:', error)
      toast.error('获取定时任务状态失败')
    }
  }

  const fetchExpiredProjects = async () => {
    try {
      const response = await api.get('/projects/expired')
      setExpiredProjects(response.data.data)
    } catch (error) {
      console.error('获取过期项目失败:', error)
      toast.error('获取过期项目失败')
    } finally {
      setLoading(false)
    }
  }

  const handleManualCleanup = async () => {
    try {
      setProcessing(true)
      const response = await api.post('/scheduler/cleanup')
      toast.success(response.data.message)
      await fetchStatus()
      await fetchExpiredProjects()
    } catch (error) {
      console.error('手动清理失败:', error)
      toast.error('手动清理失败')
    } finally {
      setProcessing(false)
    }
  }

  const handleProcessExpired = async () => {
    try {
      setProcessing(true)
      const response = await api.post('/projects/process-expired')
      toast.success(response.data.message)
      await fetchExpiredProjects()
    } catch (error) {
      console.error('处理过期项目失败:', error)
      toast.error('处理过期项目失败')
    } finally {
      setProcessing(false)
    }
  }

  if (user?.role !== 'admin') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="h-16 w-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-4">访问被拒绝</h2>
          <p className="text-gray-600">您没有权限访问此页面</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">定时任务管理</h1>
          <p className="text-gray-600">管理系统自动清理和区块链操作</p>
        </div>

        {/* 系统状态 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <div className="bg-white rounded-2xl shadow-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-gray-900">系统状态</h2>
              <button
                onClick={fetchStatus}
                className="p-2 text-gray-400 hover:text-gray-600 transition-colors"
              >
                <RefreshCw className="h-5 w-5" />
              </button>
            </div>
            
            {status ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-gray-600">初始化状态</span>
                  <span className={`px-2 py-1 rounded-full text-sm ${
                    status.isInitialized 
                      ? 'bg-green-100 text-green-700' 
                      : 'bg-red-100 text-red-700'
                  }`}>
                    {status.isInitialized ? '已初始化' : '未初始化'}
                  </span>
                </div>
                
                <div className="flex items-center justify-between">
                  <span className="text-gray-600">合约地址</span>
                  <span className="text-sm font-mono text-gray-900 truncate max-w-xs">
                    {status.contractAddress}
                  </span>
                </div>
                
                <div className="flex items-center justify-between">
                  <span className="text-gray-600">管理员地址</span>
                  <span className="text-sm font-mono text-gray-900 truncate max-w-xs">
                    {status.signerAddress}
                  </span>
                </div>
                
                <div className="flex items-center justify-between">
                  <span className="text-gray-600">最后更新</span>
                  <span className="text-sm text-gray-900">
                    {new Date(status.timestamp).toLocaleString()}
                  </span>
                </div>
              </div>
            ) : (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
                <p className="text-gray-600">加载中...</p>
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl shadow-lg p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-4">快速操作</h2>
            
            <div className="space-y-4">
              <button
                onClick={handleManualCleanup}
                disabled={processing}
                className="w-full bg-blue-600 text-white py-3 px-4 rounded-xl hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-all flex items-center justify-center"
              >
                <RefreshCw className={`h-5 w-5 mr-2 ${processing ? 'animate-spin' : ''}`} />
                {processing ? '执行中...' : '手动清理'}
              </button>
              
              <button
                onClick={handleProcessExpired}
                disabled={processing || expiredProjects.length === 0}
                className="w-full bg-green-600 text-white py-3 px-4 rounded-xl hover:bg-green-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-all flex items-center justify-center"
              >
                <CheckCircle className="h-5 w-5 mr-2" />
                处理过期项目 ({expiredProjects.length})
              </button>
            </div>
          </div>
        </div>

        {/* 过期项目列表 */}
        <div className="bg-white rounded-2xl shadow-lg p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-gray-900">过期项目</h2>
            <button
              onClick={fetchExpiredProjects}
              className="p-2 text-gray-400 hover:text-gray-600 transition-colors"
            >
              <RefreshCw className="h-5 w-5" />
            </button>
          </div>

          {loading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
              <p className="text-gray-600">加载中...</p>
            </div>
          ) : expiredProjects.length === 0 ? (
            <div className="text-center py-8">
              <CheckCircle className="h-16 w-16 text-green-500 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">没有过期项目</h3>
              <p className="text-gray-600">所有项目都在有效期内</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="text-left py-3 px-4 font-semibold text-gray-900">项目名称</th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-900">组织者</th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-900">目标金额</th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-900">已筹集</th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-900">结束日期</th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-900">状态</th>
                  </tr>
                </thead>
                <tbody>
                  {expiredProjects.map((project) => (
                    <tr key={project._id} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="py-3 px-4">
                        <div className="font-medium text-gray-900">{project.title}</div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="text-gray-600">{project.creator.name}</div>
                        <div className="text-sm text-gray-500">{project.creator.email}</div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center text-gray-900">
                          <DollarSign className="h-4 w-4 mr-1" />
                          {project.targetAmount.toLocaleString()} ETH
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center text-gray-900">
                          <DollarSign className="h-4 w-4 mr-1" />
                          {project.currentAmount.toLocaleString()} ETH
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center text-gray-600">
                          <Calendar className="h-4 w-4 mr-1" />
                          {new Date(project.deadline).toLocaleDateString()}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-1 bg-red-100 text-red-700 text-sm rounded-full">
                          已过期
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
