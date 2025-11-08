'use client'

import { useState, useEffect } from 'react'
import { 
  Clock, 
  CheckCircle, 
  XCircle, 
  Eye, 
  Edit, 
  Trash2, 
  AlertTriangle,
  RefreshCw,
  Calendar,
  DollarSign,
  User,
  Image
} from 'lucide-react'
import { api } from '@/lib/api'
import toast from 'react-hot-toast'
import { useAuth } from '@/contexts/AuthContext'
import './UserProjects.css'

interface Project {
  _id: string
  id?: string
  title: string
  description: string
  targetAmount: number
  currentAmount: number
  category: string
  imageUrl?: string
  deadline: string
  status: 'active' | 'completed' | 'cancelled' | 'pending'
  approvalStatus: 'pending' | 'approved' | 'rejected'
  approvalNote?: string
  approvedBy?: {
    _id: string
    name: string
    email: string
  }
  approvedAt?: string
  createdAt: string
  updatedAt: string
  blockchainData?: {
    campaignId: string
    contractAddress: string
    nftFrameworkCID: string
    durationInDays: number
    creatorWalletAddress: string
  }
  source?: 'database' | 'blockchain' | 'merged'
  donors?: number
}

export default function UserProjects() {
  const { user } = useAuth()
  const [projects, setProjects] = useState<Project[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedProject, setSelectedProject] = useState<Project | null>(null)
  const [showModal, setShowModal] = useState(false)

  useEffect(() => {
    fetchUserProjects()
  }, [])

  const fetchUserProjects = async () => {
    try {
      setLoading(true)
      
      const response = await api.get('/user/projects')
  
      
      const dbProjects = response.data.map((project: any) => ({
        ...project,
        source: 'database' as const
      }))
      

      setProjects(dbProjects)
      
    } catch (error) {
      console.error('❌ 从数据库获取用户项目失败:', error)
      toast.error('获取项目列表失败')
      setProjects([])
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteProject = async (projectId: string) => {
    if (!confirm('确定要删除这个项目吗？此操作不可撤销。')) {
      return
    }

    try {
      await api.delete(`/projects/${projectId}`)
      toast.success('项目删除成功')
      fetchUserProjects()
    } catch (error) {
      console.error('删除项目失败:', error)
      toast.error('删除项目失败')
    }
  }

  const openProjectModal = (project: Project) => {
    setSelectedProject(project)
    setShowModal(true)
  }

  const getStatusBadge = (status: string, approvalStatus: string, deadline?: string) => {
    const now = new Date()
    const deadlineDate = deadline ? new Date(deadline) : null
    const isExpired = deadlineDate && deadlineDate < now

    if (approvalStatus === 'rejected') {
      return (
        <span className="status-badge rejected">
          <XCircle className="status-icon" />
          已拒绝
        </span>
      )
    }

    if (approvalStatus === 'pending') {
      return (
        <span className="status-badge pending">
          <Clock className="status-icon" />
          待审批
        </span>
      )
    }

    if (status === 'completed') {
      return (
        <span className="status-badge completed">
          <CheckCircle className="status-icon" />
          已完成
        </span>
      )
    }

    if (status === 'cancelled') {
      return (
        <span className="status-badge cancelled">
          <XCircle className="status-icon" />
          已取消
        </span>
      )
    }

    if (isExpired) {
      return (
        <span className="status-badge expired">
          <AlertTriangle className="status-icon" />
          已过期
        </span>
      )
    }

    if (status === 'active') {
      return (
        <span className="status-badge active">
          <CheckCircle className="status-icon" />
          进行中
        </span>
      )
    }

    return (
      <span className="status-badge pending">
        <Clock className="status-icon" />
        待审批
      </span>
    )
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })
  }

  const formatAmount = (amount: number) => {
    return new Intl.NumberFormat('zh-CN', {
      style: 'currency',
      currency: 'CNY',
      minimumFractionDigits: 2
    }).format(amount)
  }

  const getProgressPercentage = (current: number, target: number) => {
    return Math.min((current / target) * 100, 100)
  }

  if (loading) {
    return (
      <div className="user-projects-container">
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>加载中...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="user-projects-container">
      <div className="user-projects-header">
        <div className="header-content">
          <h1>我的项目</h1>
          <p>管理您创建的募捐项目</p>
        </div>
        <div className="header-actions">
          <button 
            onClick={fetchUserProjects}
            className="refresh-btn"
            disabled={loading}
          >
            <RefreshCw className={`refresh-icon ${loading ? 'spinning' : ''}`} />
            刷新
          </button>
        </div>
      </div>

      {projects.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">
            <Image />
          </div>
          <h3 className="empty-title">暂无项目</h3>
          <p className="empty-description">您还没有创建任何募捐项目</p>
          <button 
            onClick={() => window.location.href = '/create-campaign'}
            className="create-btn"
          >
            创建项目
          </button>
        </div>
      ) : (
        <div className="projects-grid">
          {projects.map((project) => (
            <div key={project._id} className="project-card">
              <div className="project-image-container">
                {project.imageUrl ? (
                  <img 
                    src={project.imageUrl} 
                    alt={project.title}
                    className="project-image"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none'
                    }}
                  />
                ) : (
                  <div className="project-image-placeholder">
                    <Image />
                  </div>
                )}
              </div>

              <div className="project-header">
                <h3 className="project-title">{project.title}</h3>
                {getStatusBadge(project.status, project.approvalStatus, project.deadline)}
              </div>

              <div className="project-content">
                <p className="project-description">{project.description}</p>

                <div className="project-details">
                  <div className="detail-item">
                    <DollarSign className="detail-icon" />
                    <span>目标: {formatAmount(project.targetAmount)}</span>
                  </div>
                  <div className="detail-item">
                    <DollarSign className="detail-icon" />
                    <span>已筹: {formatAmount(project.currentAmount)}</span>
                  </div>
                  <div className="detail-item">
                    <Calendar className="detail-icon" />
                    <span>截止: {formatDate(project.deadline)}</span>
                  </div>
                  <div className="detail-item">
                    <Calendar className="detail-icon" />
                    <span>创建: {formatDate(project.createdAt)}</span>
                  </div>
                </div>

                {project.approvalStatus === 'rejected' && project.approvalNote && (
                  <div className="rejection-note">
                    <XCircle className="rejection-icon" />
                    <div className="rejection-content">
                      <strong>拒绝原因</strong>
                      <p>{project.approvalNote}</p>
                    </div>
                  </div>
                )}

                {project.approvalStatus === 'approved' && (
                  <div className="approval-info">
                    <CheckCircle className="approval-icon" />
                    <div className="approval-content">
                      <strong>审批通过</strong>
                      {project.approvedBy && (
                        <p>审批人: {project.approvedBy.name}</p>
                      )}
                      {project.approvedAt && (
                        <p>审批时间: {formatDate(project.approvedAt)}</p>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div className="project-actions">
                <button 
                  onClick={() => openProjectModal(project)}
                  className="action-btn view"
                >
                  <Eye className="action-icon" />
                  查看详情
                </button>
                
                {project.approvalStatus === 'pending' && (
                  <button 
                    onClick={() => window.location.href = `/edit-project/${project._id}`}
                    className="action-btn edit"
                  >
                    <Edit className="action-icon" />
                    编辑
                  </button>
                )}
                
                <button 
                  onClick={() => handleDeleteProject(project._id)}
                  className="action-btn delete"
                >
                  <Trash2 className="action-icon" />
                  删除
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 项目详情模态框 */}
      {showModal && selectedProject && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{selectedProject.title}</h2>
              <button 
                onClick={() => setShowModal(false)}
                className="modal-close"
              >
                ×
              </button>
            </div>
            
            <div className="modal-body">
              <div className="modal-project-image-container">
                {selectedProject.imageUrl ? (
                  <img 
                    src={selectedProject.imageUrl} 
                    alt={selectedProject.title} 
                    className="modal-project-image"
                  />
                ) : (
                  <div className="modal-project-image-placeholder">
                    <Image />
                  </div>
                )}
              </div>
              
              <div className="project-details">
                <h3 className="detail-title">项目描述</h3>
                <p className="detail-description">{selectedProject.description}</p>
                
                <div className="detail-grid">
                  <div className="detail-row">
                    <label>目标金额:</label>
                    <span>{formatAmount(selectedProject.targetAmount)}</span>
                  </div>
                  <div className="detail-row">
                    <label>已筹金额:</label>
                    <span>{formatAmount(selectedProject.currentAmount)}</span>
                  </div>
                  <div className="detail-row">
                    <label>截止日期:</label>
                    <span>{formatDate(selectedProject.deadline)}</span>
                  </div>
                  <div className="detail-row">
                    <label>创建时间:</label>
                    <span>{formatDate(selectedProject.createdAt)}</span>
                  </div>
                  <div className="detail-row">
                    <label>项目状态:</label>
                    <span>
                      {getStatusBadge(selectedProject.status, selectedProject.approvalStatus, selectedProject.deadline)}
                    </span>
                  </div>
                  {selectedProject.approvalStatus === 'rejected' && selectedProject.approvalNote && (
                    <div className="detail-row rejection">
                      <label>拒绝原因:</label>
                      <span>{selectedProject.approvalNote}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}