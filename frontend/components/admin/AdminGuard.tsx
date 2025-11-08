'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import { AlertTriangle } from 'lucide-react'

interface AdminGuardProps {
  children: React.ReactNode
}

export default function AdminGuard({ children }: AdminGuardProps) {
  const { user, loading: authLoading } = useAuth()
  const [loading, setLoading] = useState(true)
  const [previousUser, setPreviousUser] = useState<{ id: string; name: string; email: string; role?: string; walletAddress?: string } | null>(null)
  const router = useRouter()

  useEffect(() => {
    // 等待AuthContext加载完成
    if (!authLoading) {
      setLoading(false)
    }
  }, [authLoading])

  // 检测用户从已登录变为未登录（退出登录）
  useEffect(() => {
    if (!authLoading && !loading) {
      // 如果之前有用户，现在没有用户，说明是退出登录
      if (previousUser && !user) {
        // 用户刚刚退出登录，自动跳转到登录页面并刷新
        window.location.href = '/login'
        return
      }
      // 更新之前的用户状态
      setPreviousUser(user)
    }
  }, [user, authLoading, loading, previousUser, router])

  if (loading || authLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">正在验证管理员权限...</p>
        </div>
      </div>
    )
  }

  // 用户未登录
  if (!user) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-md w-full text-center">
          <div className="mx-auto h-16 w-16 bg-yellow-100 rounded-full flex items-center justify-center mb-4">
            <AlertTriangle className="h-8 w-8 text-yellow-600" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-4">
            需要登录
          </h2>
          <p className="text-gray-600 mb-6">
            请先登录以访问管理员页面。
          </p>
          <div className="space-y-3">
            <button
              onClick={() => router.push('/login')}
              className="w-full bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition-colors"
            >
              前往登录
            </button>
            <button
              onClick={() => router.push('/')}
              className="w-full bg-gray-200 text-gray-700 py-2 px-4 rounded-lg hover:bg-gray-300 transition-colors"
            >
              返回首页
            </button>
          </div>
        </div>
      </div>
    )
  }

  // 用户不是管理员
  if (user.role !== 'admin') {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-md w-full text-center">
          <div className="mx-auto h-16 w-16 bg-red-100 rounded-full flex items-center justify-center mb-4">
            <AlertTriangle className="h-8 w-8 text-red-600" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-4">
            访问被拒绝
          </h2>
          <p className="text-gray-600 mb-6">
            您没有管理员权限，无法访问此页面。
          </p>
          <p className="text-sm text-gray-500 mb-6">
            当前角色: {user.role || '普通用户'}
          </p>
          <div className="space-y-3">
            <button
              onClick={() => router.push('/login')}
              className="w-full bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition-colors"
            >
              重新登录
            </button>
            <button
              onClick={() => router.push('/')}
              className="w-full bg-gray-200 text-gray-700 py-2 px-4 rounded-lg hover:bg-gray-300 transition-colors"
            >
              返回首页
            </button>
          </div>
        </div>
      </div>
    )
  }

  return <>{children}</>
}
