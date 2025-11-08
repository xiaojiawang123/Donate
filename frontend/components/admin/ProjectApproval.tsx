'use client'

import { useState, useEffect } from 'react'
import { 
  CheckCircle, 
  XCircle, 
  Eye, 
  Clock, 
  User, 
  DollarSign, 
  Calendar,
  MessageSquare,
  AlertTriangle,
  Image as ImageIcon,
  RefreshCw,
  Loader2,
  Filter,
  Search,
  Settings,
  BarChart3
} from 'lucide-react'
import toast from 'react-hot-toast'
import { api } from '@/lib/api'
import { ethers } from 'ethers'
import { 
  approveCampaign, 
  rejectCampaign,
  getCampaign,
  isAdmin
} from '@/lib/contract'

interface Project {
  _id?: string
  title?: string
  description: string
  targetAmount: string
  currentAmount: string
  deadline: number
  creator: string
  status: 'pending' | 'approved' | 'rejected'
  createdAt: number
  imageUrl?: string
  campaignId: number
  nftFrameworkCID?: string
  durationInDays?: number
}

export default function ProjectApproval() {
  const [projects, setProjects] = useState<Project[]>([])
  const [loading, setLoading] = useState(true)
  const [processing, setProcessing] = useState<string | null>(null)
  const [selectedProject, setSelectedProject] = useState<Project | null>(null)
  const [showRejectModal, setShowRejectModal] = useState(false)
  const [rejectReason, setRejectReason] = useState('')
  const [imageErrors, setImageErrors] = useState<Set<number>>(new Set())
  const [walletAddress, setWalletAddress] = useState('')
  const [isWalletAdmin, setIsWalletAdmin] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterStatus, setFilterStatus] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all')

  useEffect(() => {
    fetchProjects()
    checkWalletConnection()
  }, [])

  // 检查钱包连接和管理员权限
  const checkWalletConnection = async () => {
    if (typeof window !== 'undefined' && window.ethereum) {
      try {
        const provider = new ethers.BrowserProvider(window.ethereum as any)
        const signer = await provider.getSigner()
        const address = await signer.getAddress()
        setWalletAddress(address)
        
        // 检查是否为管理员
        const adminStatus = await isAdmin(address)
        setIsWalletAdmin(adminStatus)
        
        console.log('钱包连接状态:', { address, isAdmin: adminStatus })
      } catch (error) {
        console.log('钱包未连接或连接失败:', error)
        setWalletAddress('')
        setIsWalletAdmin(false)
      }
    }
  }

  const fetchProjects = async () => {
    try {
      setLoading(true)
      console.log('从数据库获取待审批项目...')
      
      // 直接从数据库获取待审批项目
      const response = await api.get('/admin/pending-projects')
      console.log('待审批项目API响应:', response.data)
      
      // 处理不同的响应格式
      let dbProjects = []
      if (Array.isArray(response.data)) {
        // 如果直接返回数组
        dbProjects = response.data
      } else if (response.data && response.data.projects) {
        // 如果返回对象包含projects字段
        dbProjects = response.data.projects
      } else if (response.data && Array.isArray(response.data.data)) {
        // 如果返回对象包含data字段
        dbProjects = response.data.data
      }
      
      if (dbProjects && dbProjects.length > 0) {
        // 转换数据库项目格式为前端需要的格式
        const formattedProjects: Project[] = dbProjects.map((dbProject: any) => ({
          _id: dbProject._id,
          title: dbProject.title,
          description: dbProject.description,
          targetAmount: dbProject.targetAmount.toString(),
          currentAmount: dbProject.currentAmount.toString(),
          deadline: new Date(dbProject.deadline).getTime() / 1000,
          creator: dbProject.creator?.name || dbProject.creator?.email || 'Unknown',
          status: 'pending',
          createdAt: new Date(dbProject.createdAt).getTime() / 1000,
          imageUrl: dbProject.imageUrl,
          campaignId: dbProject.blockchainData?.campaignId || 0,
          nftFrameworkCID: dbProject.blockchainData?.nftFrameworkCID,
          durationInDays: dbProject.blockchainData?.durationInDays
        }))
        
        console.log(`找到 ${formattedProjects.length} 个待审批项目`)
        setProjects(formattedProjects)
      } else {
        console.log('没有找到待审批项目')
        setProjects([])
      }
      
    } catch (error) {
      console.error('获取待审批项目失败:', error)
      toast.error('获取待审批项目失败')
      setProjects([])
    } finally {
      setLoading(false)
    }
  }

  const handleApprove = async (project: Project) => {
    try {
      setProcessing(project._id || project.campaignId.toString())
      
      // 对于区块链项目，优先调用智能合约审批
      if (project.campaignId && project.campaignId > 0) {
        // 检查钱包连接和管理员权限
        if (!walletAddress) {
          toast.error('请先连接MetaMask钱包')
          return
        }
        
        if (!isWalletAdmin) {
          toast.error('当前钱包地址不是管理员，无法进行区块链审批')
          return
        }
        
        try {
          console.log('开始区块链审批...')
          await approveCampaign(project.campaignId)
          console.log('区块链审批成功')
          
          // 区块链审批成功后，更新数据库状态
          await api.post(`/admin/projects/${project._id}/approve`, {
            approvalStatus: 'approved',
            approvalNote: '管理员审批通过（区块链确认）'
          })
          
          toast.success('项目审批成功！区块链已确认')
        } catch (blockchainError: any) {
          console.error('区块链审批失败:', blockchainError)
          toast.error(`区块链审批失败: ${blockchainError.message || blockchainError}`)
          throw blockchainError // 重新抛出错误，阻止数据库更新
        }
      } else {
        // 非区块链项目，直接更新数据库
        await api.post(`/admin/projects/${project._id}/approve`, {
          approvalStatus: 'approved',
          approvalNote: '管理员审批通过'
        })
        
        toast.success('项目审批成功！')
      }
      
      // 从列表中移除已审批的项目
      setProjects(prev => prev.filter(p => p._id !== project._id))
      
    } catch (error: any) {
      console.error('审批失败:', error)
      toast.error(`审批失败: ${error.message}`)
    } finally {
      setProcessing(null)
    }
  }

  const handleReject = async (project: Project) => {
    if (!rejectReason.trim()) {
      toast.error('请输入拒绝原因')
      return
    }

    try {
      setProcessing(project._id || project.campaignId.toString())
      
      // 对于区块链项目，优先调用智能合约拒绝
      if (project.campaignId && project.campaignId > 0) {
        // 检查钱包连接和管理员权限
        if (!walletAddress) {
          toast.error('请先连接MetaMask钱包')
          return
        }
        
        if (!isWalletAdmin) {
          toast.error('当前钱包地址不是管理员，无法进行区块链拒绝')
          return
        }
        
        try {
          console.log('开始区块链拒绝...')
          await rejectCampaign(project.campaignId, rejectReason)
          console.log('区块链拒绝成功')
          
          // 区块链拒绝成功后，更新数据库状态
          await api.post(`/admin/projects/${project._id}/approve`, {
            approvalStatus: 'rejected',
            approvalNote: `管理员拒绝（区块链确认）: ${rejectReason}`
          })
          
          toast.success('项目已拒绝！区块链已确认')
        } catch (blockchainError: any) {
          console.error('区块链拒绝失败:', blockchainError)
          toast.error(`区块链拒绝失败: ${blockchainError.message || blockchainError}`)
          throw blockchainError // 重新抛出错误，阻止数据库更新
        }
      } else {
        // 非区块链项目，直接更新数据库
        await api.post(`/admin/projects/${project._id}/approve`, {
          approvalStatus: 'rejected',
          approvalNote: rejectReason
        })
        
        toast.success('项目已拒绝')
      }
      
      // 从列表中移除已拒绝的项目
      setProjects(prev => prev.filter(p => p._id !== project._id))
      
      setShowRejectModal(false)
      setRejectReason('')
    } catch (error: any) {
      console.error('拒绝失败:', error)
      toast.error(`拒绝失败: ${error.message}`)
    } finally {
      setProcessing(null)
    }
  }

  const formatDate = (timestamp: number) => {
    return new Date(timestamp * 1000).toLocaleDateString('zh-CN')
  }

  // 过滤项目
  const filteredProjects = projects.filter(project => {
    const matchesSearch = project.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         project.creator.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesFilter = filterStatus === 'all' || project.status === filterStatus
    return matchesSearch && matchesFilter
  })

    return (
    <div className="project-approval-container">
      {/* 页面标题 */}
      <div className="approval-page-header">
        <div className="page-title-section">
          <h1 className="page-title">
            <BarChart3 className="page-title-icon" />
            项目审批管理
          </h1>
          <p className="page-subtitle">审批待处理的区块链募捐项目</p>
        </div>
        
        {/* 钱包连接状态 */}
        <div className="wallet-status-section">
          {walletAddress ? (
            <div className={`wallet-status ${isWalletAdmin ? 'admin' : 'user'}`}>
              <div className="wallet-status-indicator">
                <div className={`status-dot ${isWalletAdmin ? 'admin' : 'user'}`}></div>
                <span className="status-text">
                  {isWalletAdmin ? '管理员钱包' : '普通钱包'}
                </span>
              </div>
              <div className="wallet-address">
                {walletAddress.slice(0, 6)}...{walletAddress.slice(-4)}
              </div>
            </div>
          ) : (
            <div className="wallet-status disconnected">
              <div className="wallet-status-indicator">
                <div className="status-dot disconnected"></div>
                <span className="status-text">钱包未连接</span>
              </div>
            </div>
          )}
        </div>
        
        <div className="page-stats">
          <div className="stat-item">
            <span className="stat-number">{projects.length}</span>
            <span className="stat-label">待审批</span>
          </div>
          <div className="stat-item">
            <span className="stat-number">{filteredProjects.length}</span>
            <span className="stat-label">显示中</span>
          </div>
        </div>
      </div>

      {/* 控制栏 */}
      <div className="approval-controls">
        <div className="controls-left">
          {/* 搜索框 */}
          <div className="search-container">
            <Search className="search-icon" />
            <input
              type="text"
              placeholder="搜索项目描述或创建者..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="search-input"
            />
            </div>
            
          {/* 状态过滤器 */}
          <div className="filter-container">
            <Filter className="filter-icon" />
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value as any)}
              className="filter-select"
            >
              <option value="all">全部状态</option>
              <option value="pending">待审批</option>
              <option value="approved">已批准</option>
              <option value="rejected">已拒绝</option>
            </select>
                </div>
              </div>
              
        <div className="controls-right">
          {/* 刷新按钮 */}
          <button
            onClick={fetchProjects}
            disabled={loading}
            className="refresh-button"
          >
            <RefreshCw className={`refresh-icon ${loading ? 'animate-spin' : ''}`} />
            刷新
          </button>

          {/* 设置按钮 */}
          <button className="settings-button">
            <Settings className="settings-icon" />
          </button>
              </div>
            </div>
            
      {/* 内容区域 */}
      <div className="approval-content">
        {loading ? (
          <div className="loading-container">
            <Loader2 className="h-8 w-8 animate-spin" />
            <p>加载待审批项目中...</p>
          </div>
        ) : (
          <div className="projects-grid">
            {filteredProjects.length > 0 ? (
              filteredProjects.map((project) => (
                <div key={project.campaignId} className="project-card">
                  {/* 图片区域 */}
                <div className="project-image-container">
                    {project.imageUrl && !imageErrors.has(project.campaignId) ? (
                      <img
                        src={project.imageUrl}
                        alt={project.description}
                        className="project-image"
                        onError={() => {
                          console.log(`图片加载失败: ${project.imageUrl}`)
                          setImageErrors(prev => new Set(prev).add(project.campaignId))
                        }}
                      />
                    ) : (
                      <div className="project-image-placeholder">
                        <ImageIcon className="h-12 w-12 text-gray-400" />
                  </div>
                    )}

                    {/* 待审批标签 */}
                    <div className="project-status-badge">
                      <span className="status-badge pending">待审批</span>
                    </div>
                    
                    {/* 悬停遮罩 */}
                    <div className="project-image-overlay">
                      <div className="overlay-content">
                        项目详情
                      </div>
                    </div>
                  </div>
                  
                  {/* 内容区域 */}
                  <div className="project-content">
                    <h3 className="project-title">
                      {project.title || `项目 #${project.campaignId}`}
                    </h3>

                    <p className="project-description">
                      {project.description}
                    </p>
                    
                    {/* 项目信息 */}
                    <div className="project-info">
                      <div className="info-item">
                        <span className="info-label">目标金额</span>
                        <span className="info-value">{project.targetAmount} KNS</span>
                      </div>
                      <div className="info-item">
                        <span className="info-label">已筹集</span>
                        <span className="info-value current">{project.currentAmount} KNS</span>
                      </div>
                      <div className="info-item">
                        <span className="info-label">截止日期</span>
                        <span className="info-value">{formatDate(project.deadline)}</span>
                      </div>
                      <div className="info-item">
                        <span className="info-label">创建者</span>
                        <span className="info-value creator">
                          {project.creator.length > 10 
                            ? `${project.creator.slice(0, 6)}...${project.creator.slice(-4)}`
                            : project.creator
                          }
                        </span>
                      </div>
                  </div>
                  
                  {/* 操作按钮 */}
                    <div className="project-actions">
                    <button
                        onClick={() => handleApprove(project)}
                        disabled={processing === (project._id || project.campaignId.toString())}
                        className="action-button approve"
                      >
                        {processing === (project._id || project.campaignId.toString()) ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <CheckCircle className="h-4 w-4" />
                        )}
                        <span>批准</span>
                    </button>
                    <button
                        onClick={() => {
                          setSelectedProject(project)
                          setShowRejectModal(true)
                        }}
                        disabled={processing === (project._id || project.campaignId.toString())}
                        className="action-button reject"
                      >
                        <XCircle className="h-4 w-4" />
                        <span>拒绝</span>
                    </button>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="empty-state">
                <ImageIcon className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                <h3 className="empty-title">暂无待审批项目</h3>
                <p className="empty-description">目前没有需要审批的项目</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* 拒绝模态框 */}
      {showRejectModal && selectedProject && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3 className="modal-title">拒绝项目</h3>
            <p className="modal-subtitle">请输入拒绝原因</p>
            
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="请输入拒绝原因..."
              className="modal-textarea"
              rows={4}
            />
            
            <div className="modal-actions">
              <button
                onClick={() => {
                  setShowRejectModal(false)
                  setRejectReason('')
                }}
                className="modal-cancel-button"
              >
                取消
              </button>
              <button
                onClick={() => handleReject(selectedProject)}
                disabled={!rejectReason.trim() || processing === (selectedProject._id || selectedProject.campaignId.toString())}
                className="modal-confirm-button"
              >
                {processing === (selectedProject._id || selectedProject.campaignId.toString()) ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <XCircle className="h-4 w-4" />
                )}
                确认拒绝
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// 添加钱包状态相关的CSS样式
const walletStatusStyles = `
  .wallet-status-section {
    display: flex;
    align-items: center;
    margin-left: auto;
    margin-right: 20px;
  }

  .wallet-status {
    padding: 8px 12px;
    border-radius: 8px;
    font-size: 14px;
    font-weight: 500;
    border: 1px solid;
  }

  .wallet-status.admin {
    background-color: #f0f9ff;
    color: #0369a1;
    border-color: #0ea5e9;
  }

  .wallet-status.user {
    background-color: #fef3c7;
    color: #92400e;
    border-color: #f59e0b;
  }

  .wallet-status.disconnected {
    background-color: #f3f4f6;
    color: #6b7280;
    border-color: #d1d5db;
  }

  .wallet-status-indicator {
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .status-dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
  }

  .status-dot.admin {
    background-color: #0ea5e9;
  }

  .status-dot.user {
    background-color: #f59e0b;
  }

  .status-dot.disconnected {
    background-color: #9ca3af;
  }

  .wallet-address {
    font-size: 12px;
    font-family: monospace;
    margin-top: 2px;
    opacity: 0.8;
  }
`

// 将样式注入到页面
if (typeof document !== 'undefined') {
  const styleElement = document.createElement('style')
  styleElement.textContent = walletStatusStyles
  document.head.appendChild(styleElement)
}

