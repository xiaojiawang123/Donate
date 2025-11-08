'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import { ArrowLeft, Heart, Users, DollarSign, Calendar, Trash2, Image as ImageIcon, AlertTriangle, XCircle } from 'lucide-react'
import DonationModal from '@/components/DonationModal'
import DonorList from '@/components/DonorList'
import ReportModal from '@/components/ReportModal'
import { api } from '@/lib/api'
import toast from 'react-hot-toast'
import './page.css'

// 脱敏处理函数
const maskEmail = (email: string) => {
  if (!email || !email.includes('@')) return email
  const [username, domain] = email.split('@')
  if (username.length <= 2) return email
  const maskedUsername = `${username.slice(0, 2)}***${username.slice(-1)}`
  return `${maskedUsername}@${domain}`
}

interface Project {
  _id: string
  id: string  // 添加id字段以兼容DonationModal
  title: string
  description: string
  imageUrl: string
  targetAmount: number
  currentAmount: number
  donors?: number
  deadline: string
  category: string
  creator: {
    _id: string
    name: string
    email: string
  }
  donations?: any[]
  blockchainData?: {
    campaignId: number
    nftFrameworkCID: string
    durationInDays: number
    creatorWalletAddress?: string
  }
  withdrawn?: boolean // 新增字段
}

export default function ProjectDetail() {
  const [project, setProject] = useState<Project | null>(null)
  const [loading, setLoading] = useState(true)
  const [imageLoading, setImageLoading] = useState(true)
  const [imageError, setImageError] = useState(false)
  const [showDonationModal, setShowDonationModal] = useState(false)
  const [showReportModal, setShowReportModal] = useState(false) // 新增举报模态框状态
  const { user } = useAuth()
  const params = useParams()
  const router = useRouter()


  useEffect(() => {
    // 页面进入时自动刷新数据
    const fetchProject = async () => {
      try {
        const response = await api.get(`/projects/${params.id}`)
        const projectData = response.data
        
        
        const donorsCount = projectData.donations?.length || 0
        
        setProject({
          ...projectData,
          id: projectData._id, 
          donors: donorsCount
        })
      } catch (error: any) {
        console.error('❌ 获取项目信息失败:', error)
        console.error('错误详情:', {
          message: error.message,
          status: error.response?.status,
          data: error.response?.data
        })
        toast.error('获取项目信息失败')
        router.push('/')
      } finally {
        setLoading(false)
      }
    }

    console.log('🔍 检查 params.id:', params.id, '类型:', typeof params.id)
    if (params.id) {
      console.log('✅ params.id 存在，开始获取项目数据')
      fetchProject()
    } else {
      console.log('❌ params.id 不存在，无法获取项目数据')
    }
    
    // 页面获得焦点时也刷新数据
    const handleFocus = () => {
      if (params.id) {
        console.log('🔄 页面获得焦点，刷新项目数据...')
        fetchProject()
      }
    }
    
    window.addEventListener('focus', handleFocus)
    
    // 清理函数
    return () => {
      window.removeEventListener('focus', handleFocus)
    }
  }, [params.id, router])

  const handleDeleteProject = async () => {
    if (!confirm('确定要删除这个项目吗？此操作不可撤销。')) {
      return
    }

    try {
      await api.delete(`/projects/${params.id}`)
      toast.success('项目删除成功')
      router.push('/')
    } catch (error) {
      console.error('删除项目失败:', error)
      toast.error('删除项目失败')
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center project-detail-page">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  if (!project) {
    return (
      <div className="min-h-screen flex items-center justify-center project-detail-page">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">项目未找到</h2>
          <button
            onClick={() => router.push('/')}
            className="btn-primary"
          >
            返回首页
          </button>
        </div>
      </div>
    )
  }

  const progress = (project.currentAmount / project.targetAmount) * 100
  const daysLeft = Math.ceil((new Date(project.deadline).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24))
  const isExpired = daysLeft <= 0

  return (
    <div className="project-detail-page">
      <div className="project-detail-container">
        <div className="container mx-auto px-4 py-8">
          <div className="flex items-center justify-between mb-8">
            <button
              onClick={() => router.back()}
              className="flex items-center px-4 py-2 bg-white hover:bg-gray-50 text-gray-700 hover:text-gray-900 rounded-lg border border-gray-200 hover:border-gray-300 transition-all duration-200 shadow-sm hover:shadow-md"
            >
              <ArrowLeft className="h-5 w-5 mr-2" />
              返回上一页
            </button>

            {isExpired && (
              <button
                onClick={handleDeleteProject}
                className="flex items-center text-red-600 hover:text-red-700 hover:bg-red-50 px-3 py-2 rounded-lg transition-colors"
              >
                <Trash2 className="h-4 w-4 mr-2" />
                删除项目
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* 项目图片 */}
            <div className="project-image-wrapper">
              <div className="project-image-container group">
                {/* 加载状态 */}
                {imageLoading && (
                  <div className="image-loading">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
                  </div>
                )}
                
                {/* 错误状态 */}
                {imageError && (
                  <div className="image-loading">
                    <ImageIcon className="h-16 w-16 text-gray-400 mb-4" />
                    <p className="text-gray-500 text-sm">图片加载失败</p>
                  </div>
                )}

                {/* 项目图片 */}
                {project.imageUrl && (
                  <img
                    src={project.imageUrl}
                    alt={project.title}
                    className={`project-image ${imageLoading ? 'opacity-0' : 'opacity-100'}`}
                    onLoad={() => {
                      setImageLoading(false)
                      setImageError(false)
                    }}
                    onError={(e) => {
                      setImageLoading(false)
                      setImageError(true)
                      e.currentTarget.style.display = 'none'
                    }}
                  />
                )}
                

                {/* 项目状态标签 */}
                {isExpired && (
                  <div className={`status-badge expired`}>
                    项目已结束
                  </div>
                )}

                {/* 项目类别标签 */}
                <div className="category-badge">
                  {project.category}
                </div>

                {/* 图片信息悬浮层 */}
                <div className="image-overlay">
                  <h3>{project.title}</h3>
                  <p>{project.description}</p>
                </div>

                {/* 装饰性元素 */}
                <div className="decoration-dot top-left"></div>
                <div className="decoration-dot bottom-right"></div>
              </div>

              {/* 图片缩略图导航 */}
              {project.imageUrl && (
                <div className="thumbnail-container">
                  <div className="thumbnail active">
                    <img
                      src={project.imageUrl}
                      alt="缩略图"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* 项目信息面板 */}
            <div className="space-y-6">
              <div className={`info-panel ${isExpired ? 'expired' : ''}`}>
                <h1 className="text-2xl font-bold text-gray-900 mb-6">{project.title}</h1>
                
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600">目标金额</span>
                    <span className="font-semibold text-lg">{project.targetAmount.toLocaleString()} KNS</span>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600">已筹集</span>
                    <span className="font-semibold text-primary-600 text-lg">
                      {project.currentAmount.toLocaleString()} KNS
                    </span>
                  </div>

                  {/* 进度条 */}
                  <div className="progress-container">
                    <div className="progress-bar">
                      <div
                        className={`progress-fill ${isExpired ? 'expired' : 'active'}`}
                        style={{ width: `${Math.min(progress, 100)}%` }}
                      ></div>
                    </div>
                    <div className="text-sm text-gray-500 text-center font-medium mt-2">
                      {progress.toFixed(1)}% 完成
                    </div>
                  </div>
                </div>

                {/* 统计信息 */}
                <div className="stats-grid">
                  <div className="stat-card">
                    <Users className="stat-icon" />
                    <div className="stat-label">捐赠者</div>
                    <div className="stat-value">{project.donors || 0}</div>
                  </div>
                  <div className="stat-card">
                    <Calendar className="stat-icon" />
                    <div className="stat-label">结束日期</div>
                    <div className={`stat-value ${isExpired ? 'text-red-600' : ''}`}>
                      {isExpired ? '已结束' : new Date(project.deadline).toLocaleDateString()}
                    </div>
                  </div>
                </div>

                {/* 捐赠按钮 */}
                {!isExpired ? (
                  <button
                    onClick={() => setShowDonationModal(true)}
                    className="donate-button"
                  >
                    <Heart className="h-5 w-5 mr-2 inline" />
                    立即捐赠
                  </button>
                ) : (
                  <div className="donate-button expired">
                    项目已结束，无法捐赠
                  </div>
                )}
              </div>

              {/* 项目组织者信息 */}
              <div className="organizer-card">
                <h3 className="font-semibold text-gray-900 mb-4 flex items-center">
                  <Users className="h-5 w-5 mr-2 text-primary-500" />
                  项目组织者
                </h3>
                
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="organizer-avatar">
                      {project.creator?.name?.charAt(0) || 'U'}
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{project.creator?.name || '未知'}</p>
                      <p className="text-sm text-gray-500">{project.creator?.email ? maskEmail(project.creator.email) : ''}</p>
                    </div>
                  </div>
                  
                  {/* 举报按钮 - 只有非项目创建者才能看到 */}
                  {user && user.email !== project.creator?.email && (
                    <button
                      onClick={() => setShowReportModal(true)}
                      className="report-button"
                      title="举报此用户"
                    >
                      <AlertTriangle className="h-4 w-4" />
                      举报
                    </button>
                  )}
                  
                  {/* 如果用户未登录，显示登录提示 */}
                  {!user && (
                    <button
                      onClick={() => {
                        toast.error('请先登录后再进行举报')
                      }}
                      className="report-button opacity-50"
                      title="请先登录"
                    >
                      <AlertTriangle className="h-4 w-4" />
                      举报
                    </button>
                  )}
                  
                  {/* 如果用户是项目创建者，显示提示 */}
                  {user && user.email === project.creator?.email && (
                    <span className="text-sm text-gray-500">
                      项目创建者
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* 项目描述 */}
          <div className="mt-12">
            <div className="description-section">
              <h2 className="description-title text-2xl font-bold text-gray-900">
                项目详情
              </h2>
              <div className="description-content">
                {project.description}
              </div>
            </div>
          </div>

          {/* 捐赠者列表 */}
          <div className="mt-8">
            <DonorList 
              donations={project.donations || []} 
              totalDonors={project.donors || 0} 
            />
          </div>
        </div>
      </div>

      {showDonationModal && !isExpired && (
        <DonationModal
          project={project} // 直接传递 project 对象，不需要额外添加 campaignId
          onClose={() => setShowDonationModal(false)}
          onSuccess={() => {
            setShowDonationModal(false)
            window.location.reload()
          }}
        />
      )}

      {/* 举报模态框 */}
      <ReportModal
        isOpen={showReportModal}
        onClose={() => setShowReportModal(false)}
        project={project}
        reportedUser={project?.creator ? {
          address: project.blockchainData?.creatorWalletAddress || project.creator.email, // 优先使用钱包地址
          name: project.creator.name,
          email: project.creator.email
        } : undefined}
      />
    </div>
  )
}


