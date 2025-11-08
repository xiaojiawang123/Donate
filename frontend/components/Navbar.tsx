'use client'

import { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import { Menu, X, User, LogOut, Heart, Home, Sparkles, Settings, Shield, Users, Info, CreditCard, ChevronDown, Award, AlertTriangle, BarChart3 } from 'lucide-react'
import './Navbar.css'
import NetworkStatus from './NetworkStatus'

type ActiveSection = 'home' | 'projects' | 'profile' | 'my-projects' | 'achievements' | 'blacklist' | 'analytics'

interface NavbarProps {
  activeSection: ActiveSection
  onSectionChange: (section: ActiveSection) => void
}

export default function Navbar({ activeSection, onSectionChange }: NavbarProps) {
  const { user, logout } = useAuth()
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [isUserDropdownOpen, setIsUserDropdownOpen] = useState(false)
  const [isScrolled, setIsScrolled] = useState(false)
  const userDropdownRef = useRef<HTMLDivElement>(null)
  const router = useRouter()

  // 监听滚动事件
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50)
    }

    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  // 点击外部关闭下拉菜单
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (userDropdownRef.current && !userDropdownRef.current.contains(event.target as Node)) {
        setIsUserDropdownOpen(false)
      }
    }

    if (isUserDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [isUserDropdownOpen])

  const handleLogout = async () => {
    try {
      await logout()
      setIsUserDropdownOpen(false)
    } catch (error) {
      console.error('Logout failed:', error)
    }
  }

  const handleSectionClick = (section: ActiveSection) => {
    onSectionChange(section)
    setIsMenuOpen(false)
  }

  const handleAdminClick = () => {
    router.push('/admin')
    setIsUserDropdownOpen(false)
    setIsMenuOpen(false)
  }

  return (
    <nav className={`navbar ${isScrolled ? 'scrolled' : ''}`}>
      <div className="navbarContainer">
        <div className="navbarContent">
          {/* Logo */}
          <div className="logo" onClick={() => handleSectionClick('home')}>
            <div className="logoIcon">
              <Heart className="h-5 w-5 text-white" />
              <div className="logoGlow"></div>
            </div>
            <div className="logoText">
              <h1 className="logoTitle">
                FundMe
                <Sparkles className="logoSparkle" />
              </h1>
              <p className="logoSubtitle">透明捐赠平台</p>
            </div>
          </div>

          {/* Desktop Navigation */}
          <div className="navLinks">
            <button
              onClick={() => handleSectionClick('home')}
              className={`navLink ${activeSection === 'home' ? 'active' : ''}`}
            >
              <Home className="navIcon" />
              <span>首页</span>
            </button>

            {user && (
              <>
                <button
                  onClick={() => handleSectionClick('projects')}
                  className={`navLink ${activeSection === 'projects' ? 'active' : ''}`}
                >
                  <Users className="navIcon" />
                  <span>项目列表</span>
                </button>

                {/* 新增：成就证书列表链接 */}
                <button
                  onClick={() => handleSectionClick('achievements')}
                  className={`navLink ${activeSection === 'achievements' ? 'active' : ''}`}
                >
                  <Award className="navIcon" />
                  <span>成就证书</span>
                </button>

                {/* 新增：黑名单页面链接 */}
                <button
                  onClick={() => handleSectionClick('blacklist')}
                  className={`navLink ${activeSection === 'blacklist' ? 'active' : ''}`}
                >
                  <AlertTriangle className="navIcon" />
                  <span>黑名单</span>
                </button>

                {/* 新增：数据分析页面链接 */}
                <button
                  onClick={() => handleSectionClick('analytics')}
                  className={`navLink ${activeSection === 'analytics' ? 'active' : ''}`}
                >
                  <BarChart3 className="navIcon" />
                  <span>数据分析</span>
                </button>

                {/* 管理员页面链接 - 桌面端 */}
                {user.role === 'admin' && (
                  <button
                    onClick={handleAdminClick}
                    className="navLink admin-link"
                  >
                    <Shield className="navIcon" />
                    <span>管理后台</span>
                  </button>
                )}
                
                <div className="userDropdown" ref={userDropdownRef}>
                  <button
                    onClick={() => setIsUserDropdownOpen(!isUserDropdownOpen)}
                    className="userDropdownTrigger"
                  >
                    <div className="userInfo">
                      <div className="userAvatar">
                        {user.name.charAt(0)}
                        <div className="userStatus"></div>
                      </div>
                      <div className="userDetails">
                        <span className="userName">{user.name}</span>
                        <span className="userStatusText">在线</span>
                      </div>
                    </div>
                  </button>

                  {isUserDropdownOpen && (
                    <div className="userDropdownMenu">
                      {/* 用户信息区域 */}
                      <div className="dropdownUserInfo">
                        <div className="dropdownUserAvatar">
                          {user.name.charAt(0)}
                        </div>
                        <div className="dropdownUserDetails">
                          <div className="dropdownUserName">{user.name}</div>
                          <div className="dropdownUserEmail">{user.email || 'user@example.com'}</div>
                          <div className={`dropdownUserTier ${user.role === 'admin' ? 'admin' : ''}`}>
                            {user.role === 'admin' ? 'ADMIN' : 'FREE'}
                          </div>
                        </div>
                      </div>

                      {/* 菜单选项 */}
                      <div className="dropdownMenuItems">
                        <button
                          onClick={() => handleSectionClick('profile')}
                          className="dropdownMenuItem"
                        >
                          <User className="dropdownMenuIcon" />
                          <span>个人中心</span>
                        </button>
                        
                        {/* 管理员页面链接 - 下拉菜单中 */}
                        {user.role === 'admin' && (
                          <button
                            onClick={handleAdminClick}
                            className="dropdownMenuItem admin-item"
                          >
                            <Shield className="dropdownMenuIcon" />
                            <span>管理后台</span>
                          </button>
                        )}
                      </div>

                      {/* 分割线 */}
                      <div className="dropdownDivider"></div>

                      {/* 退出按钮 */}
                      <button onClick={handleLogout} className="dropdownLogoutButton">
                        <LogOut className="dropdownMenuIcon" />
                        <span>退出登录</span>
                      </button>
                    </div>
                  )}
                </div>
              </>
            )}

            {!user && (
              <div className="authButtons">
                <Link href="/login" className="authButton loginButton">
                  登录
                </Link>
                <Link href="/register" className="authButton registerButton">
                  注册
                </Link>
              </div>
            )}
          </div>

          {/* Mobile menu button */}
          <button
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            className={`mobileMenuButton ${isMenuOpen ? 'active' : ''}`}
            aria-label="切换菜单"
          >
            <div className="hamburger">
              <span></span>
              <span></span>
              <span></span>
            </div>
          </button>
        </div>

        {/* Mobile Navigation Menu */}
        {isMenuOpen && (
          <div className="mobileMenu">
            <div className="mobileMenuContent">
              <button
                onClick={() => handleSectionClick('home')}
                className={`mobileNavLink ${activeSection === 'home' ? 'active' : ''}`}
              >
                <Home className="navIcon" />
                <span>首页</span>
              </button>

              {user && (
                <>
                  <button
                    onClick={() => handleSectionClick('projects')}
                    className={`mobileNavLink ${activeSection === 'projects' ? 'active' : ''}`}
                  >
                    <Users className="navIcon" />
                    <span>项目列表</span>
                  </button>

                  {/* 新增：移动端成就证书列表链接 */}
                  <button
                    onClick={() => handleSectionClick('achievements')}
                    className={`mobileNavLink ${activeSection === 'achievements' ? 'active' : ''}`}
                  >
                    <Award className="navIcon" />
                    <span>成就证书</span>
                  </button>

                  {/* 新增：移动端黑名单页面链接 */}
                  <button
                    onClick={() => handleSectionClick('blacklist')}
                    className={`mobileNavLink ${activeSection === 'blacklist' ? 'active' : ''}`}
                  >
                    <AlertTriangle className="navIcon" />
                    <span>黑名单</span>
                  </button>

                  {/* 新增：移动端数据分析页面链接 */}
                  <button
                    onClick={() => handleSectionClick('analytics')}
                    className={`mobileNavLink ${activeSection === 'analytics' ? 'active' : ''}`}
                  >
                    <BarChart3 className="navIcon" />
                    <span>数据分析</span>
                  </button>

                  <button
                    onClick={() => handleSectionClick('profile')}
                    className={`mobileNavLink ${activeSection === 'profile' ? 'active' : ''}`}
                  >
                    <User className="navIcon" />
                    <span>个人中心</span>
                  </button>

                  {/* 移动端管理员链接 */}
                  {user.role === 'admin' && (
                    <button
                      onClick={handleAdminClick}
                      className="mobileNavLink admin-link"
                    >
                      <Shield className="navIcon" />
                      <span>管理后台</span>
                    </button>
                  )}

                  <button onClick={handleLogout} className="mobileNavLink logout">
                    <LogOut className="navIcon" />
                    <span>退出登录</span>
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </nav>
  )
}
