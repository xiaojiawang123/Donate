# NFT 架构设计说明

## 概述

本项目的NFT系统采用了链上+链下混合架构，将NFT的生成过程分为两个阶段：

1. **框架阶段**：创建募捐活动时生成NFT框架
2. **完整阶段**：用户捐赠后生成包含具体信息的完整NFT

## 架构优势

### 🚀 性能优化
- **链上存储最小化**：只存储框架CID，减少gas消耗
- **批量处理**：后台服务可以批量更新NFT元数据
- **异步处理**：元数据生成和更新在链下进行

### 💰 成本控制
- **降低铸造成本**：NFT铸造时只使用框架CID
- **减少存储费用**：详细的捐赠信息存储在链下
- **批量更新**：支持批量更新多个NFT的元数据

### 🔄 灵活性
- **动态内容**：可以随时更新NFT的元数据
- **丰富信息**：链下可以存储更丰富的元数据内容
- **版本控制**：支持NFT元数据的版本管理

## 工作流程

### 1. 创建募捐活动
```javascript
// 1. 生成NFT框架元数据
const frameworkMetadata = {
    name: "帮助贫困学生 Donation Badge",
    description: "A donation badge for 帮助贫困学生",
    image: "data:image/svg+xml;base64,...",
    attributes: [
        { trait_type: "Campaign", value: "帮助贫困学生" },
        { trait_type: "Type", value: "Framework" }
    ]
};

// 2. 上传到IPFS获取CID
const frameworkCID = await uploadToIPFS(frameworkMetadata);

// 3. 创建募捐活动（链上存储框架CID）
await contract.createCampaign(
    description,
    targetAmount,
    durationInDays,
    frameworkCID  // 框架CID
);
```

### 2. 用户捐赠
```javascript
// 用户捐赠时，合约自动铸造NFT
await contract.donateETH(campaignId, { value: donationAmount });

// 合约内部：
// 1. 记录捐赠信息
// 2. 铸造NFT（使用框架CID作为占位符）
// 3. 触发 DonationNFTMinted 事件
```

### 3. 后台服务处理
```javascript
// 监听NFT铸造事件
contract.on('DonationNFTMinted', async (tokenId, donor, frameworkCID) => {
    // 1. 获取捐赠证明信息
    const certificate = await contract.getCertificate(certificateId);
    
    // 2. 生成完整元数据
    const completeMetadata = {
        name: "帮助贫困学生 Donation Badge #1",
        description: "This NFT represents a donation of 0.1 ETH to 帮助贫困学生",
        image: "data:image/svg+xml;base64,...",
        attributes: [
            { trait_type: "Donor", value: donor },
            { trait_type: "Amount", value: "0.1 ETH" },
            { trait_type: "Campaign", value: "帮助贫困学生" },
            { trait_type: "Donation Date", value: "2024-01-01T00:00:00.000Z" },
            { trait_type: "Certificate ID", value: "1" }
        ]
    };
    
    // 3. 上传完整元数据到IPFS
    const completeCID = await uploadToIPFS(completeMetadata);
    
    // 4. 更新NFT元数据URI
    await contract.updateNFTMetadata(tokenId, completeCID);
});
```

## 合约接口

### 创建活动
```solidity
function createCampaign(
    string memory _description,
    uint256 _targetAmount,
    uint256 _durationInDays,
    string memory _nftFrameworkCID  // 新增：NFT框架CID
) external
```

### 捐赠
```solidity
function donateETH(uint256 _campaignId) external payable
// 移除了 _cid 参数，现在使用活动的框架CID
```

### 元数据管理
```solidity
// 更新单个NFT元数据
function updateNFTMetadata(uint256 _tokenId, string memory _newMetadataCID) external onlyAdmin

// 批量更新NFT元数据
function batchUpdateNFTMetadata(uint256[] memory _tokenIds, string[] memory _newMetadataCIDs) external onlyAdmin

// 获取活动的NFT框架CID
function getCampaignNFTFrameworkCID(uint256 _campaignId) external view returns (string memory)
```

## 事件

```solidity
// NFT铸造事件
event DonationNFTMinted(uint256 indexed tokenId, address indexed donor, string tokenURI);

// 元数据更新事件
event NFTMetadataUpdated(uint256 indexed tokenId, string newMetadataCID);
event BatchNFTMetadataUpdated(uint256[] tokenIds, string[] newMetadataCIDs);
```

## 使用示例

### 启动NFT元数据服务
```javascript
const NFTMetadataService = require('./services/nft-metadata-service');

const nftService = new NFTMetadataService(contractAddress, signer);
await nftService.initialize();

// 开始监听事件
await nftService.listenAndUpdateMetadata();
```

### 运行完整工作流程
```bash
# 运行示例脚本
node scripts/nft-workflow-example.js
```

## 部署注意事项

1. **管理员权限**：确保合约部署者具有管理员权限
2. **IPFS配置**：配置真实的IPFS客户端（如Pinata）
3. **事件监听**：确保后台服务能够监听区块链事件
4. **错误处理**：实现完善的错误处理和重试机制

## 扩展功能

### 支持的扩展
- **元数据版本控制**：记录NFT元数据的更新历史
- **批量操作**：支持批量创建和更新NFT
- **元数据模板**：提供多种NFT元数据模板
- **动态属性**：根据捐赠金额动态调整NFT属性

### 未来优化
- **Layer2支持**：在Layer2网络上部署以进一步降低成本
- **IPFS集群**：使用IPFS集群提高数据可用性
- **元数据缓存**：实现元数据缓存机制提高访问速度

