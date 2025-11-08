const { ethers } = require("hardhat");

async function main() {
  console.log("🚀 启动Sepolia测试网连接...");
  
  try {
    // 检查网络连接
    const network = await ethers.provider.getNetwork();
    console.log(`📡 已连接到: ${network.name} (Chain ID: ${network.chainId})`);
    
    // 检查账户
    const [deployer] = await ethers.getSigners();
    console.log(`👤 部署账户: ${deployer.address}`);
    
    // 检查余额
    const balance = await ethers.provider.getBalance(deployer.address);
    console.log(`💰 账户余额: ${ethers.formatEther(balance)} ETH`);
    
    if (balance < ethers.parseEther("0.01")) {
      console.log("⚠️  余额不足，请获取Sepolia测试网ETH");
      console.log("🔗 获取地址: https://sepoliafaucet.com/");
    }
    
    console.log("✅ Sepolia网络连接成功！");
    console.log("�� 保持连接状态...");
    
    // 保持脚本运行，定期检查连接
    setInterval(async () => {
      try {
        const blockNumber = await ethers.provider.getBlockNumber();
        console.log(`⏰ 当前区块: ${blockNumber}`);
      } catch (error) {
        console.log("❌ 网络连接异常");
      }
    }, 60000); // 每分钟检查一次
    
  } catch (error) {
    console.error("❌ 连接Sepolia网络失败:", error.message);
    process.exit(1);
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
