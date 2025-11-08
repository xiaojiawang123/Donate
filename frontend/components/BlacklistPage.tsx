'use client'

import { useState, useEffect } from 'react'
import { AlertTriangle, User, Calendar, FileText, Loader2, Users, MapPin, DollarSign } from 'lucide-react'
import { 
  getAllBlacklistedUsers,
  getBlacklistedCampaigns,
  getAllCampaigns
} from '@/lib/contract'
import { useAuth } from '@/contexts/AuthContext'
import './admin/admincss/blacklist-management.css'

interface BlacklistedCampaign {
  id: number
  description: string
  creator: string
  targetAmount: number
  totalDonated: number
  createdAt: number
  endDate: string | null
  status: number
  imageUrl: string | null
}

export default function BlacklistPage() {
  const { user } = useAuth()
  const [blacklistedUsers, setBlacklistedUsers] = useState<string[]>([])
  const [blacklistedCampaigns, setBlacklistedCampaigns] = useState<BlacklistedCampaign[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'campaigns' | 'users'>('campaigns')

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      setLoading(true)
      
      const [blacklistData, blacklistedCampaignsData] = await Promise.all([
        getAllBlacklistedUsers(),
        getBlacklistedCampaigns()
      ])

    
      
    

      // 处理黑名单用户数据
      let processedBlacklistedUsers: string[] = []
      if (Array.isArray(blacklistData)) {
        processedBlacklistedUsers = blacklistData.map(addr => String(addr))
      } else if (blacklistData && typeof blacklistData === 'object') {
        processedBlacklistedUsers = Object.values(blacklistData).map(addr => String(addr))
      }
      setBlacklistedUsers(processedBlacklistedUsers)
      
      
      // 处理黑名单项目数据
      let processedBlacklistedCampaigns: number[] = []
      if (Array.isArray(blacklistedCampaignsData)) {
        processedBlacklistedCampaigns = blacklistedCampaignsData.map(id => toNumber(id))
      } else if (blacklistedCampaignsData && typeof blacklistedCampaignsData === 'object') {
        processedBlacklistedCampaigns = Object.values(blacklistedCampaignsData).map(id => toNumber(id))
      }
      
   
      // 获取黑名单项目的详细信息
      const blacklistedCampaignsWithDetails = await Promise.all(
        processedBlacklistedCampaigns.map(async (campaignId) => {
          try {
            const campaigns = await getAllCampaigns()
            let campaign = campaigns.find((c: any) => {
              return c.id === campaignId || Number(c.id) === Number(campaignId) || String(c.id) === String(campaignId)
            })
            
            if (campaign) {
              console.log(`📊 项目 ${campaignId} 的原始数据:`, {
                id: campaign.id,
                createdAt: campaign.createdAt,
                endDate: campaign.endDate,
                createdAtType: typeof campaign.createdAt
              })
              
              const finalImageUrl = campaign.image || campaign.imageUrl || campaign.nftFrameworkCID || null
              
              // 正确处理创建时间：如果createdAt是字符串，转换为时间戳
              let finalCreatedAt = 0
              if (campaign.createdAt) {
                if (typeof campaign.createdAt === 'string') {
                  finalCreatedAt = new Date(campaign.createdAt).getTime() / 1000
                } else {
                  finalCreatedAt = Number(campaign.createdAt)
                }
              }
              
             
              
              return {
                id: campaignId,
                description: campaign.description || '项目描述不可用',
                creator: campaign.creator || '创建者信息不可用',
                targetAmount: campaign.targetAmount || campaign.currentAmount || 0,
                totalDonated: campaign.totalDonated || campaign.currentAmount || 0,
                createdAt: finalCreatedAt,
                endDate: campaign.endDate, // 添加截止时间
                status: campaign.status || 0,
                imageUrl: finalImageUrl
              }
            } else {
              return {
                id: campaignId,
                description: '项目描述不可用',
                creator: '创建者信息不可用',
                targetAmount: 0,
                totalDonated: 0,
                createdAt: 0,
                endDate: null,
                status: 0,
                imageUrl: null
              }
            }
          } catch (error) {
            console.error('获取项目详情失败:', campaignId, error)
            return {
              id: campaignId,
              description: '项目描述不可用',
              creator: '创建者信息不可用',
              targetAmount: 0,
              totalDonated: 0,
              createdAt: 0,
              endDate: null,
              status: 0,
              imageUrl: null
            }
          }
        })
      )
      
      setBlacklistedCampaigns(blacklistedCampaignsWithDetails)
    } catch (error) {
      console.error('获取黑名单数据失败:', error)
    } finally {
      setLoading(false)
    }
  }

  const toNumber = (value: any): number => {
    if (typeof value === 'bigint') {
      return Number(value)
    }
    return Number(value || 0)
  }

  const formatDate = (timestamp: number | bigint) => {
    try {
      const timestampNumber = toNumber(timestamp)
      
      if (!timestampNumber || timestampNumber === 0) {
        return '时间不可用'
      }
      
      const finalTimestamp = timestampNumber < 10000000000 ? timestampNumber * 1000 : timestampNumber
      const date = new Date(finalTimestamp)
      
      if (isNaN(date.getTime())) {
        return '时间格式无效'
      }
      
      const year = date.getFullYear()
      const month = String(date.getMonth() + 1).padStart(2, '0')
      const day = String(date.getDate()).padStart(2, '0')
      const hours = String(date.getHours()).padStart(2, '0')
      const minutes = String(date.getMinutes()).padStart(2, '0')
      
      return `${year}/${month}/${day} ${hours}:${minutes}`
    } catch (error) {
      console.error('时间格式化错误:', error, '时间戳:', timestamp)
      return '时间格式化失败'
    }
  }

  const formatAddress = (address: string) => {
    return `${address.slice(0, 6)}...${address.slice(-4)}`
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-blue-600" />
          <p className="text-gray-600">加载黑名单数据中...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        {/* 页面标题 */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            <AlertTriangle className="inline-block h-10 w-10 text-red-500 mr-3" />
            黑名单管理
          </h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            查看被举报并确认违规的用户和项目列表
          </p>
        </div>

        {/* 标签页导航 */}
        <div className="w-full max-w-4xl mx-auto mb-8">
          <div className="flex bg-white rounded-lg p-1 shadow-sm border border-gray-200">
            <button
              className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-md font-medium transition-all duration-200 ${
                activeTab === 'campaigns' 
                  ? 'bg-blue-600 text-white shadow-sm' 
                  : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
              }`}
              onClick={() => setActiveTab('campaigns')}
            >
              <FileText className="h-4 w-4" />
              黑名单项目 ({blacklistedCampaigns.length})
            </button>
            <button
              className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-md font-medium transition-all duration-200 ${
                activeTab === 'users' 
                  ? 'bg-blue-600 text-white shadow-sm' 
                  : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
              }`}
              onClick={() => setActiveTab('users')}
            >
              <User className="h-4 w-4" />
              黑名单用户 ({blacklistedUsers.length})
            </button>
          </div>
        </div>

        {/* 内容区域 */}
        {activeTab === 'campaigns' && (
          <div>
            {/* 页面说明 */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 mb-8">
              <div className="flex items-start space-x-3">
                <AlertTriangle className="h-6 w-6 text-blue-600 mt-1 flex-shrink-0" />
                <div>
                  <h3 className="text-lg font-semibold text-blue-900 mb-2">
                    黑名单项目说明
                  </h3>
                  <p className="text-blue-800 mb-3">
                    以下项目因违反平台规则或收到用户举报，经管理员审核确认后已被列入黑名单。
                    这些项目将不再在公开项目列表中显示，用户无法对其进行捐赠。
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                    <div className="flex items-center space-x-2">
                      <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                      <span className="text-blue-700">已确认违规</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
                      <span className="text-blue-700">停止募集</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <div className="w-3 h-3 bg-gray-500 rounded-full"></div>
                      <span className="text-blue-700">不可访问</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* 统计信息 */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
              <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-200">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">黑名单项目</p>
                    <p className="text-2xl font-bold text-red-600">{blacklistedCampaigns.length}</p>
                  </div>
                  <FileText className="h-8 w-8 text-red-500" />
                </div>
              </div>
              <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-200">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">涉及金额</p>
                    <p className="text-2xl font-bold text-gray-900">
                      {blacklistedCampaigns.reduce((sum, campaign) => sum + (campaign.targetAmount || 0), 0).toLocaleString()} KNS
                    </p>
                  </div>
                  <DollarSign className="h-8 w-8 text-gray-500" />
                </div>
              </div>
              <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-200">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">涉及用户</p>
                    <p className="text-2xl font-bold text-gray-900">
                      {new Set(blacklistedCampaigns.map(campaign => campaign.creator)).size}
                    </p>
                  </div>
                  <Users className="h-8 w-8 text-gray-500" />
                </div>
              </div>
              <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-200">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">平均金额</p>
                    <p className="text-2xl font-bold text-gray-900">
                      {blacklistedCampaigns.length > 0 
                        ? Math.round(blacklistedCampaigns.reduce((sum, campaign) => sum + (campaign.targetAmount || 0), 0) / blacklistedCampaigns.length).toLocaleString()
                        : 0} KNS
                    </p>
                  </div>
                  <Calendar className="h-8 w-8 text-gray-500" />
                </div>
              </div>
            </div>

            {blacklistedCampaigns.length > 0 ? (
              <div>
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-semibold text-gray-900">
                    违规项目详情
                  </h2>
                  <div className="text-sm text-gray-500">
                    共 {blacklistedCampaigns.length} 个项目
                  </div>
                </div>
                <div className="blacklist-grid">
                {blacklistedCampaigns.map((campaign) => {
                  const targetAmount = campaign.targetAmount || 0
                  const totalDonated = campaign.totalDonated || 0
                  const createdAt = campaign.createdAt || 0
                  
                  const progress = targetAmount > 0 ? (totalDonated / targetAmount) * 100 : 0
                  
                  // 计算剩余天数：使用截止时间减去当前时间
                  let remainingDays = 0
                  if (campaign.endDate) {
                    const endTime = new Date(campaign.endDate).getTime()
                    const now = new Date().getTime()
                    remainingDays = Math.ceil((endTime - now) / (1000 * 60 * 60 * 24))
                    remainingDays = Math.max(0, remainingDays) // 确保不为负数
                  }
                  
                  return (
                    <div key={campaign.id} className="blacklist-item">
                      {/* 图片区域 */}
                      <div className="blacklist-item-image">
                        {campaign.imageUrl && campaign.imageUrl !== '/default-project-image.jpg' && campaign.imageUrl.startsWith('http') ? (
                          <img 
                            src={campaign.imageUrl} 
                            alt={`项目 ${campaign.id}`}
                            className="campaign-image"
                            onError={(e) => {
                              e.currentTarget.style.display = 'none'
                              const placeholder = e.currentTarget.nextElementSibling as HTMLElement
                              if (placeholder) placeholder.style.display = 'flex'
                            }}
                          />
                        ) : null}
                        {/* 图片占位符 */}
                        <div className="image-placeholder" style={{ display: campaign.imageUrl && campaign.imageUrl !== '/default-project-image.jpg' && campaign.imageUrl.startsWith('http') ? 'none' : 'flex' }}>
                          <div className="flex flex-col items-center justify-center h-full">
                            <div className="w-16 h-16 bg-gray-200 rounded-full flex items-center justify-center mb-2">
                              <FileText className="h-8 w-8 text-gray-400" />
                            </div>
                            <span className="text-sm text-gray-500">项目图片</span>
                          </div>
                        </div>
                        
                        {/* 分类标签 */}
                        <div className="blacklist-item-badge">
                          <span className="category-tag">违规项目</span>
                        </div>
                        
                        {/* 状态标签 */}
                        <div className="blacklist-item-badge">
                          <span className="status-tag">已拉黑</span>
                        </div>
                      </div>

                      {/* 内容区域 */}
                      <div className="blacklist-item-content">
                        <div>
                          <h3 className="blacklist-item-title">项目 #{campaign.id}</h3>
                          <p className="blacklist-item-subtitle">{campaign.description}</p>

                          {/* 进度条 */}
                          <div className="blacklist-item-progress">
                            <div className="progress-info">
                              <span>已筹集 {campaign.totalDonated || 0} KNS</span>
                              <span>目标 {campaign.targetAmount || 0} KNS</span>
                            </div>
                            <div className="progress-bar">
                              <div 
                                className="progress-fill"
                                style={{ width: `${Math.min(isNaN(progress) ? 0 : progress, 100)}%` }}
                              />
                            </div>
                            <div className="progress-text">
                              {isNaN(progress) ? '0.0' : progress.toFixed(1)}% 完成
                            </div>
                          </div>

                          {/* 统计信息 */}
                          <div className="blacklist-item-stats">
                            <div className="stat-item">
                              <div className="flex items-center justify-center w-8 h-8 bg-blue-100 rounded-full mb-1">
                                <Users className="h-4 w-4 text-blue-600" />
                              </div>
                              <div className="stat-label">捐赠者</div>
                              <div className="stat-value">0</div>
                            </div>
                            <div className="stat-item">
                              <div className="flex items-center justify-center w-8 h-8 bg-orange-100 rounded-full mb-1">
                                <Calendar className="h-4 w-4 text-orange-600" />
                              </div>
                              <div className="stat-label">剩余天数</div>
                              <div className="stat-value">{remainingDays}</div>
                            </div>
                            <div className="stat-item">
                              <div className="flex items-center justify-center w-8 h-8 bg-green-100 rounded-full mb-1">
                                <MapPin className="h-4 w-4 text-green-600" />
                              </div>
                              <div className="stat-label">组织者</div>
                              <div className="stat-value">{formatAddress(campaign.creator)}</div>
                            </div>
                          </div>
                        </div>

                        {/* 底部操作区域 */}
                        <div className="blacklist-item-actions">
                          <div className="blacklist-item-date">
                            创建于 {formatDate(campaign.createdAt)}
                          </div>
                        </div>
                      </div>
                    </div>
                  )
                })}
                </div>
              </div>
            ) : (
              <div className="empty-state">
                <FileText className="h-12 w-12 text-gray-400" />
                <p>暂无黑名单项目</p>
                <p className="text-sm text-gray-500 mt-2">
                  当项目被举报并确认违规后，会显示在此列表中
                </p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'users' && (
          <div>
            {/* 用户黑名单说明 */}
            <div className="bg-red-50 border border-red-200 rounded-lg p-6 mb-8">
              <div className="flex items-start space-x-3">
                <User className="h-6 w-6 text-red-600 mt-1 flex-shrink-0" />
                <div>
                  <h3 className="text-lg font-semibold text-red-900 mb-2">
                    黑名单用户说明
                  </h3>
                  <p className="text-red-800 mb-3">
                    以下用户因违反平台规则或收到其他用户举报，经管理员审核确认后已被列入黑名单。
                    这些用户将无法创建新项目，其所有现有项目也会被自动拉黑。
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                    <div className="flex items-center space-x-2">
                      <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                      <span className="text-red-700">账户受限</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <div className="w-3 h-3 bg-orange-500 rounded-full"></div>
                      <span className="text-red-700">项目拉黑</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <div className="w-3 h-3 bg-gray-500 rounded-full"></div>
                      <span className="text-red-700">无法操作</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* 用户统计信息 */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
              <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-200">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">黑名单用户</p>
                    <p className="text-2xl font-bold text-red-600">{blacklistedUsers.length}</p>
                  </div>
                  <User className="h-8 w-8 text-red-500" />
                </div>
              </div>
              <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-200">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">受影响项目</p>
                    <p className="text-2xl font-bold text-gray-900">
                      {blacklistedCampaigns.filter(campaign => 
                        blacklistedUsers.includes(campaign.creator)
                      ).length}
                    </p>
                  </div>
                  <FileText className="h-8 w-8 text-gray-500" />
                </div>
              </div>
              <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-200">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">状态</p>
                    <p className="text-lg font-bold text-red-600">全部受限</p>
                  </div>
                  <AlertTriangle className="h-8 w-8 text-red-500" />
                </div>
              </div>
            </div>

            {blacklistedUsers.length > 0 ? (
              <div>
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-semibold text-gray-900">
                    违规用户详情
                  </h2>
                  <div className="text-sm text-gray-500">
                    共 {blacklistedUsers.length} 个用户
                  </div>
                </div>
                <div className="blacklist-grid">
                  {blacklistedUsers.map((userAddress, index) => (
                    <div key={index} className="blacklist-user-card">
                      <User className="h-5 w-5 text-red-500" />
                      <span className="user-address">{formatAddress(userAddress)}</span>
                      <span className="blacklist-badge">已拉黑</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="empty-state">
                <User className="h-12 w-12 text-gray-400" />
                <p>暂无黑名单用户</p>
                <p className="text-sm text-gray-500 mt-2">
                  当用户被举报并确认违规后，会显示在此列表中
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
