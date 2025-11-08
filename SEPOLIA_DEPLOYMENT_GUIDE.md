# Sepolia 测试网部署指南

## 问题说明

`DonationRecords.tsx` 组件无法获取数据的原因是合约还没有部署到 Sepolia 测试网。

## 解决方案

### 1. 创建环境变量文件

在 `backend` 目录下创建 `.env` 文件：

```bash
# 私钥（用于部署合约）
PRIVATE_KEY=your_private_key_here

# Infura API Key（用于连接Sepolia网络）
INFURA_API_KEY=your_infura_api_key_here

# Etherscan API Key（用于验证合约）
ETHERSCAN_API_KEY=your_etherscan_api_key_here

# 部署后的合约地址（部署后更新）
NEXT_PUBLIC_FUNDME_PLATFORM_ADDRESS=0x0000000000000000000000000000000000000000
NEXT_PUBLIC_FUNDME_TOKEN_ADDRESS=0x0000000000000000000000000000000000000000

# MongoDB 连接字符串
MONGODB_URI=mongodb://localhost:27017/fundme

# JWT 密钥
JWT_SECRET=your_jwt_secret_here
```

### 2. 获取 Sepolia ETH

1. 访问 [Sepolia Faucet](https://sepoliafaucet.com/)
2. 输入你的钱包地址
3. 获取测试 ETH（用于支付 gas 费）

### 3. 部署合约到 Sepolia

```bash
cd backend
npm run deploy:sepolia
```

### 4. 更新环境变量

部署完成后，更新 `.env` 文件中的合约地址：

```bash
NEXT_PUBLIC_FUNDME_PLATFORM_ADDRESS=部署后的合约地址
NEXT_PUBLIC_FUNDME_TOKEN_ADDRESS=代币合约地址
```

### 5. 测试连接

```bash
# 测试 Sepolia 连接和合约
npm run test:connection
```

### 6. 重启服务

```bash
# 重启后端服务
npm run server

# 重启前端服务
cd ../frontend
npm run dev
```

## 临时解决方案

如果暂时无法部署到 Sepolia，可以：

1. 使用 Hardhat 本地网络进行测试
2. 或者修改代码使用模拟数据

## 验证部署

部署成功后，你应该能在浏览器控制台看到：
- ✅ 已连接到 Sepolia 测试网 (Chain ID: 11155111)
- 🔗 使用 Sepolia 合约地址: [你的合约地址]
- 区块链统计数据
- 真实的捐赠记录数据

### 检查数据来源

1. **仪表盘数据** - 所有统计数据都来自 Sepolia 测试网
2. **捐赠记录** - 显示真实的链上交易记录
3. **项目信息** - 从智能合约获取项目状态
4. **代币信息** - 显示真实的代币供应量和捐赠量

### 网络验证

系统会自动验证：
- 网络连接是否为 Sepolia 测试网 (Chain ID: 11155111)
- 合约地址是否为有效的 Sepolia 地址
- RPC 连接是否正常

## 注意事项

- 确保有足够的 Sepolia ETH 支付 gas 费
- 部署需要等待 5 个区块确认
- 合约验证是可选的，但建议进行验证
