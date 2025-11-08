'use client'

import { useState, useEffect } from 'react'
import { 
  Activity, 
  Wallet, 
  Heart, 
  DollarSign, 
  Calendar,
  ExternalLink,
  TrendingUp,
  Users
} from 'lucide-react'
import { api } from '@/lib/api'
import toast from 'react-hot-toast'

interface ActivityItem {
  id: string
  type: 'login' | 'wallet_connect' | 'create_campaign' | 'donate' | 'campaign_complete'
  title: string
  description: string
  amount?: string
  campaignId?: string
  campaignTitle?: string
  timestamp: string
  status?: 'pending' | 'completed' | 'failed' | 'cancelled'
}

interface Campaign {
  _id: string
  title: string
  targetAmount: number
  currentAmount: number
  status: 'active' | 'completed' | 'cancelled'
  createdAt: string
}

interface Donation {
  _id: string
  project: {
    _id: string
    title: string
  }
  amount: number
  createdAt: string
}

export default function ActivityHistory() {
  const [activities, setActivities] = useState<ActivityItem[]>([])
  const [campaigns, setCampaigns] = useState<Campaign[]>([])
  const [donations, setDonations] = useState<Donation[]>([])
  const [loading, setLoading] = useState(true)
  const [activeFilter, setActiveFilter] = useState<'all' | 'campaigns' | 'donations'>('all')

  useEffect(() => {
    fetchActivityData()
  }, [])

  const fetchActivityData = async () => {
    try {
      setLoading(true)
      
      // 获取用户创建的项目（募捐活动）
      const campaignsResponse = await api.get('/user/projects')
      const userCampaigns = campaignsResponse.data
      
      // 获取用户的捐赠记录
      const donationsResponse = await api.get('/user/donations')
      const userDonations = donationsResponse.data
      
      // 构建活动记录
      const activityItems: ActivityItem[] = []
      
      // 添加登录活动
      activityItems.push({
        id: 'login-1',
        type: 'login',
        title: '登录账户',
        description: '成功登录到FundMe平台',
        timestamp: new Date().toISOString(),
        status: 'completed'
      })
      
      // 添加钱包连接活动
      activityItems.push({
        id: 'wallet-1',
        type: 'wallet_connect',
        title: '连接钱包',
        description: '成功连接以太坊钱包',
        timestamp: new Date().toISOString(),
        status: 'completed'
      })
      
      // 添加创建的项目
      userCampaigns.forEach((campaign: Campaign) => {
        activityItems.push({
          id: `campaign-${campaign._id}`,
          type: 'create_campaign',
          title: '创建募捐活动',
          description: `创建了募捐活动"${campaign.title}"`,
          amount: campaign.targetAmount.toString(),
          campaignId: campaign._id,
          campaignTitle: campaign.title,
          timestamp: campaign.createdAt,
          status: campaign.status === 'active' ? 'completed' : campaign.status
        })
      })
      
      // 添加捐赠记录
      userDonations.forEach((donation: Donation) => {
        activityItems.push({
          id: `donation-${donation._id}`,
          type: 'donate',
          title: '捐赠资金',
          description: `向"${donation.project.title}"捐赠了 ${donation.amount} ETH`,
          amount: donation.amount.toString(),
          campaignId: donation.project._id,
          campaignTitle: donation.project.title,
          timestamp: donation.createdAt,
          status: 'completed'
        })
      })
      
      // 按时间排序
      activityItems.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      
      setCampaigns(userCampaigns)
      setDonations(userDonations)
      setActivities(activityItems)
      
    } catch (error) {
      console.error('获取活动数据失败:', error)
      toast.error('获取活动数据失败')
      
      // 添加默认活动记录
      setActivities([
        {
          id: 'login-1',
          type: 'login',
          title: '登录账户',
          description: '成功登录到FundMe平台',
          timestamp: new Date().toISOString(),
          status: 'completed'
        },
        {
          id: 'wallet-1',
          type: 'wallet_connect',
          title: '连接钱包',
          description: '成功连接以太坊钱包',
          timestamp: new Date().toISOString(),
          status: 'completed'
        }
      ])
    } finally {
      setLoading(false)
    }
  }

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'login':
        return <Activity className="h-4 w-4" />
      case 'wallet_connect':
        return <Wallet className="h-4 w-4" />
      case 'create_campaign':
        return <Heart className="h-4 w-4" />
      case 'donate':
        return <DollarSign className="h-4 w-4" />
      case 'campaign_complete':
        return <TrendingUp className="h-4 w-4" />
      default:
        return <Activity className="h-4 w-4" />
    }
  }

  const getActivityColor = (type: string) => {
    switch (type) {
      case 'login':
        return 'text-blue-500'
      case 'wallet_connect':
        return 'text-green-500'
      case 'create_campaign':
        return 'text-purple-500'
      case 'donate':
        return 'text-orange-500'
      case 'campaign_complete':
        return 'text-green-600'
      default:
        return 'text-gray-500'
    }
  }

  const getStatusColor = (status?: string) => {
    switch (status) {
      case 'completed':
        return 'text-green-600'
      case 'pending':
        return 'text-yellow-600'
      case 'failed':
        return 'text-red-600'
      case 'cancelled':
        return 'text-gray-600'
      default:
        return 'text-gray-500'
    }
  }

  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp)
    const now = new Date()
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60))
    
    if (diffInMinutes < 1) return '刚刚'
    if (diffInMinutes < 60) return `${diffInMinutes}分钟前`
    if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)}小时前`
    return date.toLocaleDateString('zh-CN')
  }

  const filteredActivities = activities.filter(activity => {
    if (activeFilter === 'all') return true
    if (activeFilter === 'campaigns') return activity.type === 'create_campaign'
    if (activeFilter === 'donations') return activity.type === 'donate'
    return true
  })

  const openCampaign = (campaignId?: string) => {
    if (campaignId) {
      window.open(`/campaigns/${campaignId}`, '_blank')
    }
  }

  if (loading) {
    return (
      <div className="profile-activity-card">
        <h3>最近活动</h3>
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>正在加载活动记录...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="profile-activity-card">
      <div className="activity-header">
        <h3>活动记录</h3>
        <div className="activity-filters">
          <button
            onClick={() => setActiveFilter('all')}
            className={`filter-btn ${activeFilter === 'all' ? 'active' : ''}`}
          >
            全部
          </button>
          <button
            onClick={() => setActiveFilter('campaigns')}
            className={`filter-btn ${activeFilter === 'campaigns' ? 'active' : ''}`}
          >
            我的募捐 ({campaigns.length})
          </button>
          <button
            onClick={() => setActiveFilter('donations')}
            className={`filter-btn ${activeFilter === 'donations' ? 'active' : ''}`}
          >
            我的捐赠 ({donations.length})
          </button>
        </div>
      </div>

      <div className="activity-stats">
        <div className="stat-item">
          <div className="stat-icon">
            <Heart className="h-5 w-5" />
          </div>
          <div className="stat-content">
            <span className="stat-number">{campaigns.length}</span>
            <span className="stat-label">创建募捐</span>
          </div>
        </div>
        <div className="stat-item">
          <div className="stat-icon">
            <DollarSign className="h-5 w-5" />
          </div>
          <div className="stat-content">
            <span className="stat-number">{donations.length}</span>
            <span className="stat-label">捐赠次数</span>
          </div>
        </div>
        <div className="stat-item">
          <div className="stat-icon">
            <Users className="h-5 w-5" />
          </div>
          <div className="stat-content">
            <span className="stat-number">
              {donations.reduce((total, donation) => total + donation.amount, 0).toFixed(2)}
            </span>
            <span className="stat-label">总捐赠(ETH)</span>
          </div>
        </div>
      </div>

      <div className="profile-activity-list">
        {filteredActivities.length === 0 ? (
          <div className="empty-activity">
            <Activity className="h-8 w-8 text-gray-400" />
            <p>暂无活动记录</p>
          </div>
        ) : (
          filteredActivities.map((activity) => (
            <div key={activity.id} className="profile-activity-item">
              <div className={`activity-icon ${getActivityColor(activity.type)}`}>
                {getActivityIcon(activity.type)}
              </div>
              <div className="activity-content">
                <div className="activity-header-row">
                  <p className="activity-title">{activity.title}</p>
                  <span className={`activity-status ${getStatusColor(activity.status)}`}>
                    {activity.status === 'completed' ? '已完成' : 
                     activity.status === 'pending' ? '处理中' : 
                     activity.status === 'failed' ? '失败' : 
                     activity.status === 'cancelled' ? '已取消' : ''}
                  </span>
                </div>
                <p className="activity-description">{activity.description}</p>
                {activity.amount && (
                  <span className="activity-amount">
                    金额: {activity.amount} ETH
                  </span>
                )}
                <div className="activity-footer">
                  <span className="activity-time">
                    <Calendar className="h-3 w-3" />
                    {formatTime(activity.timestamp)}
                  </span>
                  {activity.campaignId && (
                    <button
                      onClick={() => openCampaign(activity.campaignId)}
                      className="activity-link-btn"
                    >
                      <ExternalLink className="h-3 w-3" />
                      查看详情
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
