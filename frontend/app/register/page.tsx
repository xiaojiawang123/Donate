'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/contexts/AuthContext'
import { Eye, EyeOff, Mail, Lock, User, Shield, Users, Phone } from 'lucide-react'
import toast from 'react-hot-toast'
import './register.css'

export default function Register() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    role: 'user' // 默认选择普通用户
  })
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const { register } = useAuth()
  const router = useRouter()

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    })
  }

  const handleRoleChange = (role: string) => {
    setFormData({
      ...formData,
      role
    })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (formData.password !== formData.confirmPassword) {
      toast.error('密码不匹配')
      return
    }

    if (formData.password.length < 6) {
      toast.error('密码至少需要6个字符')
      return
    }

    setLoading(true)

    try {
      // 如果填写了手机号，验证格式
      if (formData.phone && formData.phone.length > 0) {
        const phoneRegex = /^1[3-9]\d{9}$/
        if (!phoneRegex.test(formData.phone)) {
          toast.error('手机号格式不正确，请输入11位中国手机号')
          setLoading(false)
          return
        }
      }

      // 传递角色信息和手机号给注册函数
      await register(formData.name, formData.email, formData.password, formData.role, formData.phone || undefined)
      toast.success(`注册成功！您已注册为${formData.role === 'admin' ? '管理员' : '普通用户'}`)
      router.push('/login')
    } catch (error: any) {
      toast.error(error.response?.data?.message || '注册失败，请重试')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="register-container">
      <div className="register-card">
        <div className="register-header">
          <h2 className="register-title">
            创建新账户
          </h2>
          <p className="register-subtitle">
            或{' '}
            <Link href="/login">
              登录现有账户
            </Link>
          </p>
        </div>
        
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="name" className="form-label">
              姓名
            </label>
            <div className="input-container">
              <User className="input-icon h-5 w-5" />
              <input
                id="name"
                name="name"
                type="text"
                autoComplete="name"
                required
                value={formData.name}
                onChange={handleChange}
                className="input-field"
                placeholder="请输入您的姓名"
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="email" className="form-label">
              邮箱地址
            </label>
            <div className="input-container">
              <Mail className="input-icon h-5 w-5" />
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={formData.email}
                onChange={handleChange}
                className="input-field"
                placeholder="请输入邮箱地址"
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="phone" className="form-label">
              手机号 <span className="optional-label">（可选）</span>
            </label>
            <div className="input-container">
              <Phone className="input-icon h-5 w-5" />
              <input
                id="phone"
                name="phone"
                type="tel"
                autoComplete="tel"
                value={formData.phone}
                onChange={handleChange}
                className="input-field"
                placeholder="请输入手机号（可选）"
                maxLength={11}
              />
            </div>
            <p className="form-hint">填写手机号后，可以使用手机号登录</p>
          </div>

          {/* 用户角色选择 */}
          <div className="form-group">
            <label className="form-label">
              选择账户类型
            </label>
            <div className="role-selector">
              <div 
                className={`role-option ${formData.role === 'user' ? 'active' : ''}`}
                onClick={() => handleRoleChange('user')}
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    handleRoleChange('user')
                  }
                }}
              >
                <div className="role-icon">
                  <Users className="h-6 w-6" />
                </div>
                <div className="role-content">
                  <h3 className="role-title">普通用户</h3>
                  <p className="role-description">可以浏览和参与众筹项目</p>
                </div>
                <div className="role-check">
                  {formData.role === 'user' && <div className="check-mark">✓</div>}
                </div>
              </div>
              
              <div 
                className={`role-option ${formData.role === 'admin' ? 'active' : ''}`}
                onClick={() => handleRoleChange('admin')}
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    handleRoleChange('admin')
                  }
                }}
              >
                <div className="role-icon admin">
                  <Shield className="h-6 w-6" />
                </div>
                <div className="role-content">
                  <h3 className="role-title">管理员</h3>
                  <p className="role-description">可以管理项目和用户，拥有完整权限</p>
                </div>
                <div className="role-check">
                  {formData.role === 'admin' && <div className="check-mark">✓</div>}
                </div>
              </div>
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="password" className="form-label">
              密码
            </label>
            <div className="input-container">
              <Lock className="input-icon h-5 w-5" />
              <input
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                required
                value={formData.password}
                onChange={handleChange}
                className="input-field"
                placeholder="请输入密码（至少6位）"
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
              </button>
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="confirmPassword" className="form-label">
              确认密码
            </label>
            <div className="input-container">
              <Lock className="input-icon h-5 w-5" />
              <input
                id="confirmPassword"
                name="confirmPassword"
                type={showConfirmPassword ? 'text' : 'password'}
                autoComplete="new-password"
                required
                value={formData.confirmPassword}
                onChange={handleChange}
                className="input-field"
                placeholder="请再次输入密码"
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              >
                {showConfirmPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="register-button"
          >
            {loading ? (
              <>
                <span className="loading-spinner"></span>
                <span style={{ marginLeft: '0.5rem' }}>注册中...</span>
              </>
            ) : (
              `注册为${formData.role === 'admin' ? '管理员' : '普通用户'}`
            )}
          </button>
        </form>
      </div>
    </div>
  )
}
