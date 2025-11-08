'use client'

import { Heart, Users, DollarSign, Award, Sparkles, ArrowRight, Star } from 'lucide-react'
import './Hero.css'

export default function Hero() {
  return (
    <div className="hero-container">
      {/* 动态背景 */}
      <div className="hero-background">
        <div className="hero-bg-gradient"></div>
        <div className="hero-floating-shapes">
          <div className="shape shape-1"></div>
          <div className="shape shape-2"></div>
          <div className="shape shape-3"></div>
          <div className="shape shape-4"></div>
          <div className="shape shape-5"></div>
        </div>
        <div className="hero-grid-overlay"></div>
      </div>

      <div className="hero-content">
        {/* 主标题区域 */}
        <div className="hero-header">
          <div className="hero-badge">
            <Star className="hero-badge-icon" />
            <span>基于区块链技术</span>
          </div>
          
          <h1 className="hero-title">
            <span className="hero-title-line">透明捐赠平台</span>
            <span className="hero-title-highlight">让爱心更有价值</span>
          </h1>
          
          <p className="hero-subtitle">
            通过区块链技术确保每一笔捐赠的
            <span className="hero-subtitle-highlight">透明度和可追溯性</span>
            <br />
            让爱心传递更加
            <span className="hero-subtitle-highlight">安全可靠</span>
          </p>

          
        </div>

        {/* 特性卡片 */}
        <div className="hero-features">
          <div className="hero-feature-card">
            <div className="hero-feature-icon">
              <Heart className="hero-feature-icon-svg" />
              <div className="hero-feature-glow"></div>
            </div>
            <div className="hero-feature-content">
              <h3 className="hero-feature-title">透明捐赠</h3>
              <p className="hero-feature-description">
                每一笔捐赠都在区块链上记录，确保完全透明可追溯
              </p>
            </div>
            <div className="hero-feature-decoration">
              <Sparkles className="hero-decoration-icon" />
            </div>
          </div>
          
          <div className="hero-feature-card">
            <div className="hero-feature-icon">
              <Award className="hero-feature-icon-svg" />
              <div className="hero-feature-glow"></div>
            </div>
            <div className="hero-feature-content">
              <h3 className="hero-feature-title">数字证书</h3>
              <p className="hero-feature-description">
                获得独特的数字证书，永久记录您的善举和贡献
              </p>
            </div>
            <div className="hero-feature-decoration">
              <Sparkles className="hero-decoration-icon" />
            </div>
          </div>
          
          <div className="hero-feature-card">
            <div className="hero-feature-icon">
              <Users className="hero-feature-icon-svg" />
              <div className="hero-feature-glow"></div>
            </div>
            <div className="hero-feature-content">
              <h3 className="hero-feature-title">社区共建</h3>
              <p className="hero-feature-description">
                加入爱心社区，共同创造更美好的世界和未来
              </p>
            </div>
            <div className="hero-feature-decoration">
              <Sparkles className="hero-decoration-icon" />
            </div>
          </div>
        </div>

        {/* 统计数据 */}
        <div className="hero-stats">
          <div className="hero-stat-item">
            <div className="hero-stat-number">10,000+</div>
            <div className="hero-stat-label">成功项目</div>
          </div>
          <div className="hero-stat-item">
            <div className="hero-stat-number">$2.5M</div>
            <div className="hero-stat-label">总捐赠金额</div>
          </div>
          <div className="hero-stat-item">
            <div className="hero-stat-number">50,000+</div>
            <div className="hero-stat-label">爱心用户</div>
          </div>
        </div>
      </div>
    </div>
  )
}

