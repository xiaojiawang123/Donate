import { useState, useEffect } from 'react'
import { CheckCircle, Award, Star, Crown, Zap, Sparkles, Heart, DollarSign, Users, Loader2 } from 'lucide-react'
import { getAllCertificates, getUserCertificates, mintCertificate, getUserStats, checkCertificateEligibility, userHasCertificate } from '@/lib/contract'
import { useAuth } from '@/contexts/AuthContext'
import './Achievements.css'
import { ethers } from 'ethers'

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

interface UserCertificate {
  certificateId: number
  tokenId: number
  mintedAt: number
}

interface UserStats {
  projectCount: number
  donationCount: number
  totalDonated: number
  projectsSupported: number
}

export default function Achievements() {
  const { user } = useAuth()
  const [certificates, setCertificates] = useState<Certificate[]>([])
  const [filteredCertificates, setFilteredCertificates] = useState<Certificate[]>([])
  const [stats, setStats] = useState<UserStats>({
    projectCount: 0,
    donationCount: 0,
    totalDonated: 0,
    projectsSupported: 0
  })
  const [loading, setLoading] = useState(true)
  const [minting, setMinting] = useState<number | null>(null)
  const [certificateProgress, setCertificateProgress] = useState<{[key: number]: {eligible: boolean, progress: number[]}}>({})
  const [userHasCertMap, setUserHasCertMap] = useState<{[key: number]: boolean}>({})
  
  // 添加搜索和筛选状态
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedRarity, setSelectedRarity] = useState<string>('all')

  useEffect(() => {
    if (user?.walletAddress) {
    fetchCertificates()
    }
  }, [user?.walletAddress])

  // 添加筛选逻辑
  useEffect(() => {
    let filtered = certificates

    // 按稀有度筛选
    if (selectedRarity !== 'all') {
      filtered = filtered.filter(cert => cert.rarity === selectedRarity)
    }

    // 按搜索词筛选
    if (searchTerm) {
      filtered = filtered.filter(cert => 
        cert.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        cert.description.toLowerCase().includes(searchTerm.toLowerCase())
      )
    }

    setFilteredCertificates(filtered)
  }, [certificates, selectedRarity, searchTerm])

  const fetchCertificates = async () => {
    if (!user?.walletAddress) return
    
    try {
      setLoading(true)
      const [allCerts, userStats] = await Promise.all([
        getAllCertificates(),
        getUserStats(user.walletAddress)
      ])
      
      setCertificates(allCerts)
      setStats(userStats)
      
      // 获取每个证书的实时进度和拥有状态
      const progressData: {[key: number]: {eligible: boolean, progress: number[]}} = {}
      const hasCertData: {[key: number]: boolean} = {}
      
      for (const cert of allCerts) {
        const [progressResult, hasCert] = await Promise.all([
          checkCertificateEligibility(user.walletAddress, cert.id),
          userHasCertificate(user.walletAddress, cert.id)
        ])
        
        progressData[cert.id] = progressResult
        hasCertData[cert.id] = hasCert
      }
      
      setCertificateProgress(progressData)
      setUserHasCertMap(hasCertData)
    } catch (error) {
      console.error('获取证书失败:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleMintCertificate = async (certificateId: number) => {
    if (!user?.walletAddress) return
    
    try {
      setMinting(certificateId)
      await mintCertificate(certificateId)
      
      // 重新获取证书状态，不需要重新获取用户证书列表
      await fetchCertificates()
    } catch (error: any) {
      console.error('铸造证书失败:', error)
    } finally {
      setMinting(null)
    }
  }

  // 移除 userHasCertificate 函数，因为不再需要检查用户证书列表

  const getRarityColor = (rarity: string) => {
    // 添加空值检查
    if (!rarity) return '#6B7280' // 默认颜色
    
    switch (rarity.toLowerCase()) {
      case 'common': return '#6B7280'
      case 'rare': return '#3B82F6'
      case 'epic': return '#8B5CF6'
      case 'legendary': return '#F59E0B'
      default: return '#6B7280'
    }
  }

  const getRarityIcon = (rarity: string) => {
    // 添加空值检查
    if (!rarity) return <Star className="w-4 h-4" />
    
    switch (rarity.toLowerCase()) {
      case 'common': return <Star className="w-4 h-4" />
      case 'rare': return <Award className="w-4 h-4" />
      case 'epic': return <Crown className="w-4 h-4" />
      case 'legendary': return <Zap className="w-4 h-4" />
      default: return <Star className="w-4 h-4" />
    }
  }

  const getRarityText = (rarity: string) => {
    switch (rarity.toLowerCase()) {
      case 'common': return '普通'
      case 'rare': return '稀有'
      case 'epic': return '史诗'
      case 'legendary': return '传说'
      default: return '普通'
    }
  }

  const getProgressInfo = (certificateId: number) => {
    const cert = certificates.find(c => c.id === certificateId)
    if (!cert || !cert.conditions || cert.conditions.length === 0) {
      return { current: 0, target: 0, percentage: 0, conditionText: '' }
    }

    const condition = cert.conditions[0]
    const progressData = certificateProgress[certificateId] // 使用合约返回的实时进度
    
    
    let current = 0
    let conditionText = ''

    // 使用合约返回的实时进度数据
    if (progressData && progressData.progress.length > 0) {
      current = progressData.progress[0] // 第一个条件的进度
    }

    // 设置显示文本和处理逻辑
    switch (condition.type) {
      case 'projects_created':
        conditionText = '创建项目'
        break
      case 'donations_made':
        conditionText = '捐赠次数'
        break
      case 'donation_amount':
      case 'total_donated': // 添加对 total_donated 的支持
        // 安全地转换Wei到KNS，避免溢出
        try {
          const currentWei = BigInt(current || 0)
          const currentKNS = Number(ethers.formatEther(currentWei.toString()))
          current = currentKNS
        } catch (error) {
          console.error('转换捐赠金额失败:', error)
          current = 0
        }
        conditionText = '捐赠金额(KNS)'
        break
      case 'projects_supported':
        conditionText = '支持项目'
        break
      default:
        conditionText = condition.type
    }

    const target = condition.target
    const percentage = target > 0 ? Math.min(Math.round((current / target) * 100), 100) : 0


    return { current, target, percentage, conditionText }
  }

  const getConditionProgress = (condition: any, userStats: UserStats) => {
    switch (condition.type) {
      case 'projects_created':
        return userStats.projectCount || 0
      case 'donations_made':
        return userStats.donationCount || 0
      case 'total_donated':
        return Number(ethers.formatEther(userStats.totalDonated || 0))
      case 'projects_supported':
        return userStats.projectsSupported || 0
      default:
        return 0
    }
  }

  if (loading) {
    return (
      <div className="achievements-container loading-container">
        <div className="loading-spinner">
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
    <div className="achievements-container">
      <div className="achievements-header">
        <h1>我的成就</h1>
        <p>通过参与捐赠活动获得专属NFT证书</p>
      </div>

      {/* 用户统计 */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon">
            <Award className="w-6 h-6" />
          </div>
          <div className="stat-content">
            <h3>创建项目</h3>
            <p className="stat-number">{Number(stats.projectCount || 0)}</p>
          </div>
        </div>
        
        <div className="stat-card">
          <div className="stat-icon">
            <Heart className="w-6 h-6" />
          </div>
          <div className="stat-content">
            <h3>捐赠次数</h3>
            <p className="stat-number">{Number(stats.donationCount || 0)}</p>
          </div>
        </div>
        
        <div className="stat-card">
          <div className="stat-icon">
            <DollarSign className="w-6 h-6" />
          </div>
          <div className="stat-content">
            <h3>总捐赠金额</h3>
            <p className="stat-number">
              {(() => {
                try {
                  const totalWei = BigInt(stats.totalDonated || 0)
                  return Number(ethers.formatEther(totalWei.toString())).toFixed(2)
                } catch (error) {
                  console.error('转换总捐赠金额失败:', error)
                  return '0.00'
                }
              })()} KNS
            </p>
          </div>
        </div>
        
        <div className="stat-card">
          <div className="stat-icon">
            <Users className="w-6 h-6" />
          </div>
          <div className="stat-content">
            <h3>支持项目</h3>
            <p className="stat-number">{Number(stats.projectsSupported || 0)}</p>
          </div>
        </div>
      </div>

      {/* 搜索和筛选区域 */}
      <div className="search-filter-section">
        <div className="search-filter-container">
          {/* 搜索框 */}
          <div className="search-box">
            <input
              type="text"
              placeholder="搜索证书名称或描述..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="search-input"
            />
          </div>

          {/* 稀有度筛选 */}
          <div className="rarity-filter">
            <button
              className={`rarity-btn ${selectedRarity === 'all' ? 'active' : ''}`}
              onClick={() => setSelectedRarity('all')}
            >
              全部
            </button>
            <button
              className={`rarity-btn ${selectedRarity === 'common' ? 'active' : ''}`}
              onClick={() => setSelectedRarity('common')}
            >
              <span className="rarity-icon">🥉</span>
              普通
            </button>
            <button
              className={`rarity-btn ${selectedRarity === 'rare' ? 'active' : ''}`}
              onClick={() => setSelectedRarity('rare')}
            >
              <span className="rarity-icon">🥈</span>
              稀有
            </button>
            <button
              className={`rarity-btn ${selectedRarity === 'epic' ? 'active' : ''}`}
              onClick={() => setSelectedRarity('epic')}
            >
              <span className="rarity-icon">🥇</span>
              史诗
            </button>
            <button
              className={`rarity-btn ${selectedRarity === 'legendary' ? 'active' : ''}`}
              onClick={() => setSelectedRarity('legendary')}
            >
              <span className="rarity-icon">👑</span>
              传说
            </button>
          </div>
        </div>

        {/* 筛选结果统计 */}
        <div className="filter-results">
          <p>显示 {filteredCertificates.length} 个证书</p>
        </div>
                </div>
                
      {/* 证书列表 */}
      <div className="certificates-section">
        <h2>证书列表</h2>
        <div className="certificates-grid">
          {filteredCertificates.map((cert) => {
            const hasCertificate = userHasCertMap[cert.id] || false;
            const isEligible = certificateProgress[cert.id]?.eligible || false;
            const canMint = !hasCertificate && cert.isActive && isEligible;
            
            return (
              <div key={cert.id} className="certificate-card-hover">
                {/* 证书背景图片 */}
                <div className="certificate-image-container">
                  {cert.icon ? (
                    <img 
                      src={cert.icon} 
                      alt={cert.title}
                      className="certificate-background-image"
                    />
                  ) : (
                    <div className="certificate-placeholder">
                      <Award className="h-16 w-16 text-white" />
                    </div>
                  )}
                  
                  {/* 悬停时显示的详细信息 */}
                  <div className="certificate-overlay">
                    <div className="certificate-overlay-content">
                      <div className="certificate-overlay-header">
                        <h3 className="certificate-overlay-title">{cert.title}</h3>
                        <div className={`rarity-badge ${cert.rarity || 'common'}`}>
                          <span className="rarity-emoji-icon">
                            {(() => {
                              const rarity = (cert.rarity || 'common').toLowerCase()
                              switch (rarity) {
                                case 'common': return '🥉'
                                case 'rare': return '🥈'
                                case 'epic': return '🥇'
                                case 'legendary': return '👑'
                                default: return '🥉'
                              }
                            })()}
                          </span>
                          <span>{getRarityText(cert.rarity || 'common')}</span>
                        </div>
              </div>

                      {/* 添加证书描述 */}
                      <div className="certificate-description">
                        <p className="certificate-description-text">{cert.description}</p>
                    </div>
                    
                    {/* 进度条 */}
                      {!hasCertificate && (
                        <div className="certificate-progress-section">
                          <div className="certificate-progress-info">
                            <span className="certificate-progress-label">进度</span>
                            <span className="certificate-progress-percentage">
                              {getProgressInfo(cert.id).current}/{getProgressInfo(cert.id).target}
                            </span>
                          </div>
                          <div className="certificate-progress-bar">
                            <div 
                              className="certificate-progress-fill"
                              style={{ width: `${getProgressInfo(cert.id).percentage}%` }}
                      ></div>
                    </div>
                        </div>
                      )}
                      
                      {/* 操作按钮 */}
                      <div className="certificate-overlay-actions">
                        {hasCertificate ? (
                          <div className="certificate-owned">
                            <CheckCircle className="w-4 h-4 text-green-500" />
                            <span>已获得</span>
                    </div>
                        ) : canMint ? (
                      <button
                      className="mint-button"
                            onClick={() => handleMintCertificate(cert.id)}
                            disabled={minting === cert.id}
                          >
                            {minting === cert.id ? (
                              <>
                                <Loader2 className="h-4 w-4 animate-spin" />
                                铸造中...
                              </>
                            ) : (
                              <>
                                <Sparkles className="w-4 h-4" />
                                铸造NFT
                              </>
                            )}
                      </button>
                        ) : (
                          <div className="certificate-locked">
                            <span>条件未满足</span>
                  </div>
                )}
              </div>
            </div>
                  </div>
                </div>
              </div>
            );
        })}
        </div>
      </div>
    </div>
  )
}

