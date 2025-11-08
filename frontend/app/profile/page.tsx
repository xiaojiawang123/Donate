'use client'

import { useState, useEffect } from 'react'
import { 
  User, 
  Settings, 
  Shield, 
  Wallet, 
  Activity, 
  CreditCard,
  Bell,
  Key,
  LogOut,
  Plus,
  FolderOpen,
  Coins,
  TrendingUp,
  Award,  // 添加证书图标
  Star,
  Crown,
  Zap
} from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import WalletConnect from '@/components/WalletConnect'
import WalletBalance from '@/components/WalletBalance'
import CreateCampaign from '@/components/CreateCampaign'
import UserProjects from '@/components/UserProjects'
import { api } from '@/lib/api'
import toast from 'react-hot-toast'
import './page.css'
import ActivityHistory from '@/components/ActivityHistory'
import TransactionHistory from '@/components/TransactionHistory'

interface UserProfile {
  id: string
  name: string
  email: string
  role: 'user' | 'admin'
  walletAddress?: string
  createdAt?: string
  lastLogin?: string
}

// 共享的 FundMeToken 合约 ABI
const FUND_ME_TOKEN_ABI = [
  "function name() view returns (string)",
  "function symbol() view returns (string)",
  "function totalSupply() view returns (uint256)",
  "function balanceOf(address owner) view returns (uint256)",
  "function allowance(address owner, address spender) view returns (uint256)",
  "function approve(address spender, uint256 amount) external returns (bool)",
  "function mint(uint256 amount) external",
  "event Transfer(address indexed from, address indexed to, uint256 value)",
  "event Approval(address indexed owner, address indexed spender, uint256 value)",
  "event Minted(address indexed to, uint256 amount)"
]

export default function ProfilePage() {
  const { user, logout } = useAuth()
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'profile' | 'security' | 'wallet' | 'activity' | 'create' | 'my-projects' | 'transactions' | 'my-certificates'>('profile')
  const [highestCertificateRarity, setHighestCertificateRarity] = useState<string>('common')

  // 根据证书级别返回对应的图标（与成就证书的级别徽章一致）
  const getCertificateIcon = (rarity: string) => {
    switch (rarity.toLowerCase()) {
      case 'legendary': return <span className="text-lg">👑</span>
      case 'epic': return <span className="text-lg">🥇</span>
      case 'rare': return <span className="text-lg">🥈</span>
      case 'common': return <span className="text-lg">🥉</span>
      default: return <span className="text-lg">🥉</span>
    }
  }

  useEffect(() => {
    fetchProfile()
    
    // 检查URL hash，如果是#my-projects，则切换到我的项目标签页
    if (window.location.hash === '#my-projects') {
      setActiveTab('my-projects')
    }
  }, [])

  const fetchProfile = async () => {
    try {
      setLoading(true)
      // 使用正确的API端点
      const response = await api.get('/auth/me')
      setProfile(response.data)
    } catch (error) {
      console.error('获取用户信息失败:', error)
      toast.error('获取用户信息失败')
    } finally {
      setLoading(false)
    }
  }

  const handleLogout = async () => {
    try {
      await logout()
      toast.success('退出登录成功')
    } catch (error) {
      console.error('退出登录失败:', error)
      toast.error('退出登录失败')
    }
  }

  if (loading) {
    return (
      <div className="profile-container">
        <div className="profile-content">
          <div className="loading-container">
            <div className="loading-spinner"></div>
            <p>正在加载个人信息...</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="profile-container">
      <div className="profile-content">
        {/* 侧边栏导航 */}
        <div className="profile-sidebar">
          <div className="profile-sidebar-header">
            <div className="profile-avatar-large">
              <User className="h-8 w-8 text-white" />
            </div>
            <div className="profile-user-info">
              <h2 className="profile-user-name">{profile?.name || user?.name}</h2>
              <p className="profile-user-email">{profile?.email || user?.email}</p>
              <span className="profile-user-role">
                {profile?.role === 'admin' ? '管理员' : '用户'}
              </span>
            </div>
          </div>

          <nav className="profile-nav">
            <button
              onClick={() => setActiveTab('profile')}
              className={`profile-nav-item ${activeTab === 'profile' ? 'active' : ''}`}
            >
              <User className="h-5 w-5" />
              <span>个人信息</span>
            </button>
            
            <button
              onClick={() => setActiveTab('security')}
              className={`profile-nav-item ${activeTab === 'security' ? 'active' : ''}`}
            >
              <Shield className="h-5 w-5" />
              <span>账户安全</span>
            </button>
            
            <button
              onClick={() => setActiveTab('wallet')}
              className={`profile-nav-item ${activeTab === 'wallet' ? 'active' : ''}`}
            >
              <Wallet className="h-5 w-5" />
              <span>钱包管理</span>
            </button>
            
            <button
              onClick={() => setActiveTab('create')}
              className={`profile-nav-item ${activeTab === 'create' ? 'active' : ''}`}
            >
              <Plus className="h-5 w-5" />
              <span>创建募捐</span>
            </button>
            
            <button
              onClick={() => setActiveTab('my-projects')}
              className={`profile-nav-item ${activeTab === 'my-projects' ? 'active' : ''}`}
            >
              <FolderOpen className="h-5 w-5" />
              <span>我的项目</span>
            </button>
            
            <button
              onClick={() => setActiveTab('activity')}
              className={`profile-nav-item ${activeTab === 'activity' ? 'active' : ''}`}
            >
              <Activity className="h-5 w-5" />
              <span>活动记录</span>
            </button>

            <button
              onClick={() => setActiveTab('transactions')}
              className={`profile-nav-item ${activeTab === 'transactions' ? 'active' : ''}`}
            >
              <TrendingUp className="h-5 w-5" />
              <span>资金流水</span>
            </button>

            <button
              onClick={() => setActiveTab('my-certificates')}
              className={`profile-nav-item ${activeTab === 'my-certificates' ? 'active' : ''}`}
            >
              {getCertificateIcon(highestCertificateRarity)}
              <span>我的证书</span>
            </button>
          </nav>

          <div className="profile-sidebar-footer">
            <button onClick={handleLogout} className="profile-logout-btn">
              <LogOut className="h-5 w-5" />
              <span>退出登录</span>
            </button>
          </div>
        </div>

        {/* 主内容区域 */}
        <div className="profile-main">
          <div className="profile-main-header">
            <h1 className="profile-main-title">
              {activeTab === 'profile' && '个人信息'}
              {activeTab === 'security' && '账户安全'}
              {activeTab === 'wallet' && '钱包管理'}
              {activeTab === 'create' && '创建募捐'}
              {activeTab === 'my-projects' && '我的项目'}
              {activeTab === 'activity' && '活动记录'}
              {activeTab === 'transactions' && '资金流水'}
              {activeTab === 'my-certificates' && '我的证书'}
            </h1>
            <p className="profile-main-subtitle">
              {activeTab === 'profile' && '管理您的个人信息和账户设置'}
              {activeTab === 'security' && '保护您的账户安全'}
              {activeTab === 'wallet' && '管理您的钱包连接和交易'}
              {activeTab === 'create' && '发起一个透明的区块链募捐活动'}
              {activeTab === 'my-projects' && '查看和管理您创建的募捐项目'}
              {activeTab === 'activity' && '查看您的账户活动记录'}
              {activeTab === 'transactions' && '查看您的资金使用情况'}
              {activeTab === 'my-certificates' && '查看您获得的成就证书'}
            </p>
          </div>

          <div className="profile-main-content">
            {activeTab === 'profile' && (
              <div className="profile-tab-content">
                <div className="profile-info-grid">
                  {/* 基本信息卡片 */}
                  <div className="profile-info-card">
                    <h3>基本信息</h3>
                    <div className="profile-info-list">
                      <div className="profile-info-item">
                        <label>用户名</label>
                        <span>{profile?.name || user?.name}</span>
                      </div>
                      <div className="profile-info-item">
                        <label>邮箱</label>
                        <span>{profile?.email || user?.email}</span>
                      </div>
                      <div className="profile-info-item">
                        <label>角色</label>
                        <span>{profile?.role === 'admin' ? '管理员' : '用户'}</span>
                      </div>
                      <div className="profile-info-item">
                        <label>钱包地址</label>
                        <span>{profile?.walletAddress || '未绑定'}</span>
                      </div>
                    </div>
                  </div>

                  {/* 钱包余额卡片 */}
                  <div className="profile-balance-card">
                    <WalletBalance walletAddress={profile?.walletAddress} />
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'security' && (
              <div className="profile-tab-content">
                <div className="profile-security-card">
                  <h3>安全设置</h3>
                  <div className="profile-security-items">
                    <div className="profile-security-item">
                      <div className="security-item-info">
                        <Key className="h-5 w-5 text-blue-500" />
                        <div>
                          <h4>修改密码</h4>
                          <p>定期更新密码以保护账户安全</p>
                        </div>
                      </div>
                      <button className="security-action-btn">修改</button>
                    </div>
                    
                    <div className="profile-security-item">
                      <div className="security-item-info">
                        <Bell className="h-5 w-5 text-green-500" />
                        <div>
                          <h4>通知设置</h4>
                          <p>管理账户相关的通知偏好</p>
                        </div>
                      </div>
                      <button className="security-action-btn">设置</button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'wallet' && (
              <div className="profile-tab-content">
                <div className="wallet-connect-section">
                  <WalletConnect />
                </div>
                {/* 添加代币铸造组件 */}
                <TokenMintSection walletAddress={profile?.walletAddress} />
                {/* 添加代币授权组件 */}
                <TokenApprovalSection walletAddress={profile?.walletAddress} />
              </div>
            )}

            {activeTab === 'create' && (
              <div className="profile-tab-content">
                <CreateCampaign />
              </div>
            )}

            {activeTab === 'my-projects' && (
              <div className="profile-tab-content">
                <UserProjects />
              </div>
            )}

            {activeTab === 'activity' && (
              <div className="profile-tab-content">
                <ActivityHistory />
              </div>
            )}

            {activeTab === 'transactions' && (
              <div className="profile-tab-content">
                <TransactionHistory />
              </div>
            )}

            {activeTab === 'my-certificates' && (
              <div className="profile-tab-content">
                <MyCertificates 
                  walletAddress={profile?.walletAddress} 
                  onRarityChange={setHighestCertificateRarity}
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

// 代币铸造组件
function TokenMintSection({ walletAddress }: { walletAddress?: string }) {
  const [tokenBalance, setTokenBalance] = useState('0')
  const [tokenInfo, setTokenInfo] = useState({ name: 'KindnessCoin', symbol: 'KNS', decimals: 18 })
  const [mintAmount, setMintAmount] = useState('')
  const [loading, setLoading] = useState(false)
  const [walletConnected, setWalletConnected] = useState(false)

  // 加载代币信息
  const loadTokenInfo = async () => {
    try {
      const tokenAddress = process.env.NEXT_PUBLIC_FUNDME_TOKEN_ADDRESS
      if (!tokenAddress) {
        console.error('代币合约地址未配置')
        return
      }

      if (!window.ethereum) {
        throw new Error('MetaMask not installed');
      }

      const { ethers } = await import('ethers')
      const provider = new ethers.BrowserProvider(window.ethereum as any)
      const tokenContract = new ethers.Contract(tokenAddress, FUND_ME_TOKEN_ABI, provider)
      
      const [name, symbol, totalSupply] = await Promise.all([
        tokenContract.name(),
        tokenContract.symbol(),
        tokenContract.totalSupply()
      ])
      
      setTokenInfo({ name, symbol, decimals: 18 })
      console.log('代币信息:', { name, symbol, totalSupply: ethers.formatEther(totalSupply) })
    } catch (error) {
      console.error('获取代币信息失败:', error)
    }
  }

  // 加载代币余额
  const loadTokenBalance = async (address: string) => {
    try {
      const tokenAddress = process.env.NEXT_PUBLIC_FUNDME_TOKEN_ADDRESS
      if (!tokenAddress) {
        console.error('代币合约地址未配置')
        return
      }

      if (!window.ethereum) {
        throw new Error('MetaMask not installed');
      }

      const { ethers } = await import('ethers')
      const provider = new ethers.BrowserProvider(window.ethereum as any)
      const tokenContract = new ethers.Contract(tokenAddress, FUND_ME_TOKEN_ABI, provider)
      
      const balance = await tokenContract.balanceOf(address)
      const formattedBalance = ethers.formatEther(balance)
      setTokenBalance(formattedBalance)
      
      console.log('用户代币余额:', formattedBalance, tokenInfo.symbol)
    } catch (error) {
      console.error('获取代币余额失败:', error)
    }
  }

  // 铸造代币
  const mintTokens = async () => {
    if (!mintAmount || parseFloat(mintAmount) <= 0) {
      toast.error('请输入有效的铸造数量')
      return
    }

    const tokenAddress = process.env.NEXT_PUBLIC_FUNDME_TOKEN_ADDRESS
    if (!tokenAddress) {
      toast.error('代币合约地址未配置')
      return
    }

    if (!window.ethereum) {
      toast.error('MetaMask not installed')
      return
    }

    const mintPromise = async () => {
      setLoading(true)
      
      const { ethers } = await import('ethers')
      const provider = new ethers.BrowserProvider(window.ethereum as any)
      const signer = await provider.getSigner()
      const tokenContract = new ethers.Contract(tokenAddress, FUND_ME_TOKEN_ABI, signer)
      
      const weiAmount = ethers.parseEther(mintAmount)
      const mintTx = await tokenContract.mint(weiAmount)
      await mintTx.wait()
      
      // 更新余额
      if (walletAddress) {
        await loadTokenBalance(walletAddress)
      }
      
      // 清空输入框
      setMintAmount('')
    }

    toast.promise(
      mintPromise(),
      {
        loading: '正在铸造代币...',
        success: `成功铸造 ${mintAmount} ${tokenInfo.symbol}`,
        error: (error: any) => {
          if (error.code === 'ACTION_REJECTED') {
            return '用户取消了交易'
          } else {
            return '铸造代币失败'
          }
        }
      }
    ).finally(() => {
      setLoading(false)
    })
  }

  // 检查钱包连接状态
  useEffect(() => {
    const checkWalletConnection = async () => {
      if (window.ethereum) {
        try {
          const accounts = await window.ethereum.request({ method: 'eth_accounts' })
          if (accounts.length > 0) {
            setWalletConnected(true)
            await loadTokenInfo()
            if (walletAddress) {
              await loadTokenBalance(walletAddress)
            }
          }
        } catch (error) {
          console.error('检查钱包连接失败:', error)
        }
      }
    }

    checkWalletConnection()
  }, [walletAddress])

  if (!walletConnected) {
    return (
      <div className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
        <div className="flex items-center mb-2">
          <Coins className="h-5 w-5 text-yellow-600 mr-2" />
          <span className="text-sm font-medium text-yellow-800">需要连接钱包</span>
        </div>
        <p className="text-sm text-yellow-700">
          请先连接钱包才能铸造代币
        </p>
      </div>
    )
  }

  return (
    <div className="mt-6 p-6 bg-white rounded-lg shadow-sm border">
      <div className="flex items-center mb-4">
        <Coins className="h-6 w-6 text-blue-600 mr-2" />
        <h3 className="text-lg font-semibold text-gray-900">代币铸造</h3>
      </div>
      
      {/* 代币余额显示 */}
      <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
        <div className="flex items-center justify-between">
          <span className="text-sm text-blue-700">当前 {tokenInfo.symbol} 余额:</span>
          <span className="text-lg font-semibold text-blue-800">
            {parseFloat(tokenBalance).toFixed(2)} {tokenInfo.symbol}
          </span>
        </div>
      </div>

      {/* 铸造表单 */}
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            铸造数量 ({tokenInfo.symbol})
          </label>
          <div className="flex space-x-2">
            <input
              type="number"
              value={mintAmount}
              onChange={(e) => setMintAmount(e.target.value)}
              placeholder="输入铸造数量"
              className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              min="1"
              step="1"
            />
            <button
              onClick={mintTokens}
              disabled={loading || !mintAmount}
              className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
            >
              {loading ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  铸造中...
                </>
              ) : (
                <>
                  <Coins className="h-4 w-4 mr-2" />
                  铸造代币
                </>
              )}
            </button>
          </div>
        </div>

        {/* 预设数量按钮 */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            快速选择
          </label>
          <div className="flex space-x-2">
            {[10, 50, 100, 500, 1000].map((amount) => (
              <button
                key={amount}
                onClick={() => setMintAmount(amount.toString())}
                className="px-3 py-1 text-sm border border-gray-300 rounded-md hover:bg-gray-50"
              >
                {amount}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 说明文字 */}
      <div className="mt-4 p-3 bg-gray-50 rounded-lg">
        <p className="text-xs text-gray-600">
          铸造的代币将直接添加到您的钱包地址中，可用于平台内的捐赠活动。
        </p>
      </div>
    </div>
  )
}

// 代币授权组件
function TokenApprovalSection({ walletAddress }: { walletAddress?: string }) {
  const [tokenBalance, setTokenBalance] = useState('0')
  const [currentAllowance, setCurrentAllowance] = useState('0')
  const [approvalAmount, setApprovalAmount] = useState('')
  const [loading, setLoading] = useState(false)
  const [walletConnected, setWalletConnected] = useState(false)

  // 加载代币余额和当前授权额度
  const loadTokenData = async (address: string) => {
    try {
      const tokenAddress = process.env.NEXT_PUBLIC_FUNDME_TOKEN_ADDRESS
      // 改为检查 DonationManager 的授权额度
      const donationManagerAddress = process.env.NEXT_PUBLIC_DONATION_MANAGER_ADDRESS
      
      if (!tokenAddress || !donationManagerAddress) {
        console.error('合约地址未配置')
        return
      }

      if (!window.ethereum) {
        throw new Error('MetaMask not installed');
      }

      const { ethers } = await import('ethers')
      const provider = new ethers.BrowserProvider(window.ethereum as any)
      const tokenContract = new ethers.Contract(tokenAddress, FUND_ME_TOKEN_ABI, provider)
      
      const [balance, allowance] = await Promise.all([
        tokenContract.balanceOf(address),
        // 改为检查授权给 DonationManager 的额度
        tokenContract.allowance(address, donationManagerAddress)
      ])
      
      setTokenBalance(ethers.formatEther(balance))
      setCurrentAllowance(ethers.formatEther(allowance))
      
      console.log('代币数据:', {
        balance: ethers.formatEther(balance),
        allowance: ethers.formatEther(allowance)
      })
    } catch (error) {
      console.error('获取代币数据失败:', error)
    }
  }

  // 设置代币授权
  const setTokenApproval = async () => {
    if (!approvalAmount || parseFloat(approvalAmount) < 0) {
      toast.error('请输入有效的授权金额')
      return
    }

    const tokenAddress = process.env.NEXT_PUBLIC_FUNDME_TOKEN_ADDRESS
    // 改为授权给 DonationManager 合约
    const donationManagerAddress = process.env.NEXT_PUBLIC_DONATION_MANAGER_ADDRESS
    
    if (!tokenAddress || !donationManagerAddress) {
      toast.error('合约地址未配置')
      return
    }

    if (!window.ethereum) {
      toast.error('MetaMask not installed')
      return
    }

    const approvalPromise = async () => {
      setLoading(true)
      
      const { ethers } = await import('ethers')
      const provider = new ethers.BrowserProvider(window.ethereum as any)
      const signer = await provider.getSigner()
      const tokenContract = new ethers.Contract(tokenAddress, FUND_ME_TOKEN_ABI, signer)
      
      const weiAmount = ethers.parseEther(approvalAmount)
      // 授权给 DonationManager 合约
      const approveTx = await tokenContract.approve(donationManagerAddress, weiAmount)
      await approveTx.wait()
      
      // 更新授权额度
      if (walletAddress) {
        await loadTokenData(walletAddress)
      }
      
      // 清空输入框
      setApprovalAmount('')
    }

    toast.promise(
      approvalPromise(),
      {
        loading: '正在设置代币授权...',
        success: `成功设置授权额度 ${approvalAmount} KNS`,
        error: (error: any) => {
          if (error.code === 'ACTION_REJECTED') {
            return '用户取消了授权操作'
          }
          return `授权失败: ${error.message}`
        }
      }
    ).finally(() => {
      setLoading(false)
    })
  }

  // 检查钱包连接状态
  useEffect(() => {
    const checkWalletConnection = async () => {
      if (window.ethereum) {
        try {
          const accounts = await window.ethereum.request({ method: 'eth_accounts' })
          if (accounts.length > 0) {
            setWalletConnected(true)
            if (walletAddress) {
              await loadTokenData(walletAddress)
            }
          }
        } catch (error) {
          console.error('检查钱包连接失败:', error)
        }
      }
    }

    checkWalletConnection()
  }, [walletAddress])

  if (!walletConnected) {
    return (
      <div className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
        <div className="flex items-center mb-2">
          <Shield className="h-5 w-5 text-yellow-600 mr-2" />
          <span className="text-sm font-medium text-yellow-800">需要连接钱包</span>
        </div>
        <p className="text-sm text-yellow-700">
          请先连接钱包才能设置代币授权
        </p>
      </div>
    )
  }

  return (
    <div className="mt-6 p-6 bg-white rounded-lg shadow-sm border">
      <div className="flex items-center mb-4">
        <Shield className="h-6 w-6 text-green-600 mr-2" />
        <h3 className="text-lg font-semibold text-gray-900">代币授权管理</h3>
      </div>
      
      {/* 当前状态显示 */}
      <div className="mb-6 space-y-4">
        <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <div className="flex items-center justify-between">
            <span className="text-sm text-blue-700">当前 KNS 余额:</span>
            <span className="text-lg font-semibold text-blue-800">
              {parseFloat(tokenBalance).toFixed(2)} KNS
            </span>
          </div>
        </div>
        
        <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
          <div className="flex items-center justify-between">
            <span className="text-sm text-green-700">当前授权额度:</span>
            <span className="text-lg font-semibold text-green-800">
              {parseFloat(currentAllowance).toFixed(2)} KNS
            </span>
          </div>
        </div>
      </div>

      {/* 授权设置表单 */}
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            设置授权额度 (KNS)
          </label>
          <div className="flex space-x-2">
            <input
              type="number"
              value={approvalAmount}
              onChange={(e) => setApprovalAmount(e.target.value)}
              placeholder="输入授权额度"
              className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
              min="0"
              step="0.01"
            />
            <button
              onClick={setTokenApproval}
              disabled={loading || !approvalAmount}
              className="px-6 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
            >
              {loading ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  设置中...
                </>
              ) : (
                <>
                  <Shield className="h-4 w-4 mr-2" />
                  设置授权
                </>
              )}
            </button>
          </div>
        </div>

        {/* 预设数量按钮 */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            快速选择
          </label>
          <div className="flex space-x-2">
            {[100, 500, 1000, 5000, 10000].map((amount) => (
              <button
                key={amount}
                onClick={() => setApprovalAmount(amount.toString())}
                className="px-3 py-1 text-sm border border-gray-300 rounded-md hover:bg-gray-50"
              >
                {amount}
              </button>
            ))}
            <button
              onClick={() => setApprovalAmount(tokenBalance)}
              className="px-3 py-1 text-sm border border-gray-300 rounded-md hover:bg-gray-50"
            >
              全部余额
            </button>
          </div>
        </div>
      </div>

      {/* 说明文字 */}
      <div className="mt-4 p-3 bg-gray-50 rounded-lg">
        <p className="text-xs text-gray-600">
          设置授权额度后，平台将能够代表您使用指定数量的代币进行捐赠。您可以随时修改授权额度。
        </p>
      </div>
    </div>
  )
}

// 修改 MyCertificates 组件
function MyCertificates({ walletAddress, onRarityChange }: { walletAddress?: string, onRarityChange?: (rarity: string) => void }) {
  const [certificates, setCertificates] = useState<any[]>([])
  const [allCertificates, setAllCertificates] = useState<any[]>([]) // 存储所有证书信息
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // 获取最高级别的证书
  const getHighestRarity = (certs: any[]) => {
    if (!certs || certs.length === 0) return 'common'
    
    const rarityOrder = { legendary: 4, epic: 3, rare: 2, common: 1 }
    let highest = 'common'
    let highestValue = 1
    
    certs.forEach(cert => {
      const rarity = cert.rarity?.toLowerCase() || 'common'
      const value = rarityOrder[rarity as keyof typeof rarityOrder] || 1
      if (value > highestValue) {
        highestValue = value
        highest = rarity
      }
    })
    
    return highest
  }

  useEffect(() => {
    if (walletAddress) {
      fetchUserCertificates()
    }
  }, [walletAddress])

  // 修改 MyCertificates 组件中的 fetchUserCertificates 函数
  const fetchUserCertificates = async () => {
    try {
      setLoading(true)
      setError('')
      
      // 导入合约函数
      const { getUserCertificates, getAllCertificates } = await import('@/lib/contract')
      
      // 并行获取用户证书和所有证书信息
      const [userCerts, allCerts] = await Promise.all([
        getUserCertificates(walletAddress!),
        getAllCertificates()
      ])
      
      console.log('用户证书原始数据:', userCerts)
      console.log('所有证书:', allCerts)
      
      // 合并数据：将用户证书与证书详细信息结合
      const enrichedCertificates = userCerts.map((userCert: any) => {
        const certInfo = allCerts.find((cert: any) => cert.id === Number(userCert.certificateId))
        
        console.log('处理证书:', {
          userCert,
          certInfo,
          claimedAt: userCert.claimedAt,
          claimedAtType: typeof userCert.claimedAt,
          tokenId: userCert.tokenId
        })
        
        return {
          ...userCert,
          title: certInfo?.title || '未知证书',
          description: certInfo?.description || '暂无描述',
          icon: certInfo?.icon || '',
          rarity: certInfo?.rarity || 'common',
          conditions: certInfo?.conditions || []
        }
      })
      
      console.log('合并后的证书数据:', enrichedCertificates)
      
      setCertificates(enrichedCertificates)
      
      // 通知父组件最高级别的证书
      if (onRarityChange) {
        const highestRarity = getHighestRarity(enrichedCertificates)
        onRarityChange(highestRarity)
      }
    } catch (error: any) {
      console.error('获取用户证书失败:', error)
      setError('获取证书失败，请稍后重试')
    } finally {
      setLoading(false)
    }
  }

  const getRarityInfo = (rarity: string) => {
    const rarityConfig = {
      common: { label: '普通', color: 'bg-gray-100 text-gray-800', icon: '🥉' },
      rare: { label: '稀有', color: 'bg-blue-100 text-blue-800', icon: '🥈' },
      epic: { label: '史诗', color: 'bg-purple-100 text-purple-800', icon: '🥇' },
      legendary: { label: '传说', color: 'bg-yellow-100 text-yellow-800', icon: '👑' }
    }
    return rarityConfig[rarity as keyof typeof rarityConfig] || rarityConfig.common
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">正在加载您的证书...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <div className="text-red-500 mb-4">
          <Award className="h-12 w-12 mx-auto mb-2" />
          <p>{error}</p>
        </div>
        <button 
          onClick={fetchUserCertificates}
          className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
        >
          重新加载
        </button>
      </div>
    )
  }

  if (!walletAddress) {
    return (
      <div className="text-center py-12">
        <div className="text-gray-500 mb-4">
          <Award className="h-12 w-12 mx-auto mb-2" />
          <p>请先连接钱包以查看您的证书</p>
        </div>
      </div>
    )
  }

  if (certificates.length === 0) {
    return (
      <div className="text-center py-12">
        <div className="text-gray-500 mb-4">
          <Award className="h-12 w-12 mx-auto mb-2" />
          <h3 className="text-lg font-medium mb-2">暂无证书</h3>
          <p className="text-gray-600 mb-4">您还没有获得任何成就证书</p>
          <p className="text-sm text-gray-500">
            参与平台活动，完成捐赠任务，即可获得专属证书！
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* 证书统计 */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <div className="bg-white p-4 rounded-lg shadow-sm border">
          <div className="flex items-center">
            <Award className="h-8 w-8 text-blue-600 mr-3" />
            <div>
              <p className="text-sm text-gray-600">总证书数</p>
              <p className="text-2xl font-bold text-gray-900">{certificates.length}</p>
            </div>
          </div>
        </div>
        
        <div className="bg-white p-4 rounded-lg shadow-sm border">
          <div className="flex items-center">
            <span className="text-2xl mr-3">👑</span>
            <div>
              <p className="text-sm text-gray-600">传说级</p>
              <p className="text-2xl font-bold text-yellow-600">
                {certificates.filter(c => c.rarity === 'legendary').length}
              </p>
            </div>
          </div>
        </div>
        
        <div className="bg-white p-4 rounded-lg shadow-sm border">
          <div className="flex items-center">
            <span className="text-2xl mr-3">🥇</span>
            <div>
              <p className="text-sm text-gray-600">史诗级</p>
              <p className="text-2xl font-bold text-purple-600">
                {certificates.filter(c => c.rarity === 'epic').length}
              </p>
            </div>
          </div>
        </div>
        
        <div className="bg-white p-4 rounded-lg shadow-sm border">
          <div className="flex items-center">
            <span className="text-2xl mr-3">🥈</span>
            <div>
              <p className="text-sm text-gray-600">稀有级</p>
              <p className="text-2xl font-bold text-blue-600">
                {certificates.filter(c => c.rarity === 'rare').length}
              </p>
            </div>
          </div>
        </div>
        
        <div className="bg-white p-4 rounded-lg shadow-sm border">
          <div className="flex items-center">
            <span className="text-2xl mr-3">🥉</span>
            <div>
              <p className="text-sm text-gray-600">普通级</p>
              <p className="text-2xl font-bold text-gray-600">
                {certificates.filter(c => c.rarity === 'common').length}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 证书列表 */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {certificates.map((certificate) => {
          const rarityInfo = getRarityInfo(certificate.rarity)
          
          return (
            <div key={certificate._id} className="bg-white rounded-lg shadow-sm border overflow-hidden hover:shadow-md transition-shadow">
              {/* 证书头部 */}
              <div className="p-4 border-b">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center">
                    <span className="text-2xl mr-2">{rarityInfo.icon}</span>
                    <span className={`px-2 py-1 text-xs font-medium rounded-full ${rarityInfo.color}`}>
                      {rarityInfo.label}
                    </span>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-gray-500">Token ID</p>
                    <p className="text-sm font-mono">
                      {certificate.tokenId || 'N/A'}
                    </p>
                  </div>
                </div>
                
                <h3 className="text-lg font-semibold text-gray-900 mb-1">
                  {certificate.title}
                </h3>
                
                <p className="text-sm text-gray-600 line-clamp-2">
                  {certificate.description}
                </p>
              </div>

              {/* 证书图标 */}
              <div className="p-4 text-center">
                {certificate.icon ? (
                  <img 
                    src={certificate.icon} 
                    alt={certificate.title}
                    className="w-16 h-16 mx-auto rounded-lg object-cover"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none'
                      const nextElement = e.currentTarget.nextElementSibling as HTMLElement
                      if (nextElement) {
                        nextElement.style.display = 'flex'
                      }
                    }}
                  />
                ) : null}
                <div 
                  className="w-16 h-16 mx-auto rounded-lg bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center text-white text-2xl"
                  style={{ display: certificate.icon ? 'none' : 'flex' }}
                >
                  🎖️
                </div>
              </div>

              {/* 证书信息 */}
              <div className="p-4 bg-gray-50">
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">获得时间:</span>
                    <span className="text-gray-900">
                      {certificate.claimedAt && certificate.claimedAt > 0 
                        ? new Date(certificate.claimedAt * 1000).toLocaleString('zh-CN', {
                            year: 'numeric',
                            month: '2-digit',
                            day: '2-digit',
                            hour: '2-digit',
                            minute: '2-digit',
                            second: '2-digit',
                            hour12: false
                          })
                        : '未知时间'
                      }
                    </span>
                  </div>
                  
                  {certificate.conditions && certificate.conditions.length > 0 && (
                    <div>
                      <p className="text-sm text-gray-600 mb-1">达成条件:</p>
                      <div className="space-y-1">
                        {certificate.conditions.map((condition: any, index: number) => (
                          <div key={index} className="text-xs text-gray-700 bg-white px-2 py-1 rounded">
                            {condition.description}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* 证书状态 */}
              <div className="p-4 border-t bg-green-50">
                <div className="flex items-center justify-center">
                  <div className="flex items-center text-green-600">
                    <div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
                    <span className="text-sm font-medium">已获得</span>
                  </div>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
