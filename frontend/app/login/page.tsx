'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/contexts/AuthContext'
import { Eye, EyeOff, Mail, Lock, X, RefreshCw, Phone, MessageCircle } from 'lucide-react'
import toast from 'react-hot-toast'
import { api } from '@/lib/api'
import './login.css'

export default function Login() {
  const [loginType, setLoginType] = useState<'email' | 'phone'>('email')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [showForgotPassword, setShowForgotPassword] = useState(false)
  const [captchaText, setCaptchaText] = useState('')
  const [captchaInput, setCaptchaInput] = useState('')
  const [captchaImage, setCaptchaImage] = useState('')
  const [sessionId, setSessionId] = useState('')
  const [loadingCaptcha, setLoadingCaptcha] = useState(false)
  const captchaCanvasRef = useRef<HTMLCanvasElement>(null)
  const { login, loading: authLoading } = useAuth()
  const router = useRouter()

  // 使用Canvas生成带模糊和干扰效果的验证码图片
  const generateCaptchaImage = (text: string) => {
    const canvas = captchaCanvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const width = 140
    const height = 50
    canvas.width = width
    canvas.height = height

    // 清空画布
    ctx.clearRect(0, 0, width, height)

    // 设置背景渐变
    const gradient = ctx.createLinearGradient(0, 0, width, height)
    gradient.addColorStop(0, '#f3f4f6')
    gradient.addColorStop(1, '#e5e7eb')
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, width, height)

    // 绘制干扰线（曲线）
    for (let i = 0; i < 8; i++) {
      ctx.strokeStyle = `rgba(${Math.random() * 100}, ${Math.random() * 100}, ${Math.random() * 100}, 0.4)`
      ctx.lineWidth = 1.5
      ctx.beginPath()
      const startX = Math.random() * width
      const startY = Math.random() * height
      ctx.moveTo(startX, startY)
      // 绘制曲线
      for (let j = 0; j < 3; j++) {
        ctx.quadraticCurveTo(
          Math.random() * width,
          Math.random() * height,
          Math.random() * width,
          Math.random() * height
        )
      }
      ctx.stroke()
    }

    // 绘制噪点（更多更密集）
    for (let i = 0; i < 60; i++) {
      ctx.fillStyle = `rgba(${Math.random() * 100}, ${Math.random() * 100}, ${Math.random() * 100}, 0.5)`
      ctx.fillRect(Math.random() * width, Math.random() * height, 2, 2)
    }

    // 绘制文字
    const chars = text.split('')
    const charWidth = width / chars.length

    chars.forEach((char, index) => {
      // 随机旋转角度（更大范围）
      const rotation = (Math.random() - 0.5) * 0.6 // -0.3 到 0.3 弧度
      const x = charWidth * index + charWidth / 2
      const y = height / 2 + (Math.random() - 0.5) * 6 // 垂直位置微调

      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(rotation)

      // 随机字体大小
      const fontSize = 20 + Math.random() * 8
      ctx.font = `bold ${fontSize}px Arial`

      // 随机颜色（更深的颜色）
      const hue = Math.random() * 60 + 200 // 200-260 蓝色到紫色范围
      ctx.fillStyle = `hsl(${hue}, 70%, 40%)`

      // 添加文字阴影（增加模糊感）
      ctx.shadowColor = 'rgba(0, 0, 0, 0.4)'
      ctx.shadowBlur = 3
      ctx.shadowOffsetX = 1.5
      ctx.shadowOffsetY = 1.5

      // 绘制文字
      ctx.fillText(char, -fontSize / 4, fontSize / 3)

      ctx.restore()
    })

    // 添加整体模糊效果（通过降低分辨率再放大实现）
    const tempCanvas = document.createElement('canvas')
    const tempCtx = tempCanvas.getContext('2d')
    if (tempCtx) {
      tempCanvas.width = width * 0.75
      tempCanvas.height = height * 0.75
      tempCtx.drawImage(canvas, 0, 0, tempCanvas.width, tempCanvas.height)
      
      // 放大回原尺寸（产生轻微模糊）
      ctx.clearRect(0, 0, width, height)
      ctx.drawImage(tempCanvas, 0, 0, width, height)
    }

    // 转换为base64图片
    const imageUrl = canvas.toDataURL('image/png')
    setCaptchaImage(imageUrl)
  }

  // 获取CAPTCHA
  const fetchCaptcha = async () => {
    setLoadingCaptcha(true)
    try {
      const response = await api.get(`/auth/captcha?sessionId=${sessionId || Date.now()}`)
      const text = response.data.captcha
      setCaptchaText(text)
      setSessionId(response.data.sessionId)
      setCaptchaInput('')
      // 生成验证码图片
      generateCaptchaImage(text)
    } catch (error) {
      toast.error('获取验证码失败，请重试')
    } finally {
      setLoadingCaptcha(false)
    }
  }

  // 组件加载时获取CAPTCHA
  useEffect(() => {
    fetchCaptcha()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!captchaInput) {
      toast.error('请输入图形验证码')
      return
    }

    setLoading(true)

    try {
      const identifier = loginType === 'phone' ? phone : email
      const user = await login(identifier, password, loginType, captchaInput, sessionId)
      toast.success('登录成功！')
      
      // 根据用户角色进行不同的路由跳转
      if (user?.role === 'admin') {
        router.push('/admin')
      } else {
        router.push('/')
      }
      
      // 登录成功后刷新验证码
      fetchCaptcha()
    } catch (error: any) {
      const errorMessage = loginType === 'phone' 
        ? '登录失败，请检查手机号和密码'
        : '登录失败，请检查邮箱和密码'
      const errorMsg = error.response?.data?.message || errorMessage
      toast.error(errorMsg)
      
      // 如果是验证码错误，只刷新验证码，不清空密码
      // 如果是其他错误（如密码错误），也刷新验证码，但保留密码
      if (errorMsg.includes('验证码') || errorMsg.includes('captcha')) {
        // 只清空验证码输入，保留密码和其他字段
        setCaptchaInput('')
        fetchCaptcha()
      } else {
        // 其他错误也刷新验证码，但保留密码
        fetchCaptcha()
      }
    } finally {
      setLoading(false)
    }
  }

  // 如果 AuthContext 还在加载，显示加载状态
  if (authLoading) {
    return (
      <div className="login-container">
        <div className="login-card loading">
          <div className="flex items-center justify-center py-12">
            <div className="text-center">
              <div className="loading-spinner mx-auto mb-4"></div>
              <p className="text-gray-600">正在加载...</p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="login-container">
      <div className="login-card">
        <div className="login-header">
          <h2 className="login-title">
            欢迎回来
          </h2>
          <p className="login-subtitle">
            或{' '}
            <Link href="/register">
              注册新账户
            </Link>
          </p>
        </div>
        
        <form onSubmit={handleSubmit}>
          {/* 登录方式切换 */}
          <div className="login-type-switch">
            <button
              type="button"
              className={`switch-btn ${loginType === 'email' ? 'active' : ''}`}
              onClick={() => {
                setLoginType('email')
                setEmail('')
                setPhone('')
              }}
            >
              <Mail className="h-4 w-4" />
              <span>邮箱登录</span>
            </button>
            <button
              type="button"
              className={`switch-btn ${loginType === 'phone' ? 'active' : ''}`}
              onClick={() => {
                setLoginType('phone')
                setEmail('')
                setPhone('')
              }}
            >
              <Phone className="h-4 w-4" />
              <span>手机号登录</span>
            </button>
          </div>

          <div className="form-group">
            <label htmlFor={loginType === 'phone' ? 'phone' : 'email'} className="form-label">
              {loginType === 'phone' ? '手机号' : '邮箱地址'}
            </label>
            <div className="input-container">
              {loginType === 'phone' ? (
                <>
                  <Phone className="input-icon h-5 w-5" />
                  <input
                    id="phone"
                    name="phone"
                    type="tel"
                    autoComplete="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="input-field"
                    placeholder="请输入手机号"
                    maxLength={11}
                  />
                </>
              ) : (
                <>
                  <Mail className="input-icon h-5 w-5" />
                  <input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="input-field"
                    placeholder="请输入邮箱地址"
                  />
                </>
              )}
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
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input-field"
                placeholder="请输入密码"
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
            <label className="form-label">图形验证码</label>
            <div className="captcha-container">
              <div className="captcha-display">
                <canvas ref={captchaCanvasRef} style={{ display: 'none' }} />
                {loadingCaptcha ? (
                  <div className="captcha-loading">
                    <RefreshCw className="h-5 w-5 animate-spin" />
                    <span>加载中...</span>
                  </div>
                ) : captchaImage ? (
                  <div 
                    className="captcha-image-wrapper"
                    onClick={fetchCaptcha}
                    title="点击刷新验证码"
                  >
                    <img 
                      src={captchaImage} 
                      alt="验证码" 
                      className="captcha-image"
                    />
                  </div>
                ) : null}
              </div>
              <input
                type="text"
                value={captchaInput}
                onChange={(e) => setCaptchaInput(e.target.value.toUpperCase())}
                className="captcha-input"
                placeholder="请输入验证码"
                maxLength={4}
                required
              />
            </div>
            <p className="form-hint">点击验证码图片可刷新（不区分大小写）</p>
          </div>

          {/* 忘记密码链接 */}
          <div className="forgot-password-link">
            <button
              type="button"
              onClick={() => setShowForgotPassword(true)}
              className="forgot-password-btn"
            >
              忘记密码？
            </button>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="login-button"
          >
            {loading ? (
              <>
                <span className="loading-spinner"></span>
                <span style={{ marginLeft: '0.5rem' }}>登录中...</span>
              </>
            ) : (
              '登录'
            )}
          </button>
        </form>
      </div>

      {/* 忘记密码模态框 */}
      {showForgotPassword && (
        <ForgotPasswordModal
          onClose={() => setShowForgotPassword(false)}
          onSuccess={() => {
            setShowForgotPassword(false)
            toast.success('密码重置成功，请使用新密码登录')
          }}
        />
      )}
    </div>
  )
}

// 忘记密码模态框组件
function ForgotPasswordModal({ onClose, onSuccess }: { onClose: () => void; onSuccess: () => void }) {
  const [resetType, setResetType] = useState<'email' | 'phone'>('phone')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [code, setCode] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [countdown, setCountdown] = useState(0)
  const [loading, setLoading] = useState(false)
  const [sendingCode, setSendingCode] = useState(false)

  // 倒计时
  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000)
      return () => clearTimeout(timer)
    }
  }, [countdown])

  // 发送验证码
  const handleSendCode = async () => {
    if (resetType === 'email') {
      if (!email) {
        toast.error('请输入邮箱地址')
        return
      }

      // 验证邮箱格式
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
      if (!emailRegex.test(email)) {
        toast.error('邮箱格式不正确')
        return
      }
    } else {
      if (!phone) {
        toast.error('请输入手机号')
        return
      }

      // 验证手机号格式
      const phoneRegex = /^1[3-9]\d{9}$/
      if (!phoneRegex.test(phone)) {
        toast.error('手机号格式不正确')
        return
      }
    }

    setSendingCode(true)
    try {
      // 发送验证码
      const response = await api.post('/auth/forgot-password/send-code', {
        email: resetType === 'email' ? email : undefined,
        phone: resetType === 'phone' ? phone : undefined,
        resetType
      })
      toast.success(response.data.message || '验证码已发送')
      
      // 开发环境显示验证码
      if (response.data.code) {
        toast.success(`开发环境验证码: ${response.data.code}`, { duration: 10000 })
      }
      
      setCountdown(60) // 60秒倒计时
    } catch (error: any) {
      toast.error(error.response?.data?.message || '发送验证码失败')
    } finally {
      setSendingCode(false)
    }
  }

  // 重置密码
  const handleResetPassword = async () => {
    if ((resetType === 'email' ? !email : !phone) || !code || !newPassword || !confirmPassword) {
      toast.error('请填写所有必填字段')
      return
    }

    // 验证密码格式：9-20位，包含大小写字母和数字
    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{9,20}$/
    if (!passwordRegex.test(newPassword)) {
      toast.error('密码必须为包含大小写字母和数字的9-20位的组合')
      return
    }

    if (newPassword !== confirmPassword) {
      toast.error('两次输入的密码不一致')
      return
    }

    setLoading(true)
    try {
      await api.post('/auth/forgot-password/reset', {
        email: resetType === 'email' ? email : undefined,
        phone: resetType === 'phone' ? phone : undefined,
        code,
        newPassword,
        resetType
      })
      onSuccess()
    } catch (error: any) {
      toast.error(error.response?.data?.message || '重置密码失败')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content forgot-password-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="modal-title">忘记密码</h3>
          <button className="modal-close" onClick={onClose}>
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="modal-body">
          <form onSubmit={(e) => { e.preventDefault(); handleResetPassword(); }}>
              {/* 找回方式切换 */}
              <div className="login-type-switch">
              <button
                type="button"
                className={`switch-btn ${resetType === 'phone' ? 'active' : ''}`}
                onClick={() => {
                  setResetType('phone')
                  setEmail('')
                  setPhone('')
                }}
              >
                <Phone className="h-4 w-4" />
                <span>手机号找回</span>
              </button>
                <button
                  type="button"
                  className={`switch-btn ${resetType === 'email' ? 'active' : ''}`}
                  onClick={() => {
                    setResetType('email')
                    setEmail('')
                    setPhone('')
                  }}
                >
                  <Mail className="h-4 w-4" />
                  <span>邮箱找回</span>
                </button>
              </div>

            {/* 手机号/邮箱输入 */}
              <div className="form-group">
                <div className="input-container">
                  {resetType === 'phone' ? (
                    <>
                      <Phone className="input-icon h-5 w-5" />
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="input-field"
                      placeholder="请输入手机号"
                        maxLength={11}
                        required
                      />
                    </>
                  ) : (
                    <>
                      <Mail className="input-icon h-5 w-5" />
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="input-field"
                      placeholder="请输入邮箱地址"
                        required
                      />
                    </>
                  )}
                </div>
                <p className="form-hint">
                {resetType === 'phone' ? '请输入正确的手机号格式' : '请输入正确的邮箱格式'}
                </p>
              </div>

            {/* 验证码输入 */}
              <div className="form-group">
              <div className="input-container verification-code-container">
                <MessageCircle className="input-icon h-5 w-5" />
                  <input
                    type="text"
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  className="input-field verification-code-input"
                  placeholder="请输入验证码"
                    maxLength={6}
                    required
                  />
                <button
                  type="button"
                  onClick={handleSendCode}
                  disabled={sendingCode || (resetType === 'email' ? !email : !phone) || countdown > 0}
                  className="get-verification-code-btn"
                >
                  {sendingCode ? '发送中...' : countdown > 0 ? `${countdown}秒` : '获取验证码'}
                </button>
                </div>
              <p className="form-hint">验证码有效期为5分钟</p>
              </div>

            {/* 新密码输入 */}
              <div className="form-group">
                <div className="input-container">
                  <Lock className="input-icon h-5 w-5" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="input-field"
                  placeholder="请输入新密码"
                    required
                  />
                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                  </button>
                </div>
              <p className="form-hint">密码必须为包含大小写字母和数字的9-20位的组合</p>
              </div>

            {/* 确认新密码输入 */}
              <div className="form-group">
                <div className="input-container">
                  <Lock className="input-icon h-5 w-5" />
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="input-field"
                  placeholder="请确认新密码"
                    required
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

            {/* 提交按钮 */}
                <button
              type="submit"
              disabled={loading || (resetType === 'email' ? !email : !phone) || !code || !newPassword || !confirmPassword}
              className="submit-btn"
                >
              {loading ? '提交中...' : '提交'}
                </button>
          </form>
        </div>
      </div>
    </div>
  )
}
