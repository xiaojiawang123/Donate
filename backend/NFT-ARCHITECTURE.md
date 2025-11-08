# NFT 架构设计

## 核心概念

将NFT生成分为两个阶段：
1. **框架阶段**：创建活动时生成基础框架
2. **完整阶段**：捐赠后生成包含具体信息的完整NFT

## 工作流程

### 1. 创建活动
```javascript
// 生成框架元数据 → 上传IPFS → 获取CID → 创建活动
const frameworkCID = await generateFrameworkMetadata(campaignData);
await contract.createCampaign(description, amount, days, frameworkCID);
```

### 2. 用户捐赠
```javascript
// 捐赠时使用框架CID铸造NFT
await contract.donateETH(campaignId, { value: amount });
// 合约自动铸造NFT，使用框架CID作为占位符
```

### 3. 后台更新
```javascript
// 监听事件 → 生成完整元数据 → 更新NFT
contract.on('DonationNFTMinted', async (tokenId, donor) => {
    const completeCID = await generateCompleteMetadata(tokenId, donationData);
    await contract.updateNFTMetadata(tokenId, completeCID);
});
```

## 合约变更

### 新增字段
```solidity
struct Campaign {
    // ... 现有字段
    string nftFrameworkCID;   // NFT框架的IPFS CID
}
```

### 新增函数
```solidity
// 更新NFT元数据
function updateNFTMetadata(uint256 _tokenId, string memory _newMetadataCID) external onlyAdmin

// 批量更新
function batchUpdateNFTMetadata(uint256[] memory _tokenIds, string[] memory _newMetadataCIDs) external onlyAdmin

// 获取框架CID
function getCampaignNFTFrameworkCID(uint256 _campaignId) external view returns (string memory)
```

## 优势

- **降低成本**：链上只存储框架CID
- **提高性能**：异步处理元数据生成
- **增强灵活性**：支持动态更新NFT内容
- **批量操作**：支持批量更新多个NFT

## 使用示例

```javascript
// 初始化服务
const nftService = new NFTMetadataService(contractAddress, signer);

// 创建活动时生成框架
const frameworkCID = await nftService.generateNFTFramework(campaignData);

// 监听并自动更新NFT
await nftService.listenAndUpdateMetadata();
```

