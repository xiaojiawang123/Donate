import { useState, useEffect, useRef } from 'react'
import { Plus, Edit, Trash2, Eye, CheckCircle, XCircle, Upload, X, Award, EyeOff } from 'lucide-react'
import { createCertificate, getAllCertificates, getLatestCertificateId } from '@/lib/contract'
import { useAuth } from '@/contexts/AuthContext'
import toast from 'react-hot-toast'
import './admincss/certificate-management.css'

// 定义证书类型
interface Certificate {
  id: number
  title: string
  description: string
  icon: string
  rarity: string
  isActive: boolean
  createdAt: number
  conditions: {
    type: string
    target: number
    description: string
  }[]
}

interface CertificateManagementProps {
  onRefresh?: () => void
}

export default function CertificateManagement({ onRefresh }: CertificateManagementProps) {
  const { user } = useAuth()
  const [certificates, setCertificates] = useState<Certificate[]>([])
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    icon: '',
    rarity: 'common' as 'common' | 'rare' | 'epic' | 'legendary',
    conditionTypes: ['projects_created'] as string[],
    targets: [1] as number[],
    descriptions: ['']
  })
  
  const [isUploading, setIsUploading] = useState(false)
  const [previewImage, setPreviewImage] = useState<string>('')
  const [loading, setLoading] = useState(true)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
      fetchCertificates()
  }, [])

  const fetchCertificates = async () => {
    try {
      setLoading(true)
      console.log('🔍 开始获取证书列表...')
      
      // 检查用户是否连接钱包
      if (!user?.walletAddress) {
        console.log('⚠️ 用户未连接钱包')
        toast.error('请先连接钱包')
        return
      }
      
      const allCertificates = await getAllCertificates()
      console.log('📋 获取到的证书数据:', allCertificates)
      console.log('📊 证书数量:', allCertificates.length)
      
      if (allCertificates.length > 0) {
        console.log('🎉 找到证书:', allCertificates.map(c => ({
          id: c.id,
          title: c.title,
          rarity: c.rarity,
          isActive: c.isActive
        })))
      } else {
        console.log('📭 没有找到证书')
      }
      
      setCertificates(allCertificates)
    } catch (error: any) {
      console.error('❌ 获取证书列表失败:', error)
      toast.error(`获取证书列表失败: ${error.message}`)
      setCertificates([])
    } finally {
      setLoading(false)
    }
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
  }

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    // 检查文件类型
    if (!file.type.startsWith('image/')) {
      toast.error('请选择图片文件')
      return
    }

    // 检查文件大小 (2MB，更严格)
    if (file.size > 2 * 1024 * 1024) {
      toast.error('图片大小不能超过2MB')
      return
    }

    setIsUploading(true)
    try {
      // 创建预览
      const reader = new FileReader()
      reader.onload = (e) => {
        setPreviewImage(e.target?.result as string)
      }
      reader.readAsDataURL(file)

      // 上传到 IPFS
      const formData = new FormData()
      formData.append('file', file)

      console.log('📤 开始上传图片到 IPFS...')
      const response = await fetch('/api/upload-to-pinata', {
        method: 'POST',
        body: formData
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || '上传失败')
      }

      const result = await response.json()
      console.log('✅ 图片上传成功:', result.url)
      
      // 只存储 IPFS URL，不存储 base64 数据
      setFormData(prev => ({
        ...prev,
        icon: result.url // 只存储 URL
      }))

      toast.success('图片上传成功')
    } catch (error: any) {
      console.error('图片上传失败:', error)
      toast.error(`图片上传失败: ${error.message}`)
      setPreviewImage('')
    } finally {
      setIsUploading(false)
    }
  }

  const removeImage = () => {
    setPreviewImage('')
    setFormData(prev => ({
      ...prev,
      icon: ''
    }))
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const addCondition = () => {
    setFormData(prev => ({
      ...prev,
      conditionTypes: [...prev.conditionTypes, 'projects_created'],
      targets: [...prev.targets, 1],
      descriptions: [...prev.descriptions, '']
    }))
  }

  const removeCondition = (index: number) => {
    setFormData(prev => ({
      ...prev,
      conditionTypes: prev.conditionTypes.filter((_, i) => i !== index),
      targets: prev.targets.filter((_, i) => i !== index),
      descriptions: prev.descriptions.filter((_, i) => i !== index)
    }))
  }

  const updateCondition = (index: number, field: 'conditionTypes' | 'targets' | 'descriptions', value: string | number) => {
    setFormData(prev => {
      if (field === 'conditionTypes') {
        return {
          ...prev,
          conditionTypes: prev.conditionTypes.map((item, i) => 
            i === index ? value as string : item
          )
        }
      } else if (field === 'targets') {
        return {
          ...prev,
          targets: prev.targets.map((item, i) => 
            i === index ? value as number : item
          )
        }
      } else if (field === 'descriptions') {
        return {
          ...prev,
          descriptions: prev.descriptions.map((item, i) => 
            i === index ? value as string : item
          )
        }
      }
      return prev
    })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!formData.title.trim()) {
      toast.error('请输入证书标题')
      return
    }
    
    if (!formData.description.trim()) {
      toast.error('请输入证书描述')
      return
    }
    
    // 如果没有上传图片，使用默认图标
    if (!formData.icon) {
      toast.error('请上传证书图标')
      return
    }

    try {
      // 构建条件描述数组
      const conditionDescriptions = formData.conditionTypes.map((type, index) => {
        const target = formData.targets[index]
        const customDescription = formData.descriptions[index]
        
        if (customDescription.trim()) {
          return customDescription
        }
        
        // 生成默认描述
        switch (type) {
          case 'projects_created':
            return `创建 ${target} 个项目`
          case 'donations_made':
            return `进行 ${target} 次捐赠`
          case 'donation_amount':
            return `累计捐赠 ${target} KNS`
          default:
            return `${type} >= ${target}`
        }
      })

      console.log('🚀 准备创建证书:', {
        title: formData.title,
        rarity: formData.rarity,
        conditionCount: formData.conditionTypes.length,
        iconUrl: formData.icon.substring(0, 50) + '...' // 只显示前50个字符
      });

      // 调用 createCertificate 函数，传递所有必需的参数
      const receipt = await createCertificate(
        formData.title,
        formData.description,
        formData.icon, // 这里是 IPFS URL，不是 base64
        formData.rarity,
        formData.conditionTypes,
        formData.targets,
        conditionDescriptions
      )

      console.log('🎉 证书创建成功！', receipt);
      
      // 同步证书到数据库
      try {
        console.log('💾 开始同步证书到数据库...')
        
        // 从区块链事件中获取新创建的证书ID
        let certificateId
        if (receipt.logs && receipt.logs.length > 0) {
          console.log('📋 区块链事件日志:', receipt.logs)
          certificateId = receipt.logs[0].topics?.[1] ? 
            parseInt(receipt.logs[0].topics[1], 16) : null
        }
        
        // 如果无法从事件获取ID，尝试获取最新ID
        if (!certificateId) {
          console.log('⚠️ 无法从事件获取证书ID，尝试获取最新ID...')
          certificateId = await getLatestCertificateId()
        }
        
        console.log('📋 新证书ID:', certificateId)
        
        if (!certificateId) {
          throw new Error('无法获取证书ID')
        }
        
        // 构建条件数组
        const conditions = formData.conditionTypes.map((type, index) => ({
          type,
          target: formData.targets[index],
          description: conditionDescriptions[index]
        }))
        
        const token = localStorage.getItem('token')
        console.log('🔑 使用token:', token ? '已获取' : '未获取')
        
        // 调用后端API保存到数据库
        const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api'
        const fullUrl = `${apiUrl}/certificates`
        console.log('🌐 请求URL:', fullUrl)
        console.log('📦 请求数据:', {
          certificateId,
          title: formData.title,
          description: formData.description,
          icon: formData.icon.substring(0, 50) + '...',
          rarity: formData.rarity,
          isActive: true,
          conditions
        })
        
        const response = await fetch(fullUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({
            certificateId,
            title: formData.title,
            description: formData.description,
            icon: formData.icon,
            rarity: formData.rarity,
            isActive: true,
            conditions
          })
        })
        
        console.log('📡 数据库响应状态:', response.status)
        console.log('📡 响应头:', response.headers.get('content-type'))
        
        if (response.ok) {
          const contentType = response.headers.get('content-type')
          if (contentType && contentType.includes('application/json')) {
            const result = await response.json()
            console.log('✅ 证书已同步到数据库:', result)
            toast.success('证书已成功保存到数据库')
          } else {
            const text = await response.text()
            console.log('⚠️ 响应不是JSON格式:', text.substring(0, 200))
            toast.error('数据库保存失败: 服务器返回格式错误')
          }
        } else {
          const contentType = response.headers.get('content-type')
          if (contentType && contentType.includes('application/json')) {
            const errorData = await response.json()
            console.error('⚠️ 证书同步到数据库失败:', errorData)
            toast.error(`数据库保存失败: ${errorData.message}`)
          } else {
            const text = await response.text()
            console.error('⚠️ 错误响应不是JSON格式:', text.substring(0, 200))
            toast.error(`数据库保存失败: HTTP ${response.status}`)
          }
        }
      } catch (dbError: any) {
        console.error('❌ 同步证书到数据库失败:', dbError)
        toast.error(`数据库保存失败: ${dbError.message}`)
        // 不阻止用户操作，因为区块链创建已经成功
      }
      
      toast.success('证书创建成功！')
      setIsCreateModalOpen(false)
      resetForm()
      
      // 等待几秒钟让区块链确认，然后刷新证书列表
      console.log('⏳ 等待区块链确认...')
      setTimeout(() => {
        console.log(' 开始刷新证书列表...')
        fetchCertificates()
      }, 3000) // 等待3秒
      
      onRefresh?.()
    } catch (error: any) {
      console.error('❌ 创建证书失败:', error)
      toast.error(error.message || '创建证书失败')
    }
  }

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      icon: '',
      rarity: 'common',
      conditionTypes: ['projects_created'],
      targets: [1],
      descriptions: ['']
    })
    setPreviewImage('')
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const getRarityColor = (rarity: string) => {
    switch (rarity) {
      case 'common': return 'text-gray-600 bg-gray-100'
      case 'rare': return 'text-blue-600 bg-blue-100'
      case 'epic': return 'text-purple-600 bg-purple-100'
      case 'legendary': return 'text-yellow-600 bg-yellow-100'
      default: return 'text-gray-600 bg-gray-100'
    }
  }

  const getRarityText = (rarity: string) => {
    switch (rarity) {
      case 'common': return '普通'
      case 'rare': return '稀有'
      case 'epic': return '史诗'
      case 'legendary': return '传说'
      default: return '普通'
    }
  }

  const getRarityIcon = (rarity: string) => {
    switch (rarity) {
      case 'common': return '🥉'
      case 'rare': return '🥈'
      case 'epic': return '🥇'
      case 'legendary': return '👑'
      default: return '🥉'
    }
  }

  if (loading) {
    return (
      <div className="certificate-management-container">
        <div className="loading-container">
          <div className="circular-loader">
            {[...Array(12)].map((_, i) => (
              <div key={i} className="loader-dot"></div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="certificate-management-container">
      {/* 页面头部 */}
      <div className="certificate-page-header">
        <div className="header-left">
          <div className="page-title-section">
            <h1 className="page-title">
              <Award className="page-title-icon" />
              证书管理
            </h1>
            <p className="page-subtitle">管理用户成就证书和奖励系统</p>
          </div>
        </div>
        
        <div className="header-right">
          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="create-certificate-btn"
          >
            <Plus className="btn-icon" />
            创建证书
          </button>
        </div>
      </div>

      {/* 证书统计信息 */}
      <div className="certificate-stats">
        <div className="stat-card">
          <div className="stat-icon common">
            <span className="rarity-emoji">{getRarityIcon('common')}</span>
          </div>
          <div className="stat-content">
            <div className="stat-number">{certificates.filter(c => c.rarity === 'common').length}</div>
            <div className="stat-label">普通</div>
          </div>
        </div>
        
        <div className="stat-card">
          <div className="stat-icon rare">
            <span className="rarity-emoji">{getRarityIcon('rare')}</span>
          </div>
          <div className="stat-content">
            <div className="stat-number">{certificates.filter(c => c.rarity === 'rare').length}</div>
            <div className="stat-label">稀有</div>
          </div>
        </div>
        
        <div className="stat-card">
          <div className="stat-icon epic">
            <span className="rarity-emoji">{getRarityIcon('epic')}</span>
          </div>
          <div className="stat-content">
            <div className="stat-number">{certificates.filter(c => c.rarity === 'epic').length}</div>
            <div className="stat-label">史诗</div>
          </div>
        </div>
        
        <div className="stat-card">
          <div className="stat-icon legendary">
            <span className="rarity-emoji">{getRarityIcon('legendary')}</span>
          </div>
          <div className="stat-content">
            <div className="stat-number">{certificates.filter(c => c.rarity === 'legendary').length}</div>
            <div className="stat-label">传说</div>
          </div>
        </div>
      </div>

      {/* 证书列表 */}
      <div className="certificate-content">
        {certificates.length > 0 ? (
          <div className="certificates-grid">
              {certificates.map((certificate) => (
                <div key={certificate.id} className="certificate-card-hover">
                  {/* 证书图片背景 */}
                  <div className="certificate-image-container">
                          {certificate.icon ? (
                      <img 
                        src={certificate.icon} 
                        alt={certificate.title}
                        className="certificate-background-image"
                      />
                    ) : (
                      <div className="certificate-placeholder">
                        <Award className="h-16 w-16 text-gray-400" />
                      </div>
                    )}
                    
                    {/* 悬停时显示的信息覆盖层 */}
                    <div className="certificate-overlay">
                      <div className="certificate-overlay-content">
                        {/* 标题和稀有度 */}
                        <div className="certificate-overlay-header">
                          <h3 className="certificate-overlay-title">{certificate.title}</h3>
                          <div className={`rarity-badge ${certificate.rarity}`}>
                            <span className="rarity-emoji-badge">{getRarityIcon(certificate.rarity)}</span>
                            <div className="rarity-label">{getRarityText(certificate.rarity)}</div>
                          </div>
                        </div>
                        
                        {/* 描述 */}
                        <p className="certificate-overlay-description">
                          {certificate.description}
                        </p>
                        
                        {/* 获得条件 - 直接显示文本，不显示标题 */}
                        {certificate.conditions && certificate.conditions.length > 0 && (
                          <div className="certificate-overlay-conditions">
                            {certificate.conditions.map((condition, index) => (
                              <p key={index} className="certificate-overlay-description">
                                {condition.description}
                              </p>
                            ))}
                          </div>
                        )}
                        
                        {/* 状态显示 */}
                        <div className="certificate-overlay-actions">
                          <div className="status-badge-container">
                            <span className={`status-badge ${certificate.isActive ? 'active' : 'inactive'}`}>
                              {certificate.isActive ? '启用' : '禁用'}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                    </div>
              ))}
          </div>
        ) : (
          <div className="empty-state">
            <div className="empty-icon">
              <Award className="h-20 w-20" />
            </div>
            <h3 className="empty-title">暂无证书</h3>
            <p className="empty-description">还没有创建任何证书，点击上方按钮开始创建</p>
            <button
              onClick={() => setIsCreateModalOpen(true)}
              className="create-first-btn"
            >
              <Plus className="h-5 w-5" />
              创建第一个证书
            </button>
        </div>
      )}
      </div>

      {/* 创建证书模态框 */}
      {isCreateModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>创建新证书</h3>
                <button
                onClick={() => setIsCreateModalOpen(false)}
                className="close-button"
              >
                <X className="h-5 w-5" />
                </button>
            </div>

            <form onSubmit={handleSubmit} className="certificate-form">
              <div className="form-group">
                <label>证书标题</label>
                      <input
                        type="text"
                  name="title"
                        value={formData.title}
                  onChange={handleInputChange}
                  placeholder="输入证书标题"
                        required
                      />
                    </div>

              <div className="form-group">
                <label>证书描述</label>
                      <textarea
                  name="description"
                        value={formData.description}
                  onChange={handleInputChange}
                  placeholder="输入证书描述"
                  rows={3}
                  required
                      />
                    </div>

              <div className="form-group">
                <label>稀有度</label>
                      <select
                  name="rarity"
                        value={formData.rarity}
                  onChange={handleInputChange}
                >
                  <option value="common">普通</option>
                  <option value="rare">稀有</option>
                  <option value="epic">史诗</option>
                  <option value="legendary">传说</option>
                      </select>
                  </div>

              <div className="form-group">
                <label>证书图标</label>
                <div className="image-upload">
                  {previewImage ? (
                    <div className="image-preview">
                      <img src={previewImage} alt="预览" />
                            <button
                              type="button"
                        onClick={removeImage}
                        className="remove-image"
                            >
                        <X className="h-4 w-4" />
                            </button>
                          </div>
                  ) : (
                    <div className="upload-area" onClick={() => fileInputRef.current?.click()}>
                      <Upload className="h-8 w-8" />
                      <span>点击上传图标</span>
                      <span>支持 JPG、PNG 格式，最大 5MB</span>
                          </div>
                        )}
                          <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/*"
                    onChange={handleImageUpload}
                    style={{ display: 'none' }}
                  />
                  </div>
                </div>

              <div className="form-group">
                <label>获得条件</label>
                {formData.conditionTypes.map((type, index) => (
                  <div key={index} className="condition-row">
                    <select
                      value={type}
                      onChange={(e) => updateCondition(index, 'conditionTypes', e.target.value)}
                    >
                      <option value="projects_created">创建项目数</option>
                      <option value="donations_made">捐赠次数</option>
                      <option value="donation_amount">总捐赠金额</option>
                    </select>
                    <input
                      type="number"
                      value={formData.targets[index]}
                      onChange={(e) => updateCondition(index, 'targets', parseInt(e.target.value) || 0)}
                      placeholder="目标值"
                      min="1"
                    />
                    <button
                      type="button"
                      onClick={() => removeCondition(index)}
                      className="remove-condition"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ))}
                          <button
                            type="button"
                  onClick={addCondition}
                  className="add-condition"
                          >
                  <Plus className="h-4 w-4" />
                  添加条件
                          </button>
                </div>

              <div className="modal-actions">
                  <button
                    type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="cancel-button"
                  >
                    取消
                  </button>
                  <button
                    type="submit"
                  disabled={isUploading}
                  className="submit-button"
                  >
                  {isUploading ? '上传中...' : '创建证书'}
                  </button>
                </div>
              </form>
          </div>
        </div>
      )}
    </div>
  )
}
