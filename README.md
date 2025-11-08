# FundMe - 区块链众筹平台

一个基于区块链技术的去中心化众筹平台，支持用户创建项目、进行捐赠和管理资金。

## 🚀 快速开始

### 1. 安装依赖

```bash
npm run install:all
```

### 2. 安装并启动 MongoDB

#### Windows
1. 下载并安装 [MongoDB Community Server](https://www.mongodb.com/try/download/community)
2. 启动 MongoDB 服务

#### macOS
```bash
brew install mongodb-community
brew services start mongodb-community
```

#### Linux
```bash
sudo apt install mongodb
sudo systemctl start mongodb
```

### 3. 初始化数据库

```bash
npm run init-db
```

这将创建：
- 管理员账户：`admin@fundme.com` / `admin123`
- 测试账户：`user@fundme.com` / `user123`
- 3个示例项目
- 3笔示例捐赠

### 4. 启动所有服务

```bash
npm run dev
```

这将同时启动：
- 区块链节点 (端口 8545)
- API 服务器 (端口 3001)
- 前端应用 (端口 3000)

### 5. 访问应用

- 前端：http://localhost:3000
- API 健康检查：http://localhost:3001/api/health
- 区块链节点：http://localhost:8545

## 📁 项目结构

```
FundMe/
├── backend/                 # 后端服务
│   ├── contracts/          # 智能合约
│   ├── services/           # API 服务器
│   ├── deploy/             # 部署脚本
│   └── package.json
├── frontend/               # 前端应用
│   ├── src/
│   │   ├── components/     # React 组件
│   │   ├── contexts/       # React Context
│   │   ├── contracts/      # 合约信息
│   │   └── pages/          # 页面组件
│   └── package.json
└── package.json
```

## 🔧 技术栈

### 后端
- **区块链**: Hardhat + Solidity
- **API 服务器**: Express.js + MongoDB
- **认证**: JWT + bcrypt
- **数据库**: MongoDB + Mongoose

### 前端
- **框架**: Next.js 14 + React 18
- **样式**: Tailwind CSS
- **状态管理**: React Context
- **区块链交互**: ethers.js

## 🔐 安全配置

### JWT 密钥
项目使用了一个安全的 JWT 密钥用于用户认证。在生产环境中，请确保：

1. 设置环境变量 `JWT_SECRET`
2. 使用强密码生成器生成密钥
3. 定期轮换密钥

### MongoDB 连接
默认连接到本地 MongoDB 实例。生产环境请：

1. 使用 MongoDB Atlas 或其他云服务
2. 设置环境变量 `MONGODB_URI`
3. 配置适当的访问权限

### 邮件发送配置（忘记密码功能）
系统支持通过邮件发送验证码。在 `backend` 目录下的 `.env` 文件中配置以下环境变量：

```bash
# SMTP 邮件服务器配置
SMTP_HOST=smtp.example.com          # SMTP服务器地址（如：smtp.gmail.com, smtp.qq.com）
SMTP_PORT=587                        # SMTP端口（通常为587或465）
SMTP_SECURE=false                    # 是否使用SSL（465端口设为true，587端口设为false）
SMTP_USER=your_email@example.com     # 发送邮件的邮箱账号
SMTP_PASS=your_email_password       # 邮箱密码或应用专用密码
SMTP_FROM=noreply@example.com       # 发件人邮箱（可选，默认使用SMTP_USER）
```

**常见邮箱服务商配置示例：**

- **Gmail**: 
  - SMTP_HOST=smtp.gmail.com
  - SMTP_PORT=587
  - SMTP_SECURE=false
  - 需要使用[应用专用密码](https://support.google.com/accounts/answer/185833)

- **QQ邮箱**:
  - SMTP_HOST=smtp.qq.com
  - SMTP_PORT=587
  - SMTP_SECURE=false
  - 需要开启SMTP服务并获取授权码

- **163邮箱**:
  - SMTP_HOST=smtp.163.com
  - SMTP_PORT=465
  - SMTP_SECURE=true
  - 需要开启SMTP服务并获取授权码

**注意**：如果不配置SMTP环境变量，系统会在开发环境下将验证码输出到控制台，方便调试。

## 📊 功能特性

### 用户管理
- ✅ 用户注册/登录
- ✅ JWT 身份认证
- ✅ 角色权限管理
- ✅ 用户资料管理

### 项目管理
- ✅ 创建/编辑/删除项目
- ✅ 项目分类和搜索
- ✅ 项目状态管理
- ✅ 图片上传支持

### 捐赠系统
- ✅ 创建捐赠记录
- ✅ 捐赠留言功能
- ✅ 实时更新项目进度
- ✅ 捐赠历史记录

### 区块链集成
- ✅ 智能合约部署
- ✅ 链上捐赠记录
- ✅ MetaMask 钱包集成
- ✅ 交易状态跟踪

### 管理员功能
- ✅ 用户管理
- ✅ 项目审核
- ✅ 统计数据
- ✅ 角色权限控制

## 🛠️ 开发命令

```bash
# 安装所有依赖
npm run install:all

# 启动区块链节点
npm run backend

# 启动 API 服务器
npm run server

# 启动前端应用
npm run frontend

# 部署智能合约
npm run deploy

# 初始化数据库
npm run init-db

# 一键启动所有服务
npm run dev
```

## 🔍 故障排除

### MongoDB 连接失败
1. 确保 MongoDB 服务正在运行
2. 检查端口是否正确 (默认 27017)
3. 验证数据库名称和权限

### 区块链节点问题
1. 检查端口 8545 是否被占用
2. 确保 MetaMask 连接到正确的网络
3. 验证合约地址是否正确

### API 服务器问题
1. 检查端口 3001 是否可用
2. 验证 JWT 密钥配置
3. 确保所有依赖已安装

## 📝 许可证

MIT License

## 🤝 贡献

欢迎提交 Issue 和 Pull Request！
