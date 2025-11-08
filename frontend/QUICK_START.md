# FundMe 前端快速启动指南

## 系统要求

- Node.js 18+ 
- npm 或 yarn

## 快速启动

### Windows 用户
双击运行 `start.bat` 文件，或在命令行中执行：
```bash
start.bat
```

### Linux/Mac 用户
在终端中执行：
```bash
chmod +x start.sh
./start.sh
```

### 手动启动
如果自动启动脚本不工作，可以手动执行以下步骤：

1. **安装依赖**
```bash
npm install
```

2. **创建环境变量文件**
创建 `.env.local` 文件，内容如下：
```
NEXT_PUBLIC_API_URL=http://localhost:3001/api
```

3. **启动开发服务器**
```bash
npm run dev
```

4. **访问应用**
打开浏览器访问 http://localhost:3000

## 功能测试

启动后，您可以：

1. **注册新用户** - 访问 http://localhost:3000/register
2. **登录系统** - 访问 http://localhost:3000/login  
3. **浏览项目** - 登录后查看首页项目列表
4. **查看个人中心** - 点击导航栏的"个人中心"

## 注意事项

- 确保后端 API 服务在 http://localhost:3001 运行
- 如果遇到端口冲突，可以修改 `package.json` 中的启动脚本
- 首次访问需要注册账户才能使用完整功能

## 常见问题

**Q: 启动时提示端口被占用**
A: 修改 `package.json` 中的 dev 脚本为 `"dev": "next dev -p 3001"`

**Q: 无法连接到后端 API**
A: 检查后端服务是否启动，以及 `.env.local` 中的 API URL 是否正确

**Q: 页面显示空白**
A: 检查浏览器控制台是否有错误信息，确保所有依赖都已正确安装









