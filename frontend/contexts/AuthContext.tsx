'use client'

import React, { createContext, useContext, useState, useEffect } from 'react'
import { api } from '@/lib/api'
import toast from 'react-hot-toast'

interface User {
  id: string
  name: string
  email: string
  role?: string
  walletAddress?: string
}

interface AuthContextType {
  user: User | null
  loading: boolean
  login: (identifier: string, password: string, loginType?: 'email' | 'phone', captcha?: string, sessionId?: string) => Promise<User>
  register: (name: string, email: string, password: string, role?: string, phone?: string) => Promise<void>
  logout: () => Promise<void>
  connectWallet: () => Promise<string | null>
  checkWalletConnection: () => Promise<boolean>
  disconnectWallet: () => Promise<void> // 添加这个方法
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = localStorage.getItem('token')
    if (token) {
      api.defaults.headers.common['Authorization'] = `Bearer ${token}`
      checkAuth()
    } else {
      setLoading(false)
    }
  }, [])

  const checkAuth = async () => {
    try {
      const response = await api.get('/auth/me')
      setUser(response.data)
    } catch (error) {
      localStorage.removeItem('token')
      delete api.defaults.headers.common['Authorization']
    } finally {
      setLoading(false)
    }
  }

  const login = async (identifier: string, password: string, loginType: 'email' | 'phone' = 'email', captcha?: string, sessionId?: string): Promise<User> => {
    const requestData = loginType === 'phone' 
      ? { phone: identifier, password, loginType: 'phone', captcha, sessionId }
      : { email: identifier, password, loginType: 'email', captcha, sessionId }
    
    const response = await api.post('/auth/login', requestData)
    const { token, user } = response.data
    
    localStorage.setItem('token', token)
    api.defaults.headers.common['Authorization'] = `Bearer ${token}`
    setUser(user)
    return user
  }

  const register = async (name: string, email: string, password: string, role: string = 'user', phone?: string) => {
    await api.post('/auth/register', { name, email, password, role, phone })
  }

  const logout = async () => {
    try {
      await api.post('/auth/logout')
    } catch (error) {
      // 即使后端请求失败，也要清除本地状态
    } finally {
      localStorage.removeItem('token')
      delete api.defaults.headers.common['Authorization']
      setUser(null)
      setLoading(false) // 确保退出后停止加载状态
      // 标记用户刚刚退出登录，用于页面刷新
      sessionStorage.setItem('wasLoggedIn', 'true')
    }
  }

  // 连接钱包功能
  const connectWallet = async (): Promise<string | null> => {
    if (!window.ethereum) {
      toast.error('请安装 MetaMask 钱包')
      return null
    }

    try {
      const { ethers } = await import('ethers')
      const provider = new ethers.BrowserProvider(window.ethereum)
      const signer = await provider.getSigner()
      const address = await signer.getAddress()
      
      console.log('🔍 尝试连接钱包:', address)
      
      // 移除 /api 前缀，因为 baseURL 已经包含了
      const response = await api.post('/auth/connect-wallet', { walletAddress: address })
      
      console.log('✅ 钱包连接API响应:', response.data)
      
      // 更新用户信息
      const userResponse = await api.get('/auth/me')
      setUser(userResponse.data)
      
      toast.success('钱包连接成功')
      return address
    } catch (error: any) {
      console.error('连接钱包失败:', error)
      
      // 显示详细的错误信息
      if (error.response?.data?.message) {
        toast.error(`钱包连接失败: ${error.response.data.message}`)
      } else {
        toast.error('连接钱包失败')
      }
      return null
    }
  }

  // 检查钱包连接状态
  const checkWalletConnection = async (): Promise<boolean> => {
    if (!window.ethereum) {
      return false
    }

    try {
      const { ethers } = await import('ethers')
      const provider = new ethers.BrowserProvider(window.ethereum)
      const signer = await provider.getSigner()
      const address = await signer.getAddress()
      
      // 检查当前连接的钱包地址是否与用户绑定的地址一致
      if (user?.walletAddress && address.toLowerCase() === user.walletAddress.toLowerCase()) {
        return true
      }
      
      return false
    } catch (error) {
      return false
    }
  }

  // 添加断开钱包连接功能
  const disconnectWallet = async (): Promise<void> => {
    try {
      // 清除用户钱包地址
      setUser(prev => prev ? { ...prev, walletAddress: undefined } : null)
      
      // 清除本地存储的钱包地址
      localStorage.removeItem('walletAddress')
      
      toast.success('钱包已断开连接')
    } catch (error) {
      console.error('断开钱包连接失败:', error)
      throw error
    }
  }

  const value = {
    user,
    loading,
    login,
    register,
    logout,
    connectWallet,
    checkWalletConnection,
    disconnectWallet // 添加到 value 中
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
