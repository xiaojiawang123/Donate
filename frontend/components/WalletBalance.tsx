'use client'

import { useState, useEffect } from 'react'
import { Wallet, RefreshCw, AlertCircle, ExternalLink, LogOut } from 'lucide-react'
import { ethers } from 'ethers'
import { useAuth } from '@/contexts/AuthContext'
import toast from 'react-hot-toast'

interface WalletBalanceProps {
  walletAddress?: string
}

// 支持的网络配置
const NETWORKS = {
  sepolia: {
    name: 'Sepolia Testnet',
    rpc: 'https://rpc.sepolia.org',
    explorer: 'https://sepolia.etherscan.io',
    color: 'text-purple-500'
  },
  mainnet: {
    name: 'Ethereum Mainnet',
    rpc: 'https://eth.llamarpc.com',
    explorer: 'https://etherscan.io',
    color: 'text-green-500'
  }
}

export default function WalletBalance({ walletAddress }: WalletBalanceProps) {
  const { disconnectWallet } = useAuth()
  const [balance, setBalance] = useState<string>('0')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string>('')
  const [network, setNetwork] = useState<string>('Sepolia Testnet')
  const [currentNetwork, setCurrentNetwork] = useState<keyof typeof NETWORKS>('sepolia')
  const [isDisconnecting, setIsDisconnecting] = useState(false)

  // 获取钱包余额
  const fetchBalance = async (networkKey: keyof typeof NETWORKS = 'sepolia') => {
    if (!walletAddress) return

    try {
      setLoading(true)
      setError('')

      const networkConfig = NETWORKS[networkKey]
      const provider = new ethers.JsonRpcProvider(networkConfig.rpc)
      
      const balance = await provider.getBalance(walletAddress)
      const formattedBalance = ethers.formatEther(balance)
      
      setBalance(parseFloat(formattedBalance).toFixed(4))
      setNetwork(networkConfig.name)
      setCurrentNetwork(networkKey)
    } catch (err: any) {
      console.error('获取余额失败:', err)
      setError(`获取余额失败: ${err.message}`)
    } finally {
      setLoading(false)
    }
  }

  // 获取当前MetaMask网络
  const getCurrentMetaMaskNetwork = async () => {
    if (!window.ethereum) {
      console.log('MetaMask 不可用，使用默认网络 Sepolia')
      setCurrentNetwork('sepolia')
      setNetwork('Sepolia Testnet')
      return
    }

    try {
      const chainId = await window.ethereum.request({ method: 'eth_chainId' })
      const chainIdNumber = parseInt(chainId, 16)
      
      console.log('检测到 Chain ID:', chainIdNumber)
      
      // 根据chainId确定网络
      if (chainIdNumber === 11155111) {
        setCurrentNetwork('sepolia')
        setNetwork('Sepolia Testnet')
        console.log('网络设置为: Sepolia Testnet')
      } else if (chainIdNumber === 1) {
        setCurrentNetwork('mainnet')
        setNetwork('Ethereum Mainnet')
        console.log('网络设置为: Ethereum Mainnet')
      } else {
        setCurrentNetwork('sepolia') // 默认回退到 sepolia
        setNetwork(`Unknown Network (${chainIdNumber})`)
        console.log('未知网络，Chain ID:', chainIdNumber)
      }
    } catch (err) {
      console.error('获取网络信息失败:', err)
      // 出错时使用默认网络
      setCurrentNetwork('sepolia')
      setNetwork('Sepolia Testnet')
    }
  }

  // 获取MetaMask中的余额
  const fetchMetaMaskBalance = async () => {
    if (!walletAddress) return

    try {
      setLoading(true)
      setError('')

      // 先获取网络信息
      await getCurrentMetaMaskNetwork()

      // 如果有 MetaMask，使用 MetaMask 获取余额
      if (window.ethereum) {
        const provider = new ethers.BrowserProvider(window.ethereum as any)
        const balance = await provider.getBalance(walletAddress)
        const formattedBalance = ethers.formatEther(balance)
        
        setBalance(parseFloat(formattedBalance).toFixed(4))
      } else {
        // 如果没有 MetaMask，使用 RPC 获取余额
        const networkConfig = NETWORKS[currentNetwork]
        const provider = new ethers.JsonRpcProvider(networkConfig.rpc)
        const balance = await provider.getBalance(walletAddress)
        const formattedBalance = ethers.formatEther(balance)
        
        setBalance(parseFloat(formattedBalance).toFixed(4))
      }
    } catch (err: any) {
      console.error('获取MetaMask余额失败:', err)
      setError(`获取余额失败: ${err.message}`)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (walletAddress) {
      // 总是先检测网络，然后获取余额
      fetchMetaMaskBalance()
    }
  }, [walletAddress])

  // 监听网络变化
  useEffect(() => {
    if (window.ethereum) {
      const handleChainChanged = () => {
        console.log('检测到网络变化，重新获取余额和网络信息')
        if (walletAddress) {
          fetchMetaMaskBalance()
        }
      }

      const handleAccountsChanged = () => {
        console.log('检测到账户变化，重新获取余额和网络信息')
        if (walletAddress) {
          fetchMetaMaskBalance()
        }
      }

      window.ethereum.on('chainChanged', handleChainChanged)
      window.ethereum.on('accountsChanged', handleAccountsChanged)

      return () => {
        if (window.ethereum) {
          window.ethereum.removeListener('chainChanged', handleChainChanged)
          window.ethereum.removeListener('accountsChanged', handleAccountsChanged)
        }
      }
    }
  }, [walletAddress])

  const handleDisconnect = async () => {
    setIsDisconnecting(true)
    try {
      await disconnectWallet()
      toast.success('钱包已断开连接')
    } catch (error) {
      console.error('断开连接失败:', error)
      toast.error('断开连接失败')
    } finally {
      setIsDisconnecting(false)
    }
  }

  const handleRefresh = () => {
    fetchMetaMaskBalance()
  }

  if (!walletAddress) {
    return (
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="flex items-center space-x-3">
          <Wallet className="h-6 w-6 text-gray-400" />
          <div>
            <h3 className="text-lg font-semibold text-gray-700">钱包余额</h3>
            <p className="text-gray-500">请先连接钱包</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-3">
          <Wallet className="h-6 w-6 text-blue-500" />
          <div>
            <h3 className="text-lg font-semibold text-gray-700">钱包余额</h3>
            <p className="text-sm text-gray-500">
              {walletAddress.slice(0, 6)}...{walletAddress.slice(-4)}
            </p>
          </div>
        </div>
        
        <div className="flex items-center space-x-2">
          <button
            onClick={handleRefresh}
            disabled={loading}
            className="p-2 text-gray-500 hover:text-blue-500 transition-colors disabled:opacity-50"
            title="刷新余额"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          
          <button
            onClick={handleDisconnect}
            disabled={isDisconnecting}
            className="p-2 text-gray-500 hover:text-red-500 transition-colors disabled:opacity-50"
            title="断开连接"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="space-y-3">
        {/* 余额显示 */}
        <div className="flex items-center justify-between">
          <span className="text-sm text-gray-600">Sepolia余额:</span>
          <div className="flex items-center space-x-2">
            {loading ? (
              <div className="animate-pulse bg-gray-200 h-4 w-16 rounded"></div>
            ) : error ? (
              <div className="flex items-center space-x-1 text-red-500">
                <AlertCircle className="h-4 w-4" />
                <span className="text-sm">错误</span>
              </div>
            ) : (
              <span className="font-mono text-lg font-semibold text-gray-800">
                {balance} Sepolia
              </span>
            )}
          </div>
        </div>

        {/* 网络信息 */}
        <div className="flex items-center justify-between">
          <span className="text-sm text-gray-600">网络:</span>
          <div className="flex items-center space-x-2">
            <div className={`w-2 h-2 rounded-full ${
              currentNetwork === 'sepolia' ? 'bg-purple-500' : 
              currentNetwork === 'mainnet' ? 'bg-green-500' : 'bg-gray-400'
            }`}></div>
            <span className={`text-sm font-medium ${
              currentNetwork === 'sepolia' ? 'text-purple-600' : 
              currentNetwork === 'mainnet' ? 'text-green-600' : 'text-gray-600'
            }`}>
              {network}
            </span>
          </div>
        </div>

        {/* 错误信息 */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-md p-3">
            <div className="flex items-center space-x-2">
              <AlertCircle className="h-4 w-4 text-red-500" />
              <span className="text-sm text-red-700">{error}</span>
            </div>
          </div>
        )}

        {/* 区块浏览器链接 */}
        {walletAddress && NETWORKS[currentNetwork]?.explorer && (
          <div className="pt-2 border-t border-gray-200">
            <a
              href={`${NETWORKS[currentNetwork].explorer}/address/${walletAddress}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center space-x-2 text-sm text-blue-600 hover:text-blue-800 transition-colors"
            >
              <ExternalLink className="h-4 w-4" />
              <span>在区块浏览器中查看</span>
            </a>
          </div>
        )}
      </div>
    </div>
  )
}