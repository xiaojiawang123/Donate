'use client'

import { useState, useEffect } from 'react'
import { Eye, Users, DollarSign, TrendingUp, Database } from 'lucide-react'
import { getFundMePlatformContract } from '@/lib/contract'
import { api } from '@/lib/api'
import { ethers } from 'ethers'
import toast from 'react-hot-toast'

// 添加捐赠记录类型定义
interface DonationRecord {
  _id: string
  projectId: string
  donorName: string
  projectTitle: string
  amount: number
  type: string
  createdAt: string
}

interface DashboardStats {
  totalProjects: number
  totalUsers: number
  totalDonations: number
  totalAmount: number
  activeProjects: number
  completedProjects: number
  recentDonations: any[]
  monthlyStats: any[]
}

export default function Dashboard() {
  const [stats, setStats] = useState<DashboardStats>({
    totalProjects: 0,
    totalUsers: 0,
    totalDonations: 0,
    totalAmount: 0,
    activeProjects: 0,
    completedProjects: 0,
    recentDonations: [],
    monthlyStats: []
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string>('')
  const [debugInfo, setDebugInfo] = useState<any>({})

  // 从后端API获取仪表盘数据
  const fetchDashboardData = async () => {
    try {
      setLoading(true)
      setError('')
      console.log(' 从后端API获取仪表盘数据...')
      
      const response = await api.get('/admin/dashboard')
      console.log('仪表盘数据API响应:', response.data)
      
      if (response.data.isDemoData) {
        console.warn('⚠️  当前使用模拟数据:', response.data.message)
        return
      }
      
      // 直接使用后端返回的数据
      setStats({
        totalProjects: Number(response.data.totalProjects) || 0,
        activeProjects: Number(response.data.activeProjects) || 0,
        totalUsers: Number(response.data.totalUsers) || 0,
        totalDonations: Number(response.data.totalDonations) || 0,
        totalAmount: Number(response.data.totalAmount) || 0, // 确保是数字类型
        completedProjects: 0, // 后端暂未提供
        recentDonations: response.data.recentDonations || [],
        monthlyStats: []
      })
      
    } catch (error) {
      console.error('获取仪表盘数据失败:', error)
      setError('获取仪表盘数据失败: ' + (error as any)?.message || '未知错误')
      toast.error('获取仪表盘数据失败')
    } finally {
      setLoading(false)
    }
  }


  // 组件挂载时获取数据
  useEffect(() => {
    fetchDashboardData()
  }, [])

  if (loading) {
    return (
      <div className="space-y-8">
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <p className="text-sm text-blue-800">🔍 正在获取真实数据...</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="bg-white rounded-lg shadow-sm p-6 animate-pulse">
              <div className="flex items-center">
                <div className="p-2 bg-gray-200 rounded-lg w-10 h-10"></div>
                <div className="ml-4">
                  <div className="h-4 bg-gray-200 rounded w-20 mb-2"></div>
                  <div className="h-8 bg-gray-200 rounded w-12"></div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="space-y-8">
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <h3 className="text-lg font-medium text-red-800 mb-2">❌ 数据获取失败</h3>
          <p className="text-sm text-red-700">{error}</p>
          <button 
            onClick={fetchDashboardData}
            className="mt-3 px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700"
          >
            重试
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      {/* 统计卡片 */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-lg shadow-sm p-6">
          <div className="flex items-center">
            <div className="p-2 bg-blue-100 rounded-lg">
              <Eye className="h-6 w-6 text-blue-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">总项目数</p>
              <p className="text-2xl font-bold text-gray-900">{stats.totalProjects}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm p-6">
          <div className="flex items-center">
            <div className="p-2 bg-green-100 rounded-lg">
              <Users className="h-6 w-6 text-green-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">活跃项目</p>
              <p className="text-2xl font-bold text-gray-900">{stats.activeProjects}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm p-6">
          <div className="flex items-center">
            <div className="p-2 bg-purple-100 rounded-lg">
              <DollarSign className="h-6 w-6 text-purple-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">总捐赠金额</p>
              <p className="text-2xl font-bold text-gray-900">{stats.totalAmount || '0.0000'} KNS</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm p-6">
          <div className="flex items-center">
            <div className="p-2 bg-orange-100 rounded-lg">
              <TrendingUp className="h-6 w-6 text-orange-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">总捐赠次数</p>
              <p className="text-2xl font-bold text-gray-900">{stats.totalDonations}</p>
            </div>
          </div>
        </div>
      </div>

      {/* 最近捐赠 */}
      <div className="bg-white rounded-lg shadow-sm">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-medium text-gray-900">最近捐赠</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  捐赠者
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  项目
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  金额
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  时间
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {stats.recentDonations.length > 0 ? (
                stats.recentDonations.map((donation, index) => (
                  <tr key={donation._id || `donation_${index}`}>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {donation.donorName || donation.donor || 'Unknown'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {donation.projectTitle || donation.project || 'Unknown Project'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {donation.amount.toFixed(4)} KNS
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {new Date(donation.createdAt).toLocaleString('zh-CN', {
                        month: '2-digit',
                        day: '2-digit',
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit',
                        hour12: false
                      })}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={4} className="px-6 py-4 text-center text-sm text-gray-500">
                    暂无捐赠记录
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}


