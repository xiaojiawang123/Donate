import { useState, useEffect } from 'react'
import { AlertTriangle, FileText, Users, CheckCircle, XCircle, Loader2, Calendar, DollarSign, Target, User, Clock } from 'lucide-react'
import { submitBlacklistReport, getAllCampaigns } from '@/lib/contract'
import { useAuth } from '@/contexts/AuthContext'
import './BlacklistReport.css'

interface Campaign {
  id: string
  title: string
  description: string
  creator: string
  targetAmount: number
  currentAmount: number
  endDate: string
  createdAt: string
  remainingDays: number
  approved: boolean
}

interface ReportFormData {
  reportedUser: string
  campaignId: string
  reason: string
  evidence: string
}

export default function BlacklistReport() {
  const { user } = useAuth()
  const [campaigns, setCampaigns] = useState<Campaign[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [selectedCampaign, setSelectedCampaign] = useState<Campaign | null>(null)
  const [formData, setFormData] = useState<ReportFormData>({
    reportedUser: '',
    campaignId: '',
    reason: '',
    evidence: ''
  })
  const [errors, setErrors] = useState<{[key: string]: string}>({})
  const [success, setSuccess] = useState(false)

  useEffect(() => {
    fetchCampaigns()
  }, [])

  const fetchCampaigns = async () => {
    try {
      setLoading(true)
      const allCampaigns = await getAllCampaigns()
      // 只显示已审批的活动
      const approvedCampaigns = allCampaigns.filter((campaign: Campaign) => campaign.approved)
      setCampaigns(approvedCampaigns)
    } catch (error) {
      console.error('获取活动列表失败:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleCampaignSelect = async (campaignId: string) => {
    try {
      const campaign = campaigns.find((c: Campaign) => c.id === campaignId)
      if (campaign) {
        setSelectedCampaign(campaign)
        setFormData(prev => ({ ...prev, campaignId }))
     
      }
    } catch (error) {
      console.error('获取活动信息失败:', error)
    }
  }

  const validateForm = () => {
    const newErrors: {[key: string]: string} = {}

    if (!formData.reportedUser.trim()) {
      newErrors.reportedUser = '请输入被举报用户地址'
    } else if (!/^0x[a-fA-F0-9]{40}$/.test(formData.reportedUser)) {
      newErrors.reportedUser = '请输入有效的以太坊地址'
    }

    if (!formData.campaignId) {
      newErrors.campaignId = '请选择相关活动'
    }

    if (!formData.reason.trim()) {
      newErrors.reason = '请输入举报理由'
    } else if (formData.reason.trim().length < 10) {
      newErrors.reason = '举报理由至少需要10个字符'
    }

    if (!formData.evidence.trim()) {
      newErrors.evidence = '请输入证据描述'
    } else if (formData.evidence.trim().length < 5) {
      newErrors.evidence = '证据描述至少需要5个字符'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!user?.walletAddress) {
      setErrors({ general: '请先连接钱包' })
      return
    }

    if (!validateForm()) {
      return
    }

    try {
      setSubmitting(true)
      setErrors({})

      const tx = await submitBlacklistReport(
        formData.reportedUser,
        parseInt(formData.campaignId),
        formData.reason,
        formData.evidence
      )

     
      setSuccess(true)
      
      // 重置表单
      setFormData({
        reportedUser: '',
        campaignId: '',
        reason: '',
        evidence: ''
      })
      setSelectedCampaign(null)
      
    } catch (error: any) {
      console.error('举报提交失败:', error)
      setErrors({ general: error.message || '举报提交失败，请重试' })
    } finally {
      setSubmitting(false)
    }
  }

  const handleInputChange = (field: keyof ReportFormData, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }))
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }))
    }
  }

  if (loading) {
    return (
      <div className="blacklist-report-container">
        <div className="loading-spinner">
          <Loader2 className="h-8 w-8 animate-spin" />
          <p>加载中...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="blacklist-report-container">
      <div className="blacklist-report-header">
        <div className="header-icon">
          <AlertTriangle className="h-8 w-8 text-red-500" />
        </div>
        <div className="header-content">
          <h1>用户举报</h1>
          <p>举报不当行为，维护平台秩序</p>
        </div>
      </div>

      {success && (
        <div className="success-message">
          <CheckCircle className="h-5 w-5 text-green-500" />
          <span>举报已提交，管理员将尽快处理</span>
        </div>
      )}

      {errors.general && (
        <div className="error-message">
          <XCircle className="h-5 w-5 text-red-500" />
          <span>{errors.general}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="report-form">
        {/* 被举报用户地址 */}
        <div className="form-group">
          <label htmlFor="reportedUser" className="form-label">
            <Users className="h-4 w-4" />
            被举报用户地址
          </label>
          <input
            type="text"
            id="reportedUser"
            value={formData.reportedUser}
            onChange={(e) => handleInputChange('reportedUser', e.target.value)}
            placeholder="0x..."
            className={`form-input ${errors.reportedUser ? 'error' : ''}`}
          />
          {errors.reportedUser && <span className="error-text">{errors.reportedUser}</span>}
        </div>

        {/* 相关活动选择 */}
        <div className="form-group">
          <label htmlFor="campaignId" className="form-label">
            <FileText className="h-4 w-4" />
            相关活动
          </label>
          <select
            id="campaignId"
            value={formData.campaignId}
            onChange={(e) => handleCampaignSelect(e.target.value)}
            className={`form-select ${errors.campaignId ? 'error' : ''}`}
          >
            <option value="">请选择相关活动</option>
            {campaigns.map((campaign: Campaign) => (
              <option key={campaign.id} value={campaign.id}>
                {campaign.title} (ID: {campaign.id})
              </option>
            ))}
          </select>
          {errors.campaignId && <span className="error-text">{errors.campaignId}</span>}
        </div>

        {/* 活动信息显示 */}
        {selectedCampaign && (
          <div className="campaign-info-card">
            <div className="campaign-card-header">
              <div className="campaign-icon">
                <Target className="h-5 w-5" />
              </div>
              <h3>活动信息</h3>
            </div>
            <div className="campaign-card-content">
              <div className="campaign-title">
                <h4>{selectedCampaign.title}</h4>
                <p className="campaign-description">{selectedCampaign.description}</p>
              </div>
              
              <div className="campaign-stats">
                <div className="stat-item">
                  <div className="stat-icon">
                    <User className="h-4 w-4" />
                  </div>
                  <div className="stat-content">
                    <span className="stat-label">创建者</span>
                    <span className="stat-value">{selectedCampaign.creator.slice(0, 6)}...{selectedCampaign.creator.slice(-4)}</span>
                  </div>
                </div>
                
                <div className="stat-item">
                  <div className="stat-icon">
                    <DollarSign className="h-4 w-4" />
                  </div>
                  <div className="stat-content">
                    <span className="stat-label">目标金额</span>
                    <span className="stat-value">{selectedCampaign.targetAmount || 0} KNS</span>
                  </div>
                </div>
                
                <div className="stat-item">
                  <div className="stat-icon">
                    <Target className="h-4 w-4" />
                  </div>
                  <div className="stat-content">
                    <span className="stat-label">当前金额</span>
                    <span className="stat-value">{selectedCampaign.currentAmount || 0} KNS</span>
                  </div>
                </div>
                
                <div className="stat-item">
                  <div className="stat-icon">
                    <Calendar className="h-4 w-4" />
                  </div>
                  <div className="stat-content">
                    <span className="stat-label">结束时间</span>
                    <span className="stat-value">
                      {selectedCampaign.endDate ? new Date(selectedCampaign.endDate).toLocaleDateString() : '未知'}
                    </span>
                  </div>
                </div>
                
                <div className="stat-item">
                  <div className="stat-icon">
                    <Clock className="h-4 w-4" />
                  </div>
                  <div className="stat-content">
                    <span className="stat-label">剩余天数</span>
                    <span className={`stat-value ${(selectedCampaign.remainingDays || 0) <= 3 ? 'text-red-500' : (selectedCampaign.remainingDays || 0) <= 7 ? 'text-orange-500' : 'text-green-500'}`}>
                      {selectedCampaign.remainingDays || 0} 天
                    </span>
                  </div>
                </div>
                
                <div className="stat-item">
                  <div className="stat-icon">
                    <User className="h-4 w-4" />
                  </div>
                  <div className="stat-content">
                    <span className="stat-label">创建时间</span>
                    <span className="stat-value">
                      {selectedCampaign.createdAt ? new Date(selectedCampaign.createdAt).toLocaleDateString() : '未知'}
                    </span>
                  </div>
                </div>
              </div>
              
              <div className="progress-section">
                <div className="progress-header">
                  <span>筹款进度</span>
                  <span className="progress-percentage">
                    {(() => {
                      const current = selectedCampaign.currentAmount || 0;
                      const target = selectedCampaign.targetAmount || 0;
                      if (target === 0) return '0%';
                      const percentage = Math.round((current / target) * 100);
                      return isNaN(percentage) ? '0%' : `${percentage}%`;
                    })()}
                  </span>
                </div>
                <div className="progress-bar">
                  <div 
                    className="progress-fill" 
                    style={{ 
                      width: (() => {
                        const current = selectedCampaign.currentAmount || 0;
                        const target = selectedCampaign.targetAmount || 0;
                        if (target === 0) return '0%';
                        const percentage = Math.min((current / target) * 100, 100);
                        return isNaN(percentage) ? '0%' : `${percentage}%`;
                      })()
                    }}
                  ></div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 举报理由 */}
        <div className="form-group">
          <label htmlFor="reason" className="form-label">
            <FileText className="h-4 w-4" />
            举报理由
          </label>
          <textarea
            id="reason"
            value={formData.reason}
            onChange={(e) => handleInputChange('reason', e.target.value)}
            placeholder="请详细描述举报理由..."
            rows={4}
            className={`form-textarea ${errors.reason ? 'error' : ''}`}
          />
          {errors.reason && <span className="error-text">{errors.reason}</span>}
        </div>

        {/* 证据描述 */}
        <div className="form-group">
          <label htmlFor="evidence" className="form-label">
            <FileText className="h-4 w-4" />
            证据描述
          </label>
          <textarea
            id="evidence"
            value={formData.evidence}
            onChange={(e) => handleInputChange('evidence', e.target.value)}
            placeholder="请描述相关证据..."
            rows={3}
            className={`form-textarea ${errors.evidence ? 'error' : ''}`}
          />
          {errors.evidence && <span className="error-text">{errors.evidence}</span>}
        </div>

        {/* 提交按钮 */}
        <button
          type="submit"
          disabled={submitting}
          className="submit-button"
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              提交中...
            </>
          ) : (
            <>
              <AlertTriangle className="h-4 w-4" />
              提交举报
            </>
          )}
        </button>
      </form>
    </div>
  )
}
