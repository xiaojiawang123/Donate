'use client'

import { useState, useEffect } from 'react'
import { 
  BarChart3, 
  TrendingUp, 
  Users, 
  DollarSign, 
  Calendar, 
  PieChart, 
  Activity,
  Target,
  FileText,
  Loader2,
  RefreshCw
} from 'lucide-react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts'
import { api } from '@/lib/api'
import { useAuth } from '@/contexts/AuthContext'


interface AnalyticsData {
  lastUpdated: string
  users: {
    total: number
    admins: number
    regular: number
  }
  projects: {
    total: number
    active: number
    completed: number
    blacklisted: number
  }
  donations: {
    totalAmount: number
    totalCount: number
    averageAmount: number
  }
  amounts: {
    totalTargetAmount: number
    totalCurrentAmount: number
    averageTargetAmount: number
  }
  trends: {
    recentProjects: Array<{
      date: string
      count: number
    }>
  }
  categories: Array<{
    category: string
    count: number
    totalAmount: number
    percentage: number
  }>
  donationTrends: {
    daily: Array<{
      date: string
      amount: number
      count: number
    }>
    currentMonth: Array<{
      date: string
      amount: number
      count: number
    }>
    monthly: Array<{
      month: string
      amount: number
      count: number
    }>
  }
}

export default function AnalyticsPage() {
  useAuth() // 保持认证上下文活跃
  const [analyticsData, setAnalyticsData] = useState<AnalyticsData | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [currentTime, setCurrentTime] = useState(new Date())
  const [chartType, setChartType] = useState<'daily' | 'monthly' | 'total'>('daily')

  useEffect(() => {
    fetchAnalyticsData()
    
    // 设置自动刷新，每5分钟刷新一次数据
    const dataInterval = setInterval(() => {
      
      fetchAnalyticsData(true) // 传递true表示自动刷新
    }, 5 * 60 * 1000) // 5分钟

    // 设置实时时间更新，每秒更新一次
    const timeInterval = setInterval(() => {
      setCurrentTime(new Date())
    }, 1000) // 1秒

    // 清理定时器
    return () => {
      clearInterval(dataInterval)
      clearInterval(timeInterval)
    }
  }, [])

  const fetchAnalyticsData = async (isAutoRefresh = false) => {
    try {
      if (!isAutoRefresh) {
        setLoading(true)
      }
      
      // 从后端获取真实统计数据
      const analyticsResponse = await api.get('/analytics')
      const analyticsData = analyticsResponse.data

     

      setAnalyticsData(analyticsData)
    } catch (error) {
      console.error('获取分析数据失败:', error)
    } finally {
      if (!isAutoRefresh) {
        setLoading(false)
      }
    }
  }

  const handleRefresh = async () => {
    setRefreshing(true)
    await fetchAnalyticsData()
    setRefreshing(false)
  }

  const formatNumber = (num: number) => {
    // 精确到小数点后两位，不使用K/M简化格式
    return num.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })
  }

  // 获取当前图表的数据和配置
  const getCurrentChartData = () => {
    switch (chartType) {
      case 'daily':
        return {
          data: analyticsData?.donationTrends?.daily || [],
          title: '每日捐赠统计（最近7天）',
          icon: Calendar,
          iconColor: 'text-blue-600',
          emptyMessage: '暂无每日捐赠数据',
          xAxisKey: 'date',
          xAxisFormatter: (value: string) => {
            const date = new Date(value)
            return `${date.getMonth() + 1}/${date.getDate()}`
          },
          tooltipLabelFormatter: (value: string) => {
            const date = new Date(value)
            return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
          }
        }
      case 'monthly':
        return {
          data: analyticsData?.donationTrends?.currentMonth || [],
          title: '当月捐赠统计',
          icon: Activity,
          iconColor: 'text-green-600',
          emptyMessage: '暂无当月捐赠数据',
          xAxisKey: 'date',
          xAxisFormatter: (value: string) => {
            const date = new Date(value)
            return `${date.getDate()}日`
          },
          tooltipLabelFormatter: (value: string) => {
            const date = new Date(value)
            return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
          }
        }
      case 'total':
        // 显示所有月度数据（最近12个月）
        return {
          data: analyticsData?.donationTrends?.monthly || [],
          title: '总计捐赠统计（最近12个月）',
          icon: TrendingUp,
          iconColor: 'text-purple-600',
          emptyMessage: '暂无总计捐赠数据',
          xAxisKey: 'month',
          xAxisFormatter: (value: string) => {
            // 格式化为简短月份，例如 "2024-01" -> "1月"
            const parts = value.split('-')
            return `${parseInt(parts[1])}月`
          },
          tooltipLabelFormatter: (value: string) => value
        }
      default:
        return {
          data: [],
          title: '捐赠统计',
          icon: Calendar,
          iconColor: 'text-gray-600',
          emptyMessage: '暂无数据',
          xAxisKey: 'date',
          xAxisFormatter: (value: string) => value,
          tooltipLabelFormatter: (value: string) => value
        }
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 pt-20">
        <div className="text-center">
          <Loader2 className="h-12 w-12 animate-spin text-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">正在加载数据分析...</p>
        </div>
      </div>
    )
  }

  if (!analyticsData) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 pt-20">
        <div className="text-center">
          <BarChart3 className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-600">暂无分析数据</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 pt-20">
      <div className="container mx-auto px-4 py-8">
        {/* 页面标题和操作 */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 flex items-center">
              <BarChart3 className="h-8 w-8 text-blue-600 mr-3" />
              数据分析
            </h1>
            <p className="text-gray-600 mt-2">FundMe 平台数据统计与分析</p>
            <div className="flex items-center space-x-4 mt-2">
              {analyticsData?.lastUpdated && (
                <p className="text-sm text-gray-500">
                  最后更新: {analyticsData?.lastUpdated ? new Date(analyticsData.lastUpdated).toLocaleString() : '未知'}
                </p>
              )}
              <p className="text-sm text-blue-600">
                当前时间: {currentTime.toLocaleString()}
              </p>
              <p className="text-sm text-green-600">
                自动更新: 每5分钟
              </p>
            </div>
          </div>
          
          {/* 刷新按钮 */}
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
            刷新数据
          </button>
        </div>

        {/* 核心指标卡片 */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">总项目数</p>
                <p className="text-3xl font-bold text-blue-600">{analyticsData?.projects?.total || 0}</p>
                <p className="text-sm text-gray-500 mt-1">
                  活跃: {analyticsData?.projects?.active || 0} | 完成: {analyticsData?.projects?.completed || 0}
                </p>
              </div>
              <FileText className="h-12 w-12 text-blue-500" />
            </div>
          </div>

          <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">总捐赠金额</p>
                <p className="text-3xl font-bold text-green-600">{formatNumber(analyticsData?.donations?.totalAmount || 0)} KNS</p>
                <p className="text-sm text-gray-500 mt-1">
                  目标: {formatNumber(analyticsData?.amounts?.totalTargetAmount || 0)} KNS
                </p>
              </div>
              <DollarSign className="h-12 w-12 text-green-500" />
            </div>
          </div>

          <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">已完成项目</p>
                <p className="text-3xl font-bold text-purple-600">{analyticsData?.projects?.completed || 0}</p>
                <p className="text-sm text-gray-500 mt-1">
                  目标达成项目数量
                </p>
              </div>
              <Target className="h-12 w-12 text-purple-500" />
            </div>
          </div>

          <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">总用户数</p>
                <p className="text-3xl font-bold text-orange-600">{analyticsData?.users?.total || 0}</p>
                <p className="text-sm text-gray-500 mt-1">
                  管理员: {analyticsData?.users?.admins || 0} | 普通用户: {analyticsData?.users?.regular || 0}
                </p>
              </div>
              <Users className="h-12 w-12 text-orange-500" />
            </div>
          </div>
        </div>

        {/* 详细统计 */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          <div className="p-6 border-b border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900 flex items-center">
              <Calendar className="h-5 w-5 text-gray-600 mr-2" />
              详细统计
            </h3>
          </div>
          
          <div className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <div className="text-center p-4 bg-blue-50 rounded-lg">
                <div className="text-2xl font-bold text-blue-600">{analyticsData?.projects?.active || 0}</div>
                <div className="text-sm text-blue-700">活跃项目</div>
              </div>
              
              <div className="text-center p-4 bg-green-50 rounded-lg">
                <div className="text-2xl font-bold text-green-600">{analyticsData?.projects?.completed || 0}</div>
                <div className="text-sm text-green-700">已完成项目</div>
              </div>
              
              <div className="text-center p-4 bg-red-50 rounded-lg">
                <div className="text-2xl font-bold text-red-600">{analyticsData?.projects?.blacklisted || 0}</div>
                <div className="text-sm text-red-700">黑名单项目</div>
              </div>
              
              <div className="text-center p-4 bg-purple-50 rounded-lg">
                <div className="text-2xl font-bold text-purple-600">{formatNumber(analyticsData?.donations?.totalAmount || 0)}</div>
                <div className="text-sm text-purple-700">总捐赠金额 (KNS)</div>
              </div>
              
              <div className="text-center p-4 bg-orange-50 rounded-lg">
                <div className="text-2xl font-bold text-orange-600">{formatNumber(analyticsData?.amounts?.totalTargetAmount || 0)}</div>
                <div className="text-sm text-orange-700">总目标金额 (KNS)</div>
              </div>
              
              <div className="text-center p-4 bg-teal-50 rounded-lg">
                <div className="text-2xl font-bold text-teal-600">{analyticsData?.donations?.totalCount || 0}</div>
                <div className="text-sm text-teal-700">总捐赠次数</div>
              </div>
            </div>
          </div>
        </div>

        {/* 项目分类统计 */}
        <div className="mt-8 bg-white rounded-lg shadow-sm border border-gray-200">
          <div className="p-6 border-b border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900 flex items-center">
              <PieChart className="h-5 w-5 text-gray-600 mr-2" />
              项目分类统计
            </h3>
          </div>
          
          <div className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {analyticsData?.categories?.map((category, index) => (
                <div key={index} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <div className="w-4 h-4 rounded-full bg-gradient-to-r from-blue-500 to-purple-500"></div>
                    <span className="text-sm font-medium text-gray-900">{category.category}</span>
                  </div>
                  <div className="flex items-center space-x-4">
                    <span className="text-sm text-gray-600">{category.count} 个</span>
                    <div className="w-20 bg-gray-200 rounded-full h-2">
                      <div 
                        className="bg-gradient-to-r from-blue-500 to-purple-500 h-2 rounded-full"
                        style={{ width: `${category.percentage}%` }}
                      ></div>
                    </div>
                    <span className="text-xs text-gray-500 w-8">{category.percentage}%</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* 捐赠统计 */}
        <div className="mt-8 bg-white rounded-lg shadow-sm border border-gray-200">
          <div className="p-6 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold text-gray-900 flex items-center">
                  <TrendingUp className="h-5 w-5 text-gray-600 mr-2" />
                  捐赠统计
                </h3>
                <p className="text-sm text-gray-600 mt-1">捐赠金额和次数趋势分析</p>
              </div>
              
              {/* 切换按钮 */}
              <div className="flex space-x-2">
                <button
                  onClick={() => setChartType('daily')}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    chartType === 'daily'
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  近七天
                </button>
                <button
                  onClick={() => setChartType('monthly')}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    chartType === 'monthly'
                      ? 'bg-green-600 text-white'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  一个月
                </button>
                <button
                  onClick={() => setChartType('total')}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    chartType === 'total'
                      ? 'bg-purple-600 text-white'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  近一年
                </button>
              </div>
            </div>
          </div>
          
          <div className="p-6">
            {/* 动态图表 */}
            <div>
              {(() => {
                const chartConfig = getCurrentChartData()
                const IconComponent = chartConfig.icon
                
                return (
                  <>
                    <h4 className="text-md font-semibold text-gray-800 mb-4 flex items-center">
                      <IconComponent className={`h-4 w-4 ${chartConfig.iconColor} mr-2`} />
                      {chartConfig.title}
                    </h4>
                    <div className="h-80">
                      {!chartConfig.data || chartConfig.data.length === 0 ? (
                        <div className="flex items-center justify-center h-full text-gray-500">
                          <div className="text-center">
                            <IconComponent className="h-12 w-12 mx-auto mb-2 text-gray-400" />
                            <p>{chartConfig.emptyMessage}</p>
                          </div>
                        </div>
                      ) : (
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart data={chartConfig.data}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                            <XAxis 
                              dataKey={chartConfig.xAxisKey} 
                              stroke="#666"
                              fontSize={12}
                              tickFormatter={chartConfig.xAxisFormatter}
                            />
                            <YAxis 
                              stroke="#666"
                              fontSize={12}
                              tickFormatter={(value) => `${value.toFixed(0)}`}
                            />
                            <Tooltip
                              contentStyle={{
                                backgroundColor: '#fff',
                                border: '1px solid #e5e7eb',
                                borderRadius: '8px',
                                boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
                              }}
                              labelFormatter={chartConfig.tooltipLabelFormatter}
                              formatter={(value, name) => {
                                if (name === 'amount') {
                                  return [formatNumber(Number(value)) + ' KNS', '捐赠金额']
                                }
                                if (name === 'count') {
                                  return [value, '捐赠次数']
                                }
                                return [value, name]
                              }}
                            />
                            <Legend />
                            <Line 
                              type="monotone" 
                              dataKey="amount" 
                              stroke={chartType === 'daily' ? '#3b82f6' : chartType === 'monthly' ? '#10b981' : '#8b5cf6'} 
                              strokeWidth={3}
                              dot={{ fill: chartType === 'daily' ? '#3b82f6' : chartType === 'monthly' ? '#10b981' : '#8b5cf6', strokeWidth: 2, r: 4 }}
                              activeDot={{ r: 6, stroke: chartType === 'daily' ? '#3b82f6' : chartType === 'monthly' ? '#10b981' : '#8b5cf6', strokeWidth: 2 }}
                              name="捐赠金额"
                            />
                            <Line 
                              type="monotone" 
                              dataKey="count" 
                              stroke={chartType === 'daily' ? '#10b981' : chartType === 'monthly' ? '#f59e0b' : '#ec4899'} 
                              strokeWidth={3}
                              dot={{ fill: chartType === 'daily' ? '#10b981' : chartType === 'monthly' ? '#f59e0b' : '#ec4899', strokeWidth: 2, r: 4 }}
                              activeDot={{ r: 6, stroke: chartType === 'daily' ? '#10b981' : chartType === 'monthly' ? '#f59e0b' : '#ec4899', strokeWidth: 2 }}
                              name="捐赠次数"
                            />
                          </LineChart>
                        </ResponsiveContainer>
                      )}
                    </div>
                  </>
                )
              })()}
            </div>
            
            {/* 捐赠统计摘要 */}
            <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
              {(() => {
                const chartConfig = getCurrentChartData()
                const currentData = chartConfig.data
                const totalAmount = currentData.reduce((sum, item) => sum + item.amount, 0)
                const totalCount = currentData.reduce((sum, item) => sum + item.count, 0)
                const averageAmount = currentData.length > 0 ? totalAmount / currentData.length : 0
                
                return (
                  <>
                    <div className={`rounded-lg p-4 ${
                      chartType === 'daily' ? 'bg-blue-50' : 
                      chartType === 'monthly' ? 'bg-green-50' : 
                      'bg-purple-50'
                    }`}>
                      <div className={`text-sm font-medium ${
                        chartType === 'daily' ? 'text-blue-600' : 
                        chartType === 'monthly' ? 'text-green-600' : 
                        'text-purple-600'
                      }`}>
                        {chartType === 'daily' ? '最近7天总捐赠' : 
                         chartType === 'monthly' ? '当月总捐赠' : 
                         '总计捐赠金额'}
                      </div>
                      <div className={`text-2xl font-bold ${
                        chartType === 'daily' ? 'text-blue-800' : 
                        chartType === 'monthly' ? 'text-green-800' : 
                        'text-purple-800'
                      }`}>
                        {formatNumber(totalAmount)} KNS
                      </div>
                    </div>
                    
                    <div className={`rounded-lg p-4 ${
                      chartType === 'daily' ? 'bg-green-50' : 
                      chartType === 'monthly' ? 'bg-orange-50' : 
                      'bg-pink-50'
                    }`}>
                      <div className={`text-sm font-medium ${
                        chartType === 'daily' ? 'text-green-600' : 
                        chartType === 'monthly' ? 'text-orange-600' : 
                        'text-pink-600'
                      }`}>
                        {chartType === 'daily' ? '最近7天捐赠次数' : 
                         chartType === 'monthly' ? '当月捐赠次数' : 
                         '总计捐赠次数'}
                      </div>
                      <div className={`text-2xl font-bold ${
                        chartType === 'daily' ? 'text-green-800' : 
                        chartType === 'monthly' ? 'text-orange-800' : 
                        'text-pink-800'
                      }`}>
                        {totalCount} 次
                      </div>
                    </div>
                    
                    <div className={`rounded-lg p-4 ${
                      chartType === 'daily' ? 'bg-purple-50' : 
                      chartType === 'monthly' ? 'bg-teal-50' : 
                      'bg-indigo-50'
                    }`}>
                      <div className={`text-sm font-medium ${
                        chartType === 'daily' ? 'text-purple-600' : 
                        chartType === 'monthly' ? 'text-teal-600' : 
                        'text-indigo-600'
                      }`}>
                        {chartType === 'daily' ? '平均每日捐赠' : 
                         chartType === 'monthly' ? '平均每月捐赠' : 
                         '平均每次捐赠'}
                      </div>
                      <div className={`text-2xl font-bold ${
                        chartType === 'daily' ? 'text-purple-800' : 
                        chartType === 'monthly' ? 'text-teal-800' : 
                        'text-indigo-800'
                      }`}>
                        {formatNumber(averageAmount)} KNS
                      </div>
                    </div>
                  </>
                )
              })()}
            </div>
          </div>
        </div>

        {/* 数据说明 */}
        <div className="mt-8 bg-blue-50 border border-blue-200 rounded-lg p-6">
          <div className="flex items-start space-x-3">
            <BarChart3 className="h-6 w-6 text-blue-600 mt-1 flex-shrink-0" />
            <div>
              <h3 className="text-lg font-semibold text-blue-900 mb-2">
                数据说明
              </h3>
              <p className="text-blue-800 mb-3">
                以上数据基于数据库实时统计，反映平台运营状况。
                数据包括用户注册、项目创建、捐赠记录、审批状态等关键指标。
              </p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                  <span className="text-blue-700">实时数据更新</span>
                </div>
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                  <span className="text-blue-700">数据库统计</span>
                </div>
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 bg-purple-500 rounded-full"></div>
                  <span className="text-blue-700">自动计算</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
