# FundMe 前端

基于区块链的捐赠系统前端，使用 Next.js + React + Tailwind CSS + axios 技术栈。

## 功能特性

- 🔐 用户注册、登录、登出
- 📋 显示捐赠项目列表和项目详情
- 💰 用户可以输入金额捐赠，通过 API 提交
- 📊 显示用户的捐赠记录
- 🏆 展示用户捐赠获得的数字证书

## 技术栈

- **框架**: Next.js 14 (App Router)
- **UI库**: React 18
- **样式**: Tailwind CSS
- **HTTP客户端**: Axios
- **表单处理**: React Hook Form
- **通知**: React Hot Toast
- **图标**: Lucide React
- **类型检查**: TypeScript

## 项目结构

```
frontend/
├── app/                    # Next.js App Router 页面
│   ├── globals.css        # 全局样式
│   ├── layout.tsx         # 根布局
│   ├── page.tsx           # 首页
│   ├── login/             # 登录页面
│   ├── register/          # 注册页面
│   ├── profile/           # 个人中心页面
│   └── projects/[id]/     # 项目详情页面
├── components/            # React 组件
│   ├── Navbar.tsx         # 导航栏组件
│   ├── Hero.tsx           # 首页英雄区域
│   ├── ProjectList.tsx    # 项目列表组件
│   └── DonationModal.tsx  # 捐赠模态框组件
├── contexts/              # React Context
│   └── AuthContext.tsx    # 认证上下文
├── lib/                   # 工具库
│   └── api.ts            # API 客户端配置
└── 配置文件...
```

## 组件说明

### 核心组件

1. **AuthContext** (`contexts/AuthContext.tsx`)
   - 管理用户认证状态
   - 提供登录、注册、登出功能
   - 自动处理 token 存储和 API 请求头

2. **Navbar** (`components/Navbar.tsx`)
   - 网站导航栏
   - 响应式设计，支持移动端菜单
   - 显示用户信息和退出登录功能

3. **Hero** (`components/Hero.tsx`)
   - 首页英雄区域
   - 展示平台特色和功能亮点
   - 渐变背景设计

4. **ProjectList** (`components/ProjectList.tsx`)
   - 项目列表展示
   - 支持分类筛选
   - 显示项目进度和统计信息
   - 响应式网格布局

5. **DonationModal** (`components/DonationModal.tsx`)
   - 捐赠模态框
   - 预设金额选择
   - 自定义金额输入
   - 留言功能
   - 实时确认信息

### 页面组件

1. **首页** (`app/page.tsx`)
   - 需要登录才能访问
   - 展示英雄区域和项目列表

2. **登录页** (`app/login/page.tsx`)
   - 用户登录表单
   - 密码显示/隐藏切换
   - 表单验证和错误处理

3. **注册页** (`app/register/page.tsx`)
   - 用户注册表单
   - 密码确认验证
   - 表单验证和错误处理

4. **项目详情页** (`app/projects/[id]/page.tsx`)
   - 动态路由显示项目详情
   - 项目进度展示
   - 捐赠按钮和模态框

5. **个人中心页** (`app/profile/page.tsx`)
   - 用户信息展示
   - 捐赠记录列表
   - 数字证书展示
   - 统计信息

## API 集成

### API 客户端 (`lib/api.ts`)
- 基于 Axios 的 HTTP 客户端
- 自动处理认证 token
- 请求/响应拦截器
- 错误处理和自动重定向

### 主要 API 端点
- `POST /auth/register` - 用户注册
- `POST /auth/login` - 用户登录
- `POST /auth/logout` - 用户登出
- `GET /auth/me` - 获取当前用户信息
- `GET /projects` - 获取项目列表
- `GET /projects/:id` - 获取项目详情
- `POST /donations` - 创建捐赠
- `GET /user/donations` - 获取用户捐赠记录
- `GET /user/certificates` - 获取用户数字证书

## 样式系统

### Tailwind CSS 配置
- 自定义颜色主题 (primary, secondary)
- 响应式设计支持
- 组件类名定义

### 自定义组件类
- `.btn-primary` - 主要按钮样式
- `.btn-secondary` - 次要按钮样式
- `.input-field` - 输入框样式
- `.card` - 卡片容器样式

## 开发指南

### 安装依赖
```bash
npm install
```

### 开发模式
```bash
npm run dev
```

### 构建生产版本
```bash
npm run build
npm start
```

### 环境变量
创建 `.env.local` 文件：
```
NEXT_PUBLIC_API_URL=http://localhost:3001/api
```

## 特性亮点

1. **现代化 UI 设计**
   - 使用 Tailwind CSS 实现响应式设计
   - 优雅的动画和过渡效果
   - 直观的用户界面

2. **完整的认证系统**
   - JWT token 管理
   - 自动登录状态检查
   - 安全的登出机制

3. **优秀的用户体验**
   - 加载状态指示
   - 错误处理和用户反馈
   - 表单验证和实时反馈

4. **区块链集成准备**
   - 捐赠记录包含交易哈希
   - 数字证书系统
   - 透明的捐赠流程

5. **响应式设计**
   - 移动端友好的界面
   - 自适应布局
   - 触摸友好的交互

## 部署说明

1. 确保后端 API 服务正在运行
2. 配置正确的 API URL 环境变量
3. 构建并部署到支持 Node.js 的平台

## 注意事项

- 需要配合后端 API 服务使用
- 确保 CORS 配置正确
- 生产环境需要配置 HTTPS
- 建议使用 CDN 加速静态资源







