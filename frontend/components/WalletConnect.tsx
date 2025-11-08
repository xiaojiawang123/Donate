'use client'

import { useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { Wallet, Loader2, CheckCircle, AlertCircle, LogOut } from 'lucide-react'
import toast from 'react-hot-toast'
import './WalletConnect.css'

export default function WalletConnect() {
  const { user, connectWallet, checkWalletConnection, disconnectWallet } = useAuth()
  const [isConnecting, setIsConnecting] = useState(false)
  const [isChecking, setIsChecking] = useState(false)
  const [isDisconnecting, setIsDisconnecting] = useState(false)

  const handleConnectWallet = async () => {
    setIsConnecting(true)
    try {
      console.log('🔍 开始连接钱包...')
      
      // 检查 MetaMask 是否可用
      if (!window.ethereum) {
        toast.error('请安装 MetaMask 钱包')
        return
      }

      // 请求连接 MetaMask
      const accounts = await window.ethereum.request({ 
        method: 'eth_requestAccounts' 
      })
      
      if (accounts.length === 0) {
        toast.error('用户拒绝了钱包连接')
        return
      }

      const address = accounts[0]
      console.log('✅ MetaMask 连接成功，地址:', address)

      // 调用后端的钱包绑定API - 注意这里不需要 /api 前缀
      const result = await connectWallet()
      
      if (result) {
        toast.success(`钱包连接成功: ${address.slice(0, 6)}...${address.slice(-4)}`)
      }
    } catch (error: any) {
      console.error('连接钱包失败:', error)
      
      if (error.code === 4001) {
        toast.error('用户拒绝了钱包连接')
      } else if (error.code === -32002) {
        toast.error('请检查 MetaMask 弹窗并确认连接')
      } else {
        toast.error(`连接钱包失败: ${error.message || '未知错误'}`)
      }
    } finally {
      setIsConnecting(false)
    }
  }

  const handleCheckConnection = async () => {
    setIsChecking(true)
    try {
      const isConnected = await checkWalletConnection()
      if (isConnected) {
        toast.success('钱包连接状态正常')
      } else {
        toast.error('请使用绑定的钱包地址')
      }
    } catch (error) {
      toast.error('检查钱包连接失败')
    } finally {
      setIsChecking(false)
    }
  }

  const handleDisconnectWallet = async () => {
    setIsDisconnecting(true)
    try {
      await disconnectWallet()
      toast.success('钱包已断开连接')
    } catch (error) {
      console.error('断开钱包连接失败:', error)
      toast.error('断开连接失败')
    } finally {
      setIsDisconnecting(false)
    }
  }

  return (
    <div className="wallet-connect-container">
      <div className="wallet-connect-card">
        <div className="wallet-connect-header">
          <Wallet className="h-6 w-6 text-blue-600" />
          <h2 className="text-xl font-semibold">钱包连接</h2>
        </div>

        <div className="wallet-connect-content">
          {user?.walletAddress ? (
            <div className="wallet-connected">
              <div className="wallet-status">
                <CheckCircle className="h-5 w-5 text-green-500" />
                <span className="text-green-700 font-medium">钱包已连接</span>
              </div>
              <div className="wallet-address">
                <span className="text-gray-600">地址:</span>
                <span className="font-mono text-sm">
                  {user.walletAddress.slice(0, 6)}...{user.walletAddress.slice(-4)}
                </span>
              </div>
              <div className="wallet-actions">
                <button
                  onClick={handleCheckConnection}
                  disabled={isChecking}
                  className="check-connection-btn"
                >
                  {isChecking ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>检查中...</span>
                    </>
                  ) : (
                    <>
                      <AlertCircle className="h-4 w-4" />
                      <span>检查连接状态</span>
                    </>
                  )}
                </button>
                <button
                  onClick={handleDisconnectWallet}
                  disabled={isDisconnecting}
                  className="disconnect-wallet-btn"
                >
                  {isDisconnecting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>断开中...</span>
                    </>
                  ) : (
                    <>
                      <LogOut className="h-4 w-4" />
                      <span>断开连接</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          ) : (
            <div className="wallet-not-connected">
              <div className="wallet-status">
                <AlertCircle className="h-5 w-5 text-red-500" />
                <span className="text-red-700 font-medium">钱包未连接</span>
              </div>
              <p className="text-gray-600 text-sm mb-4">
                连接钱包后，您就可以创建募捐活动和进行提现操作
              </p>
              <button
                onClick={handleConnectWallet}
                disabled={isConnecting}
                className="connect-wallet-btn"
              >
                {isConnecting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>连接中...</span>
                  </>
                ) : (
                  <>
                    <Wallet className="h-4 w-4" />
                    <span>连接 MetaMask 钱包</span>
                  </>
                )}
              </button>
            </div>
          )}
        </div>

        <div className="wallet-connect-info">
          <h3 className="text-sm font-medium text-gray-700 mb-2">钱包连接说明:</h3>
          <ul className="text-xs text-gray-600 space-y-1">
            <li>• 连接钱包后，地址将与您的账户绑定</li>
            <li>• 创建募捐活动时需要使用绑定的钱包地址</li>
            <li>• 提现时需要使用创建项目时的同一个钱包地址</li>
            <li>• 一个钱包地址只能绑定一个用户账户</li>
            <li>• 断开连接后，需要重新连接才能进行相关操作</li>
          </ul>
        </div>
      </div>
    </div>
  )
}
