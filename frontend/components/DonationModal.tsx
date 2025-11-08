'use client'

import { useState, useEffect } from 'react'
import { X, Coins, Heart, AlertCircle, Wallet } from 'lucide-react'
import { api } from '@/lib/api'
import { useAuth } from '@/contexts/AuthContext'
import { 
  getTokenBalance,
  getTokenInfo
} from '@/lib/contract'
import { ethers } from 'ethers'
import toast from 'react-hot-toast'

interface Project {
  _id: string
  id: string
  title: string
  description: string
  imageUrl: string
  targetAmount: number
  currentAmount: number
  donors?: number
  deadline: string
  category: string
  createdAt?: string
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
  }
}

interface DonationModalProps {
  project: Project
  onClose: () => void
  onSuccess: () => void
}

export default function DonationModal({ project, onClose, onSuccess }: DonationModalProps) {
  const { user, connectWallet } = useAuth()
  const [amount, setAmount] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const [walletConnected, setWalletConnected] = useState(false)
  const [walletAddress, setWalletAddress] = useState('')
  const [tokenBalance, setTokenBalance] = useState('0')
  const [tokenInfo, setTokenInfo] = useState({ name: 'KNS Token', symbol: 'KNS', decimals: 18 })
  const [isCheckingWallet, setIsCheckingWallet] = useState(true)

  const presetAmounts = [10, 20, 50, 100, 150] 

  // 直接调用 DonationManager 合约的 donateTokens 方法
  const donateTokensDirect = async (campaignId: number, amount: string) => {
    const { ethers } = await import('ethers');
    
    if (!window.ethereum) {
      throw new Error('MetaMask not installed');
    }
    
    const provider = new ethers.BrowserProvider(window.ethereum as any);
    const signer = await provider.getSigner();
    
    const donationManagerAddress = process.env.NEXT_PUBLIC_DONATION_MANAGER_ADDRESS;
    if (!donationManagerAddress) {
      throw new Error('DonationManager contract address not configured');
    }
    
    const donationManagerABI = [
      "function donateTokens(uint256 _campaignId, uint256 _amount) external"
    ];
    
    const contract = new ethers.Contract(donationManagerAddress, donationManagerABI, signer);
    const tx = await contract.donateTokens(campaignId, ethers.parseEther(amount));
    return await tx.wait();
  };

  // 获取用户授权给 DonationManager 合约的额度
  const getTokenAllowanceForDonationManager = async (userAddress: string) => {
    const { ethers } = await import('ethers');
    
    if (!window.ethereum) {
      throw new Error('MetaMask not installed');
    }
    
    const provider = new ethers.BrowserProvider(window.ethereum as any);
    
    const tokenAddress = process.env.NEXT_PUBLIC_FUNDME_TOKEN_ADDRESS;
    const donationManagerAddress = process.env.NEXT_PUBLIC_DONATION_MANAGER_ADDRESS;
    
    if (!tokenAddress || !donationManagerAddress) {
      throw new Error('Contract addresses not configured');
    }
    
    const tokenABI = [
      "function allowance(address owner, address spender) view returns (uint256)"
    ];
    
    const tokenContract = new ethers.Contract(tokenAddress, tokenABI, provider);
    return await tokenContract.allowance(userAddress, donationManagerAddress);
  };

  // 自动检测钱包连接状态
  useEffect(() => {
    const checkWalletStatus = async () => {
      try {
        setIsCheckingWallet(true)
        
        if (user?.walletAddress) {
            setWalletAddress(user.walletAddress)
            setWalletConnected(true)
            await loadTokenInfo()
            await loadTokenBalance(user.walletAddress)
        } else {
          setWalletConnected(false)
        }
      } catch (error) {
        console.error('检查钱包状态失败:', error)
        setWalletConnected(false)
      } finally {
        setIsCheckingWallet(false)
      }
    }

    checkWalletStatus()
  }, [user])

  // 手动连接钱包
  const handleConnectWallet = async () => {
    try {
      const connected = await connectWallet()
      if (connected) {
        setWalletAddress(user?.walletAddress || '')
        setWalletConnected(true)
        await loadTokenInfo()
        await loadTokenBalance(user?.walletAddress || '')
        toast.success('钱包连接成功')
      } else {
        toast.error('请安装MetaMask并连接钱包')
      }
    } catch (error) {
      console.error('连接钱包失败:', error)
      toast.error('连接钱包失败')
    }
  }

  // 加载代币信息
  const loadTokenInfo = async () => {
    try {
      const tokenInfo = await getTokenInfo()
     
      setTokenInfo({
        name: tokenInfo[0],
        symbol: tokenInfo[1], 
        decimals: 18
      })
    } catch (error) {
      console.error('获取代币信息失败:', error)
      // 如果获取失败，使用正确的默认值
      setTokenInfo({ name: 'KNS Token', symbol: 'KNS', decimals: 18 })
    }
  }

  // 加载用户代币余额
  const loadTokenBalance = async (address: string) => {
    try {
      const balance = await getTokenBalance(address)
      setTokenBalance(ethers.formatEther(balance))
    } catch (error) {
      console.error('获取代币余额失败:', error)
    }
  }

  // 修改 handleSubmit 函数，直接调用 DonationManager
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    const donationAmount = parseFloat(amount)
    if (!donationAmount || donationAmount <= 0) {
      toast.error('请输入有效的捐赠金额')
      return
    }

    if (!walletConnected) {
      toast.error('请先连接钱包')
      return
    }

    const userBalance = parseFloat(tokenBalance)
    if (userBalance < donationAmount) {
      toast.error(`代币余额不足，当前余额: ${userBalance} ${tokenInfo.symbol}`)
      return
    }

    setLoading(true)

    try {
      const campaignId = project.blockchainData?.campaignId
      
      if (!campaignId) {
        toast.error('此项目不是通过区块链创建的，无法进行代币捐赠')
        return
      }

      // 确保 campaignId 是数字类型
      const numericCampaignId = Number(campaignId)
     

      // 检查授权额度（授权给 DonationManager 合约）
      const allowance = await getTokenAllowanceForDonationManager(walletAddress)
      const requiredAmount = ethers.parseEther(amount)
      
      
      if (allowance < requiredAmount) {
        // 授权不足，提示用户去个人中心授权
        toast.error('代币授权不足，请先在个人中心进行代币授权给 DonationManager 合约')
        return
      }
      
      // 直接调用 DonationManager 合约进行代币捐赠
      toast.success('交易已提交，等待确认...')
      const receipt = await donateTokensDirect(numericCampaignId, amount)
      
      if (receipt.status === 1) {
        toast.success('代币捐赠成功！感谢您的爱心捐助')
        
        // 更新代币余额
        await loadTokenBalance(walletAddress)
        
        // 同时保存到后端数据库
        try {
          await api.post('/donations', {
            projectId: project.id,
            amount: donationAmount,
            message: message.trim() || undefined,  // 可选，有就发送，没有就不发送
            walletAddress: walletAddress,  // 新增：发送钱包地址
            transactionHash: receipt.hash,
            campaignId: numericCampaignId,
            tokenType: tokenInfo.symbol
          })
        } catch (backendError) {
          console.warn('后端保存失败，但区块链交易成功:', backendError)
        }
        
        onSuccess()
        onClose()
      } else {
        toast.error('交易失败')
      }
    } catch (error: any) {
      console.error('捐赠失败:', error)
      
      if (error.code === 'ACTION_REJECTED') {
        toast.error('用户取消了交易')
      } else if (error.message?.includes('insufficient funds')) {
        toast.error('代币余额不足')
      } else if (error.message?.includes('Campaign not approved')) {
        toast.error('项目尚未通过审批')
      } else if (error.message?.includes('Campaign has ended')) {
        toast.error('项目已结束')
      } else if (error.message?.includes('Campaign is paused')) {
        toast.error('项目已暂停')
      } else if (error.message?.includes('Insufficient allowance')) {
        toast.error('代币授权不足，请先在个人中心进行代币授权给 DonationManager 合约')
      } else if (error.message?.includes('Insufficient balance')) {
        toast.error('代币余额不足')
      } else {
        toast.error('捐赠失败，请重试')
      }
    } finally {
      setLoading(false)
    }
  }

  const progress = (project.currentAmount / project.targetAmount) * 100

  if (isCheckingWallet) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-lg max-w-md w-full">
          <div className="flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mr-3"></div>
            <span className="text-gray-600">正在检查钱包连接状态...</span>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-md w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          {/* 头部 */}
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-gray-900">代币捐赠</h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600"
            >
              <X className="h-6 w-6" />
            </button>
          </div>

          {/* 钱包连接状态 */}
          {!walletConnected ? (
            <div className="mb-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
              <div className="flex items-center mb-2">
                <AlertCircle className="h-5 w-5 text-yellow-600 mr-2" />
                <span className="text-sm font-medium text-yellow-800">需要连接钱包</span>
              </div>
              <p className="text-sm text-yellow-700 mb-3">
                捐赠需要使用MetaMask钱包进行代币转账
              </p>
              <button
                onClick={handleConnectWallet}
                className="w-full bg-yellow-600 text-white py-2 px-4 rounded-lg hover:bg-yellow-700 transition-colors"
              >
                连接MetaMask钱包
              </button>
            </div>
          ) : (
            <div className="mb-6 p-3 bg-green-50 border border-green-200 rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-green-800">钱包已连接</span>
                <span className="text-xs text-green-600 font-mono">
                  {walletAddress.slice(0, 6)}...{walletAddress.slice(-4)}
                </span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-green-700">代币余额:</span>
                <span className="font-semibold text-green-800">
                  {parseFloat(tokenBalance).toFixed(2)} {tokenInfo.symbol}
                </span>
              </div>
            </div>
          )}

          {/* 项目信息 */}
          <div className="mb-6">
            <h3 className="font-semibold text-gray-900 mb-2">{project.title}</h3>
            <div className="space-y-2 text-sm text-gray-600">
              <div className="flex justify-between">
                <span>目标金额</span>
                <span>{project.targetAmount} {tokenInfo.symbol}</span>
              </div>
              <div className="flex justify-between">
                <span>已筹集</span>
                <span className="text-primary-600">{project.currentAmount} {tokenInfo.symbol}</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className="bg-primary-600 h-2 rounded-full"
                  style={{ width: `${Math.min(progress, 100)}%` }}
                ></div>
              </div>
              <div className="text-center text-xs text-gray-500">
                {progress.toFixed(1)}% 完成
              </div>
            </div>
          </div>

          {/* 捐赠表单 */}
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* 金额选择 */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-3">
                选择捐赠金额 ({tokenInfo.symbol})
              </label>
              <div className="grid grid-cols-3 gap-2 mb-3">
                {presetAmounts.map((presetAmount) => (
                  <button
                    key={presetAmount}
                    type="button"
                    onClick={() => setAmount(presetAmount.toString())}
                    className={`py-2 px-3 rounded-lg border text-sm font-medium transition-colors ${
                      amount === presetAmount.toString()
                        ? 'border-primary-600 bg-primary-50 text-primary-600'
                        : 'border-gray-300 text-gray-700 hover:border-gray-400'
                    }`}
                  >
                    {presetAmount}
                  </button>
                ))}
              </div>
              <div className="relative">
                <Coins className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
                <input
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder={`输入自定义金额 (${tokenInfo.symbol})`}
                  className="input-field pl-10"
                  min="1"
                  step="1"
                />
              </div>
            </div>

            {/* 留言 */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                留言（可选）
              </label>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="写下您的祝福或留言..."
                className="input-field resize-none"
                rows={3}
                maxLength={200}
              />
              <div className="text-xs text-gray-500 text-right mt-1">
                {message.length}/200
              </div>
            </div>

            {/* 确认信息 */}
            {amount && (
              <div className="bg-gray-50 rounded-lg p-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">捐赠金额</span>
                  <span className="font-semibold text-primary-600">
                    {parseFloat(amount) || 0} {tokenInfo.symbol}
                  </span>
                </div>
                <div className="text-xs text-gray-500 mt-2">
                  <Heart className="h-3 w-3 inline mr-1" />
                  您的捐赠将通过智能合约直接转账
                </div>
              </div>
            )}

            {/* 提交按钮 */}
            <div className="flex space-x-3">
              <button
                type="button"
                onClick={onClose}
                className="btn-secondary flex-1"
              >
                取消
              </button>
              <button
                type="submit"
                disabled={loading || !amount || !walletConnected}
                className="btn-primary flex-1 flex items-center justify-center disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    处理中...
                  </>
                ) : (
                  <>
                    <Heart className="h-4 w-4 mr-2" />
                    确认捐赠
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}

