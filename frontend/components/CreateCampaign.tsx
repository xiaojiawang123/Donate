'use client'

import { useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { createCampaign, debugContractAddresses } from '@/lib/contract'
import { api } from '@/lib/api'
import { Upload, DollarSign, Calendar, FileText, Sparkles, Image, Loader2, Wallet, Tag, User } from 'lucide-react'
import toast from 'react-hot-toast'
import './CreateCampaign.css'

// 定义类别选项
const CATEGORIES = [
  { value: 'education', label: '教育与儿童', description: '教育支持与儿童福利相关项目' },
  { value: 'healthcare', label: '医疗与老人', description: '医疗健康与老人护理相关项目' },
  { value: 'environment', label: '环保与动物', description: '环境保护与动物保护相关项目' },
  { value: 'disaster', label: '救灾与社区', description: '救灾援助与社区发展相关项目' },
  { value: 'culture', label: '文化与残疾', description: '文化艺术与残疾人支持相关项目' }
]

export default function CreateCampaign() {
  const { user, connectWallet, checkWalletConnection } = useAuth()
  const [isLoading, setIsLoading] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState('')
  const [selectedImage, setSelectedImage] = useState<File | null>(null)
  const [imagePreview, setImagePreview] = useState<string>('')
  
  // 修改 formData 的类型定义，添加 category
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    targetAmount: '',
    endDate: '',
    category: 'education' // 默认选择第一个类别
  })

  // 单独管理 nftFrameworkCID
  const [nftFrameworkCID, setNftFrameworkCID] = useState<string>('')

  // 计算结束日期（默认30天后）
  const getDefaultEndDate = () => {
    const date = new Date()
    date.setDate(date.getDate() + 30)
    return date.toISOString().split('T')[0]
  }

  // 计算天数差
  const calculateDaysDifference = (endDate: string) => {
    const start = new Date()
    const end = new Date(endDate)
    
    const diffTime = end.getTime() - start.getTime()
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24))
    
    return diffDays > 0 ? diffDays : 1
  }

  // 处理图片选择
  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      if (!file.type.startsWith('image/')) {
        toast.error('请选择图片文件')
        return
      }
      
      if (file.size > 10 * 1024 * 1024) {
        toast.error('图片大小不能超过 10MB')
        return
      }

      setSelectedImage(file)
      
      const reader = new FileReader()
      reader.onload = (e) => {
        setImagePreview(e.target?.result as string)
      }
      reader.readAsDataURL(file)
    }
  }

  // 上传图片到 Pinata
  const uploadToPinata = async (file: File): Promise<string> => {
    setIsUploading(true)
    setUploadProgress('正在上传图片...')

    try {
      const formData = new FormData()
      formData.append('file', file)

      const response = await fetch('/api/upload-to-pinata', {
        method: 'POST',
        body: formData,
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || '上传失败')
      }

      const result = await response.json()
      setUploadProgress('上传成功！')
      
      return result.cid
    } catch (error) {
      console.error('上传失败:', error)
      throw new Error('图片上传失败，请重试')
    } finally {
      setIsUploading(false)
      setUploadProgress('')
    }
  }

  // 修改 handleSubmit 函数，添加调试信息
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    // 检查用户是否登录
    if (!user) {
      toast.error('请先登录账户')
      return
    }

    // 检查钱包是否连接
    if (!user?.walletAddress) {
      toast.error('请先连接钱包')
      return
    }

    // 添加调试信息
    debugContractAddresses()

    setIsLoading(true)
    try {
      // 先上传图片获取 CID
      let currentNftFrameworkCID = nftFrameworkCID
      if (selectedImage && !currentNftFrameworkCID) {
        currentNftFrameworkCID = await uploadToPinata(selectedImage)
        setNftFrameworkCID(currentNftFrameworkCID)
      }

      // 计算天数
      const days = calculateDaysDifference(formData.endDate)
      
      // 调用合约函数
      const tx = await createCampaign(
        formData.description,
        formData.targetAmount,
        days,
        currentNftFrameworkCID
      )
      
      // 获取交易收据
      const receipt = await tx.wait()
      
    
      
      // 准备发送到后端的数据
      const projectData = {
        title: formData.title,
        description: formData.description,
        targetAmount: parseFloat(formData.targetAmount),
        category: formData.category,
        deadline: formData.endDate,
        blacklisted: false, // 新创建的项目默认不是黑名单项目
        // imageUrl: imagePreview, // 移除这个，因为它是 base64 数据，太大了
        imageUrl: currentNftFrameworkCID ? `https://gateway.pinata.cloud/ipfs/${currentNftFrameworkCID}` : '', // 使用 IPFS 链接
        blockchainData: {
          campaignId: receipt.logs?.[0]?.topics?.[1] || 'unknown',
          nftFrameworkCID: currentNftFrameworkCID,
          durationInDays: days,
          creatorWalletAddress: user.walletAddress
        }
      }
      
     
      
      // 保存到后端数据库
      try {
        const response = await api.post('/projects', projectData)
        
       
        toast.success('项目创建成功！等待管理员审核。')
      } catch (backendError: any) {
        console.error('后端保存失败:', backendError)
        console.error('错误详情:', {
          status: backendError.response?.status,
          statusText: backendError.response?.statusText,
          data: backendError.response?.data,
          message: backendError.message,
          category: formData.category
        })
        
        toast.success('项目已在区块链上创建成功！等待管理员审核。')
        
        // 显示具体的错误信息
        if (backendError.response?.data?.message) {
          toast.error(`后端保存失败: ${backendError.response.data.message}`)
        } else if (backendError.response?.status === 401) {
          toast.error('认证失败，请重新登录')
        } else if (backendError.response?.status === 500) {
          toast.error('服务器错误，请联系管理员')
        } else {
          toast.error(`后端保存失败: ${backendError.message}`)
        }
      }
      
      // 重置表单
      setFormData({
        title: '',
        description: '',
        targetAmount: '',
        endDate: '',
        category: 'education'
      })
      setSelectedImage(null)
      setImagePreview('')
      setNftFrameworkCID('')
      
    } catch (error: any) {
      console.error('创建活动失败:', error)
      toast.error(`创建活动失败: ${error.message}`)
    } finally {
      setIsLoading(false)
    }
  }

  const handleInputChange = (field: string, value: string | number) => {
    setFormData(prev => ({ ...prev, [field]: value }))
  }

  // 格式化日期显示
  const formatDate = (dateString: string) => {
    if (!dateString) return ''
    const date = new Date(dateString)
    return date.toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })
  }

  return (
    <div className="create-campaign-container">
      <div className="create-campaign-content">
        <div className="create-campaign-card">
          {/* Header */}
          <div className="create-campaign-header">
            <div className="create-campaign-header-content">
              <div className="create-campaign-icon">
                <Sparkles className="h-8 w-8 text-white" />
              </div>
              <div>
                <h1 className="create-campaign-title">创建募捐活动</h1>
                <p className="create-campaign-subtitle">发起一个透明的区块链募捐活动</p>
              </div>
            </div>
          </div>

          {/* 用户登录状态 */}
          <div className="wallet-status-section">
            {user ? (
              <div className="wallet-connected">
                <User className="h-4 w-4 text-green-500" />
                <span>已登录: {user.name || user.email}</span>
              </div>
            ) : (
              <div className="wallet-not-connected">
                <User className="h-4 w-4 text-red-500" />
                <span>请先登录账户</span>
                <button 
                  onClick={() => window.location.href = '/login'}
                  className="connect-wallet-btn"
                >
                  去登录
                </button>
              </div>
            )}
          </div>

          {/* 钱包连接状态 */}
          <div className="wallet-status-section">
            {user?.walletAddress ? (
              <div className="wallet-connected">
                <Wallet className="h-4 w-4 text-green-500" />
                <span>钱包已连接: {user.walletAddress.slice(0, 6)}...{user.walletAddress.slice(-4)}</span>
              </div>
            ) : (
              <div className="wallet-not-connected">
                <Wallet className="h-4 w-4 text-red-500" />
                <span>请先连接钱包</span>
                <button 
                  onClick={connectWallet}
                  className="connect-wallet-btn"
                >
                  连接钱包
                </button>
              </div>
            )}
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="create-campaign-form">
            {/* 活动标题 */}
            <div className="form-group">
              <label className="form-label">
                <FileText className="h-4 w-4" />
                <span>活动标题</span>
              </label>
              <input
                type="text"
                value={formData.title}
                onChange={(e) => handleInputChange('title', e.target.value)}
                placeholder="为您的募捐活动起一个吸引人的标题"
                className="form-input"
                required
              />
            </div>

            {/* 活动描述 */}
            <div className="form-group">
              <label className="form-label">
                <FileText className="h-4 w-4" />
                <span>活动描述</span>
              </label>
              <textarea
                value={formData.description}
                onChange={(e) => handleInputChange('description', e.target.value)}
                placeholder="详细描述您的募捐活动目的、背景和资金用途..."
                className="form-input form-textarea"
                required
              />
            </div>

            {/* 项目类别 */}
            <div className="form-group">
              <label className="form-label">
                <Tag className="h-4 w-4" />
                <span>项目类别</span>
              </label>
              <div className="category-grid">
                {CATEGORIES.map((category) => (
                  <label key={category.value} className="category-option">
                    <input
                      type="radio"
                      name="category"
                      value={category.value}
                      checked={formData.category === category.value}
                      onChange={(e) => handleInputChange('category', e.target.value)}
                      className="category-radio"
                    />
                    <div className="category-content">
                      <div className="category-label">{category.label}</div>
                      <div className="category-description">{category.description}</div>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            {/* 金额和结束日期 */}
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">
                  <DollarSign className="h-4 w-4" />
                  <span>目标金额 (KNS)</span>
                </label>
                <input
                  type="number"
                  step="any"
                  min="1"
                  value={formData.targetAmount}
                  onChange={(e) => handleInputChange('targetAmount', e.target.value)}
                  placeholder="例如：1000 或 500 或 10000"
                  className="form-input"
                  required
                />
                <p className="text-sm text-gray-500 mt-1">
                  支持任意金额，最小 1 KNS
                </p>
              </div>

              <div className="form-group">
                <label className="form-label">
                  <Calendar className="h-4 w-4" />
                  <span>活动结束日期</span>
                </label>
                <input
                  type="date"
                  min={new Date().toISOString().split('T')[0]}
                  value={formData.endDate}
                  onChange={(e) => handleInputChange('endDate', e.target.value)}
                  className="form-input date-input"
                  required
                />
                {formData.endDate && (
                  <p className="text-sm text-gray-500 mt-1">
                    活动将持续 {calculateDaysDifference(formData.endDate)} 天
                    ({formatDate(formData.endDate)} 结束)
                  </p>
                )}
              </div>
            </div>

            {/* NFT 模板图片上传 */}
            <div className="form-group">
              <label className="form-label">
                <Image className="h-4 w-4" />
                <span>NFT 模板图片</span>
              </label>
              
              <div className="upload-area">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageSelect}
                  className="hidden"
                  id="imageUpload"
                  disabled={isUploading}
                />
                <label htmlFor="imageUpload" className="cursor-pointer">
                  {imagePreview ? (
                    <div className="image-preview">
                      <img src={imagePreview} alt="预览" />
                      <div className="image-preview-overlay">
                        <div className="text-white text-center">
                          <Upload className="h-6 w-6 mx-auto mb-2" />
                          <span>点击更换图片</span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div>
                      <Image className="upload-icon h-12 w-12 mx-auto" />
                      <div className="upload-text">点击上传图片</div>
                      <div className="upload-hint">支持 JPG, PNG, GIF (最大 10MB)</div>
                    </div>
                  )}
                </label>
              </div>

              {/* 上传进度 */}
              {isUploading && (
                <div className="upload-progress">
                  <Loader2 className="h-4 w-4" />
                  <span>{uploadProgress}</span>
                </div>
              )}

              <p className="upload-hint mt-2">
                上传 NFT 模板图片到 IPFS，捐赠者将获得基于此模板的 NFT。图片将自动上传到 Pinata 并获取 CID。
              </p>
            </div>

            {/* 提交按钮 */}
            <button
              type="submit"
              disabled={isLoading || isUploading || !user || !user?.walletAddress}
              className="submit-button"
            >
              {isLoading ? (
                <>
                  <div className="loading-spinner"></div>
                  <span>创建中...</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-5 w-5" />
                  <span>创建募捐活动</span>
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
