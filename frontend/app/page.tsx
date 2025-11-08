'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import Navbar from '@/components/Navbar'
import Hero from '@/components/Hero'
import ProjectList from '@/components/ProjectList'
import ProfilePage from '@/app/profile/page' // 导入个人中心组件
import Achievements from '@/components/Achievements' // 导入成就组件
import BlacklistPage from '@/components/BlacklistPage' // 导入黑名单组件
import AnalyticsPage from '@/components/AnalyticsPage' // 导入数据分析组件

type ActiveSection = 'home' | 'projects' | 'profile' | 'my-projects' | 'achievements' | 'blacklist' | 'analytics'

export default function Home() {
  const { user, loading } = useAuth()
  const router = useRouter()
  const [activeSection, setActiveSection] = useState<ActiveSection>('home')

  useEffect(() => {
    if (!loading && !user) {
      // 如果是从登录状态变为未登录（退出登录），刷新页面
      const wasLoggedIn = sessionStorage.getItem('wasLoggedIn')
      if (wasLoggedIn === 'true') {
        sessionStorage.removeItem('wasLoggedIn')
        window.location.href = '/login'
      } else {
      router.push('/login')
      }
    } else if (user) {
      // 用户已登录，标记状态
      sessionStorage.setItem('wasLoggedIn', 'true')
    }
  }, [user, loading, router])

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  if (!user) {
    return null
  }

  const handleSectionChange = (section: ActiveSection) => {
    if (section === 'my-projects') {
      // 跳转到个人中心页面，并设置hash为#my-projects
      router.push('/profile#my-projects')
    } else {
      setActiveSection(section)
    }
  }

  const renderContent = () => {
    switch (activeSection) {
      case 'home':
        return <Hero />
      case 'projects':
        return <ProjectList />
      case 'profile':
        return <ProfilePage /> // 使用真正的个人中心组件
      case 'achievements':
        return <Achievements /> // 添加成就组件的渲染
      case 'blacklist':
        return <BlacklistPage /> // 添加黑名单组件的渲染
      case 'analytics':
        return <AnalyticsPage /> // 添加数据分析组件的渲染
      default:
        return <Hero />
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar
        activeSection={activeSection}
        onSectionChange={handleSectionChange}
      />
      {renderContent()}
    </div>
  )
}
