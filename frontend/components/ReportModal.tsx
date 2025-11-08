'use client'

import { useState, useRef } from 'react'
import { XCircle, Upload, Image as ImageIcon, AlertTriangle, User, FolderOpen } from 'lucide-react'
import { submitBlacklistReport, submitUserReport, getAllCampaigns } from '@/lib/contract'
import { api } from '@/lib/api'
import { useAuth } from '@/contexts/AuthContext'
import toast from 'react-hot-toast'

// 脱敏处理函数
const maskAddress = (address: string) => {
  if (!address || address.length < 10) return address
  return `${address.slice(0, 6)}...${address.slice(-4)}`
}

const maskEmail = (email: string) => {
  if (!email || !email.includes('@')) return email
  const [username, domain] = email.split('@')
  if (username.length <= 2) return email
  const maskedUsername = `${username.slice(0, 2)}***${username.slice(-1)}`
  return `${maskedUsername}@${domain}`
}

// 格式化项目ID显示
const formatCampaignId = (campaignId: any) => {
  if (!campaignId) return '未知'
  
  // 如果是十六进制格式，转换为数字
  if (typeof campaignId === 'string' && campaignId.startsWith('0x')) {
    try {
      const num = parseInt(campaignId, 16)
      return num.toString()
    } catch (error) {
      return campaignId
    }
  }
  
  // 如果是数字，直接转换为字符串
  if (typeof campaignId === 'number') {
    return campaignId.toString()
  }
  
  // 其他情况正常显示
  return campaignId.toString()
}

interface Project {
  _id: string
  title: string
  description: string
  creator: {
    name: string
    email: string
  }
  blockchainData?: {
    campaignId: number
    creatorWalletAddress?: string
  }
}

interface ReportModalProps {
  isOpen: boolean
  onClose: () => void
  project?: Project
  reportedUser?: {
    address: string
    name: string
    email: string
  }
}

export default function ReportModal({ isOpen, onClose, project, reportedUser }: ReportModalProps) {
  const { user, connectWallet } = useAuth()
  const account = user?.walletAddress
  const [isConnectingWallet, setIsConnectingWallet] = useState(false)
  
  // 检查用户登录和钱包连接状态
  const checkUserStatus = () => {
    if (!user) {
      toast.error('请先登录')
      return false
    }
    if (!account) {
      toast.error('请先连接钱包')
      return false
    }
    return true
  }

  // 连接钱包
  const handleConnectWallet = async () => {
    setIsConnectingWallet(true)
    try {
      const result = await connectWallet()
      if (result) {
        toast.success('钱包连接成功')
      }
    } catch (error) {
      console.error('连接钱包失败:', error)
    } finally {
      setIsConnectingWallet(false)
    }
  }
  const [activeTab, setActiveTab] = useState<'user' | 'project'>('user')
  const [reason, setReason] = useState('')
  const [evidence, setEvidence] = useState('')
  const [selectedImages, setSelectedImages] = useState<File[]>([])
  const [uploading, setUploading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // 举报原因选项
  const reasonOptions = [
    { value: 'fraud', label: '欺诈行为' },
    { value: 'inappropriate', label: '不当内容' },
    { value: 'spam', label: '垃圾信息' },
    { value: 'violence', label: '暴力内容' },
    { value: 'scam', label: '诈骗项目' },
    { value: 'fake', label: '虚假信息' },
    { value: 'other', label: '其他' }
  ]

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || [])
    const imageFiles = files.filter(file => file.type.startsWith('image/'))
    
    if (imageFiles.length > 0) {
      setSelectedImages(prev => [...prev, ...imageFiles].slice(0, 5)) // 最多5张图片
      toast.success(`已选择 ${imageFiles.length} 张图片`)
    }
  }

  const removeImage = (index: number) => {
    setSelectedImages(prev => prev.filter((_, i) => i !== index))
  }

  const uploadImagesToIPFS = async (): Promise<string[]> => {
    if (selectedImages.length === 0) return []

    const uploadedUrls: string[] = []
    
    for (const image of selectedImages) {
      try {
        const formData = new FormData()
        formData.append('file', image)
        
        // 使用Next.js API路由上传到Pinata
        const response = await fetch('/api/upload-to-pinata', {
          method: 'POST',
          body: formData
        })
        
        if (response.ok) {
          const result = await response.json()
         
          const ipfsUrl = `ipfs://${result.cid}`
          uploadedUrls.push(ipfsUrl)
        } else {
          const errorData = await response.json()
          console.error('图片上传失败:', response.status, errorData)
          throw new Error(`图片上传失败: ${errorData.error || response.statusText}`)
        }
      } catch (error) {
        console.error('图片上传失败:', error)
        throw new Error('图片上传失败')
      }
    }
    
    return uploadedUrls
  }

  // 保存举报记录到数据库
  const saveReportToDatabase = async (reportData: {
    reportId: string
    reporterWalletAddress: string
    reportedType: 'user' | 'project'
    reportedTarget: string
    projectId?: string
    reason: string
    evidence: string
    evidenceImages: string[]
  }) => {
    try {
      const response = await api.post('/blacklist-reports', reportData)
      return response.data
    } catch (error: any) {
      console.error('❌ 保存举报记录到数据库失败:', error)
      console.error('错误详情:', {
        message: error.message,
        status: error.response?.status,
        data: error.response?.data
      })
      
      // 显示错误提示
      toast.error(`保存举报记录失败: ${error.response?.data?.message || error.message}`)
      throw error // 重新抛出错误，让调用者知道保存失败
    }
  }

  const handleSubmit = async () => {
    if (!reason.trim()) {
      toast.error('请选择举报原因')
      return
    }

    if (!evidence.trim()) {
      toast.error('请填写详细说明')
      return
    }

    // 检查用户登录和钱包连接状态
    if (!checkUserStatus()) {
      return
    }

    try {
      setSubmitting(true)
      setUploading(true)

      // 上传图片到IPFS
      const imageUrls = await uploadImagesToIPFS()
      
      // 文字证据和图片证据分开处理
      const evidenceText = evidence 

      if (activeTab === 'user' && reportedUser) {
        // 举报用户
        const tx = await submitUserReport(
          reportedUser.address,
          reason,
          evidenceText
        )
        
        // 保存到数据库
        try {
          await saveReportToDatabase({
            reportId: tx.hash,
            reporterWalletAddress: account!,
            reportedType: 'user',
            reportedTarget: reportedUser.address,
            reason,
            evidence: evidenceText,
            evidenceImages: imageUrls
          })
          toast.success('用户举报已提交并保存到数据库')
        } catch (error) {
          console.error('数据库保存失败，但链上交易已成功:', error)
          toast.success('用户举报已提交到链上，但数据库保存失败')
        }
      } else if (activeTab === 'project' && project) {
        // 举报项目
        if (!project.blockchainData?.campaignId) {
          toast.error('项目信息不完整，无法举报')
          return
        }

        if (!project.blockchainData?.creatorWalletAddress) {
          toast.error('项目创建者钱包地址信息不完整，无法举报')
          return
        }

        const tx = await submitBlacklistReport(
          project.blockchainData.creatorWalletAddress, // 使用钱包地址
          project.blockchainData.campaignId,
          reason,
          evidenceText
        )
        
        // 保存到数据库
        try {
          await saveReportToDatabase({
            reportId: tx.hash,
            reporterWalletAddress: account!,
            reportedType: 'project',
            reportedTarget: project.blockchainData.campaignId.toString(),
            projectId: project._id?.toString(),
            reason,
            evidence: evidenceText,
            evidenceImages: imageUrls
          })
          toast.success('项目举报已提交并保存到数据库')
        } catch (error) {
          console.error('数据库保存失败，但链上交易已成功:', error)
          toast.success('项目举报已提交到链上，但数据库保存失败')
        }
      }

      // 重置表单
      setReason('')
      setEvidence('')
      setSelectedImages([])
      onClose()
      
    } catch (error: any) {
      console.error('举报提交失败:', error)
      toast.error(`举报提交失败: ${error.message}`)
    } finally {
      setSubmitting(false)
      setUploading(false)
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
        {/* 头部 */}
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-xl font-semibold text-gray-900 flex items-center">
            <AlertTriangle className="h-6 w-6 text-red-600 mr-2" />
            举报
          </h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <XCircle className="h-6 w-6" />
          </button>
        </div>

        {/* 标签页 */}
        <div className="flex mb-6 border-b border-gray-200">
          <button
            onClick={() => setActiveTab('user')}
            className={`flex items-center px-4 py-2 text-sm font-medium border-b-2 ${
              activeTab === 'user'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            <User className="h-4 w-4 mr-2" />
            举报用户
          </button>
          <button
            onClick={() => setActiveTab('project')}
            className={`flex items-center px-4 py-2 text-sm font-medium border-b-2 ${
              activeTab === 'project'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            <FolderOpen className="h-4 w-4 mr-2" />
            举报项目
          </button>
        </div>

        {/* 钱包连接状态 */}
        <div className="mb-6 p-4 bg-gray-50 rounded-lg">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              {user ? (
                <div className="flex items-center text-green-600">
                  <div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
                  <span className="text-sm font-medium">已登录: {user.name || user.email}</span>
                </div>
              ) : (
                <div className="flex items-center text-red-600">
                  <div className="w-2 h-2 bg-red-500 rounded-full mr-2"></div>
                  <span className="text-sm font-medium">未登录</span>
                </div>
              )}
            </div>
            
            <div className="flex items-center">
              {account ? (
                <div className="flex items-center text-green-600">
                  <div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
                  <span className="text-sm font-medium">
                    钱包已连接: {account.slice(0, 6)}...{account.slice(-4)}
                  </span>
                </div>
              ) : (
                <div className="flex items-center">
                  <div className="w-2 h-2 bg-red-500 rounded-full mr-2"></div>
                  <span className="text-sm font-medium text-red-600 mr-3">钱包未连接</span>
                  <button
                    onClick={handleConnectWallet}
                    disabled={isConnectingWallet || !user}
                    className="px-3 py-1 text-xs bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isConnectingWallet ? '连接中...' : '连接钱包'}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 被举报对象信息 */}
        <div className="mb-6 p-4 bg-gray-50 rounded-lg">
          {activeTab === 'user' && reportedUser && (
            <div>
              <h4 className="font-medium text-gray-900 mb-2">被举报用户</h4>
              <p className="text-sm text-gray-600">姓名: {reportedUser.name}</p>
              <p className="text-sm text-gray-600">邮箱: {maskEmail(reportedUser.email)}</p>
              <p className="text-sm text-gray-600">钱包地址: {maskAddress(reportedUser.address)}</p>
            </div>
          )}
          {activeTab === 'project' && project && (
            <div>
              <h4 className="font-medium text-gray-900 mb-2">被举报项目</h4>
              <p className="text-sm text-gray-600">项目: {project.title}</p>
              <p className="text-sm text-gray-600">创建者: {project.creator.name}</p>
              <p className="text-sm text-gray-600">链上项目ID: {formatCampaignId(project.blockchainData?.campaignId)}</p>
              <p className="text-sm text-gray-600">创建者钱包地址: {project.blockchainData?.creatorWalletAddress ? maskAddress(project.blockchainData.creatorWalletAddress) : '未知'}</p>
              <p className="text-sm text-gray-600">描述: {project.description}</p>
            </div>
          )}
        </div>

        {/* 举报原因 */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            举报原因 *
          </label>
          <select
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="">请选择举报原因</option>
            {reasonOptions.map(option => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        {/* 详细说明 */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            详细说明 *
          </label>
          <textarea
            value={evidence}
            onChange={(e) => setEvidence(e.target.value)}
            className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            rows={4}
            placeholder="请详细描述举报原因，提供具体的事实和证据..."
          />
        </div>

        {/* 图片上传 */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            图片证据 (可选，最多5张)
          </label>
          
          {/* 上传按钮 */}
          <div className="mb-4">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={handleImageUpload}
              className="hidden"
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center px-4 py-2 border border-gray-300 rounded-md hover:bg-gray-50"
            >
              <Upload className="h-4 w-4 mr-2" />
              选择图片
            </button>
          </div>

          {/* 已选择的图片 */}
          {selectedImages.length > 0 && (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {selectedImages.map((image, index) => (
                <div key={index} className="relative">
                  <img
                    src={URL.createObjectURL(image)}
                    alt={`证据图片 ${index + 1}`}
                    className="w-full h-24 object-cover rounded-md"
                  />
                  <button
                    onClick={() => removeImage(index)}
                    className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600"
                  >
                    <XCircle className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 提交按钮 */}
        <div className="flex justify-end space-x-3">
          <button
            onClick={onClose}
            className="px-4 py-2 text-gray-600 border border-gray-300 rounded-md hover:bg-gray-50"
          >
            取消
          </button>
          <button
            onClick={handleSubmit}
            disabled={submitting || uploading}
            className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {submitting ? (
              uploading ? '上传图片中...' : '提交中...'
            ) : (
              '提交举报'
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
