const { ethers } = require('hardhat');
const NFTMetadataService = require('../services/nft-metadata-service');

async function main() {
    console.log('🚀 开始NFT工作流程示例...\n');

    // 获取部署的合约地址（这里需要替换为实际地址）
    const contractAddress = '0x...'; // 替换为实际部署的合约地址
    
    // 获取签名者
    const [deployer] = await ethers.getSigners();
    console.log('使用账户:', deployer.address);

    // 初始化NFT元数据服务
    const nftService = new NFTMetadataService(contractAddress, deployer);
    await nftService.initialize();

    // 1. 创建募捐活动时生成NFT框架
    console.log('\n📋 步骤1: 创建募捐活动并生成NFT框架...');
    const campaignData = {
        title: "帮助贫困学生",
        description: "为贫困学生提供教育资金支持",
        targetAmount: ethers.parseEther("10"),
        durationInDays: 30
    };

    // 生成NFT框架元数据并上传到IPFS
    const frameworkCID = await nftService.generateNFTFramework(campaignData);
    console.log('✅ NFT框架CID:', frameworkCID);

    // 创建募捐活动（使用框架CID）
    const Donation = await ethers.getContractFactory('Donation');
    const donationContract = Donation.attach(contractAddress).connect(deployer);
    
    const createTx = await donationContract.createCampaign(
        campaignData.description,
        campaignData.targetAmount,
        campaignData.durationInDays,
        frameworkCID
    );
    await createTx.wait();
    console.log('✅ 募捐活动创建成功');

    // 2. 监听NFT铸造事件并自动更新元数据
    console.log('\n👂 步骤2: 开始监听NFT铸造事件...');
    await nftService.listenAndUpdateMetadata();

    // 3. 模拟捐赠（这会触发NFT铸造）
    console.log('\n💰 步骤3: 模拟捐赠...');
    const donationAmount = ethers.parseEther("0.1");
    
    const donateTx = await donationContract.donateETH(0, { value: donationAmount });
    await donateTx.wait();
    console.log('✅ 捐赠成功，NFT已铸造');

    // 等待一段时间让事件处理完成
    console.log('\n⏳ 等待元数据更新...');
    await new Promise(resolve => setTimeout(resolve, 5000));

    console.log('\n🎉 NFT工作流程示例完成！');
    console.log('\n📝 工作流程总结:');
    console.log('1. 创建活动时生成NFT框架并上传到IPFS');
    console.log('2. 链上保存框架CID作为占位符');
    console.log('3. 用户捐赠时铸造NFT（使用框架CID）');
    console.log('4. 后台服务监听事件，生成完整元数据');
    console.log('5. 更新NFT的元数据URI为完整版本');
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error('❌ 错误:', error);
        process.exit(1);
    });

