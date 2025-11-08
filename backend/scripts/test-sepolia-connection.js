const { ethers } = require('ethers');
require('dotenv').config();

async function testSepoliaConnection() {
  console.log('🧪 测试 Sepolia 测试网连接...\n');
  
  try {
    // 创建 provider
    const rpcUrl = 'https://rpc.sepolia.org';
    const provider = new ethers.JsonRpcProvider(rpcUrl, {
      timeout: 30000,
      pollingInterval: 1000
    });
    
    // 验证网络
    const network = await provider.getNetwork();
    const expectedChainId = 11155111n;
    
    console.log(`📡 网络信息:`);
    console.log(`   - 名称: ${network.name}`);
    console.log(`   - Chain ID: ${network.chainId}`);
    console.log(`   - 期望 Chain ID: ${expectedChainId}`);
    
    if (network.chainId !== expectedChainId) {
      throw new Error(`❌ 网络不匹配: 期望 Sepolia (${expectedChainId}), 实际 ${network.name} (${network.chainId})`);
    }
    
    console.log('✅ 网络验证通过 - 已连接到 Sepolia 测试网\n');
    
    // 检查合约地址
    const contractAddress = process.env.NEXT_PUBLIC_FUNDME_PLATFORM_ADDRESS;
    
    if (!contractAddress) {
      console.log('⚠️  未配置合约地址 (NEXT_PUBLIC_FUNDME_PLATFORM_ADDRESS)');
      console.log('   请部署合约后设置环境变量\n');
      return;
    }
    
    if (contractAddress === '0x5FbDB2315678afecb367f032d93F642f64180aa3') {
      console.log('⚠️  检测到 Hardhat 本地地址，请使用 Sepolia 部署的合约地址\n');
      return;
    }
    
    console.log(`🔗 合约地址: ${contractAddress}`);
    
    // 检查合约是否存在
    const code = await provider.getCode(contractAddress);
    if (code === '0x') {
      console.log('❌ 合约地址无效或未部署');
      return;
    }
    
    console.log('✅ 合约验证通过 - 合约已部署\n');
    
    // 测试合约调用
    const contractABI = [
      "function nextCampaignId() view returns (uint256)",
      "function getPlatformStats() view returns (uint256, uint256, uint256, uint256)"
    ];
    
    const contract = new ethers.Contract(contractAddress, contractABI, provider);
    
    try {
      const nextCampaignId = await contract.nextCampaignId();
      const [totalCampaigns, totalDonationCount, totalTokenSupply, totalTokenDonations] = await contract.getPlatformStats();
      
      console.log('📊 合约数据:');
      console.log(`   - 下一个活动 ID: ${nextCampaignId.toString()}`);
      console.log(`   - 总活动数: ${totalCampaigns.toString()}`);
      console.log(`   - 总捐赠次数: ${totalDonationCount.toString()}`);
      console.log(`   - 代币总供应量: ${ethers.formatEther(totalTokenSupply)} FMT`);
      console.log(`   - 代币捐赠总额: ${ethers.formatEther(totalTokenDonations)} FMT`);
      
      console.log('\n🎉 Sepolia 连接测试完成 - 所有功能正常！');
      
    } catch (contractError) {
      console.log('❌ 合约调用失败:', contractError.message);
    }
    
  } catch (error) {
    console.error('❌ 连接测试失败:', error.message);
    process.exit(1);
  }
}

// 运行测试
testSepoliaConnection().catch(console.error);










