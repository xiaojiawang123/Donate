import { ethers } from 'ethers';
import { FUNDME_PLATFORM_ABI } from './contracts/fund-FundMePlatform-abi';
import { FUNDME_TOKEN_ABI } from './contracts/fundme-token-abi';

// Sepolia 测试网合约地址
const SEPOLIA_CONTRACT_ADDRESSES = {
  FundMePlatform: process.env.NEXT_PUBLIC_FUNDME_PLATFORM_ADDRESS || '',
  FundMeToken: process.env.NEXT_PUBLIC_FUNDME_TOKEN_ADDRESS || '',
  BlacklistManager: process.env.NEXT_PUBLIC_BLACKLIST_MANAGER_ADDRESS || '',
  CertificateManager: process.env.NEXT_PUBLIC_CERTIFICATE_MANAGER_ADDRESS || '',
  CampaignManager: process.env.NEXT_PUBLIC_CAMPAIGN_MANAGER_ADDRESS || '',
  DonationManager: process.env.NEXT_PUBLIC_DONATION_MANAGER_ADDRESS || '',
  AdminManager: process.env.NEXT_PUBLIC_ADMIN_MANAGER_ADDRESS || '',
};

// 调试函数：打印合约地址
export const debugContractAddresses = () => {
  console.log('=== 合约地址调试信息 ===');
  console.log('FundMePlatform:', SEPOLIA_CONTRACT_ADDRESSES.FundMePlatform);
  console.log('FundMeToken:', SEPOLIA_CONTRACT_ADDRESSES.FundMeToken);
  console.log('BlacklistManager:', SEPOLIA_CONTRACT_ADDRESSES.BlacklistManager);
  console.log('CertificateManager:', SEPOLIA_CONTRACT_ADDRESSES.CertificateManager);
  console.log('CampaignManager:', SEPOLIA_CONTRACT_ADDRESSES.CampaignManager);
  console.log('DonationManager:', SEPOLIA_CONTRACT_ADDRESSES.DonationManager);
  console.log('AdminManager:', SEPOLIA_CONTRACT_ADDRESSES.AdminManager);
  console.log('========================');
};

// 在文件顶部添加调试开关
const DEBUG_MODE = false; // 设置为 true 时显示调试信息

// 创建调试日志函数
const debugLog = (...args: any[]) => {
  if (DEBUG_MODE) {
    console.log(...args);
  }
};

// 获取主合约实例
export const getFundMePlatformContract = async () => {
  if (!window.ethereum) {
    throw new Error('MetaMask is not installed');
  }
  
  const provider = new ethers.BrowserProvider(window.ethereum);
  const signer = await provider.getSigner();
  
  const contractAddress = SEPOLIA_CONTRACT_ADDRESSES.FundMePlatform;
  
  if (!contractAddress) {
    throw new Error('FundMePlatform contract address not found');
  }
  
  const contract = new ethers.Contract(contractAddress, FUNDME_PLATFORM_ABI, signer);
  
  // 只在调试模式下显示
  debugLog('FundMePlatform 合约地址:', contractAddress);
  debugLog('FundMePlatform ABI 长度:', FUNDME_PLATFORM_ABI.length);
  debugLog('合约方法:', Object.getOwnPropertyNames(contract));
  debugLog('createCampaign 方法存在:', typeof contract.createCampaign === 'function');
  
  return contract;
};

// 获取代币合约实例
export const getFundMeTokenContract = async () => {
  if (!window.ethereum) {
    throw new Error('MetaMask is not installed');
  }
  
  const provider = new ethers.BrowserProvider(window.ethereum);
  const signer = await provider.getSigner();
  
  const contractAddress = SEPOLIA_CONTRACT_ADDRESSES.FundMeToken;
  
  if (!contractAddress) {
    throw new Error('FundMeToken contract address not found');
  }
  
  const contract = new ethers.Contract(contractAddress, FUNDME_TOKEN_ABI, signer);
  return contract;
};

// ===== 活动管理功能 =====

// 创建活动
export const createCampaign = async (
  description: string,
  targetAmount: string,
  durationInDays: number,
  nftFrameworkCID: string
) => {
  try {
    // 只在第一次调用时显示调试信息
    console.log('开始创建活动...');
    console.log('参数:', { description, targetAmount, durationInDays, nftFrameworkCID });
    
    const contract = await getFundMePlatformContract();
    
    // 移除重复的调试信息
    // console.log('合约实例创建成功');
    // console.log('调用 createCampaign 方法...');
    
    const tx = await contract.createCampaign(
      description,
      ethers.parseEther(targetAmount),
      durationInDays,
      nftFrameworkCID
    );
    
    console.log('交易已提交:', tx.hash);
    return tx;
  } catch (error) {
    console.error('创建活动失败:', error);
    throw error;
  }
};

// 获取活动信息
export const getCampaign = async (campaignId: number) => {
  const contract = await getFundMePlatformContract();
  return await contract.getCampaign(campaignId);
};

// 获取下一个活动ID
export const getNextCampaignId = async () => {
  const contract = await getFundMePlatformContract();
  return await contract.getNextCampaignId();
};

// 获取活动信息（用于验证）
export const getCampaignInfo = async (campaignId: number) => {
  const contract = await getFundMePlatformContract();
  return await contract.getCampaign(campaignId);
};

// ===== 捐赠功能 =====

// ETH捐赠
export const donateETH = async (campaignId: number, amount: string) => {
  const contract = await getFundMePlatformContract();
  const tx = await contract.donateETH(campaignId, {
    value: ethers.parseEther(amount)
  });
  return await tx.wait();
};

// 代币捐赠
export const donateTokens = async (campaignId: number, amount: string) => {
  const contract = await getFundMePlatformContract();
  const tx = await contract.donateTokens(campaignId, ethers.parseEther(amount));
  return await tx.wait();
};

// 授权代币
export const approveTokens = async (amount: string) => {
  const contract = await getFundMePlatformContract();
  const tx = await contract.approveTokens(ethers.parseEther(amount));
  return await tx.wait();
};

// 获取捐赠记录
export const getDonations = async (campaignId: number) => {
  const contract = await getFundMePlatformContract();
  return await contract.getDonations(campaignId);
};

// ===== 管理员功能 =====

// 审批活动
export const approveCampaign = async (campaignId: number) => {
  const contract = await getFundMePlatformContract();
  const tx = await contract.approveCampaign(campaignId);
  return await tx.wait();
};

// 拒绝活动
export const rejectCampaign = async (campaignId: number, reason: string) => {
  const contract = await getFundMePlatformContract();
  const tx = await contract.rejectCampaign(campaignId, reason);
  return await tx.wait();
};

// 检查管理员权限
export const isAdmin = async (address: string) => {
  const contract = await getFundMePlatformContract();
  return await contract.isAdmin(address);
};

// ===== 证书功能 =====

// 创建证书
export const createCertificate = async (
  title: string,
  description: string,
  icon: string,
  rarity: string,
  conditionTypes: string[],
  targets: number[],
  descriptions: string[]
) => {
  try {
    console.log('🔧 开始创建证书...', {
      title,
      description,
      icon: icon.substring(0, 50) + '...', // 只显示前50个字符
      rarity,
      conditionTypes,
      targets,
      descriptions
    });

    const contract = await getFundMePlatformContract();
    
    console.log('📋 调用 FundMePlatform.createCertificate...');
    const tx = await contract.createCertificate(
      title,
      description,
      icon,
      rarity,
      conditionTypes,
      targets,
      descriptions
    );
    
    console.log('⏳ 等待交易确认...', tx.hash);
    const receipt = await tx.wait();
    
    console.log('✅ 证书创建成功！', {
      transactionHash: receipt.hash,
      blockNumber: receipt.blockNumber
    });
    
    return receipt;
  } catch (error: any) {
    console.error('❌ 创建证书失败:', error);
    
    // 提供更友好的错误信息
    if (error.message?.includes('Only admin can call this function')) {
      throw new Error('只有管理员可以创建证书');
    } else if (error.message?.includes('execution reverted')) {
      throw new Error('合约执行失败，请检查参数是否正确');
    } else if (error.message?.includes('insufficient funds')) {
      throw new Error('账户余额不足，无法支付交易费用');
    } else {
      throw new Error(`创建证书失败: ${error.message}`);
    }
  }
};

// 铸造证书
export const mintCertificate = async (certificateId: number) => {
  const contract = await getFundMePlatformContract();
  const tx = await contract.mintCertificate(certificateId);
  return await tx.wait();
};

// 获取用户证书
export const getUserCertificates = async (userAddress: string) => {
  try {
    const contract = await getFundMePlatformContract();
    const rawCertificates = await contract.getUserCertificates(userAddress);
    
    console.log('🔍 原始用户证书数据:', rawCertificates);
    
    // 处理返回的数据，确保所有字段都正确转换
    const processedCertificates = rawCertificates.map((cert: any, index: number) => {
      console.log(` 处理证书 ${index}:`, {
        certificateId: cert.certificateId,
        tokenId: cert.tokenId,
        isClaimed: cert.isClaimed,
        claimedAt: cert.claimedAt,
        progress: cert.progress
      });
          
          return {
        certificateId: Number(cert.certificateId),
        tokenId: Number(cert.tokenId),
        isClaimed: Boolean(cert.isClaimed),
        claimedAt: Number(cert.claimedAt),
        progress: cert.progress.map((p: any) => Number(p))
      };
    });
    
    console.log('✅ 处理后的用户证书数据:', processedCertificates);
    
    return processedCertificates;
  } catch (error) {
    console.error('❌ 获取用户证书失败:', error);
    return [];
  }
};

// 获取证书条件
export const getCertificateConditions = async (certificateId: number) => {
  try {
    const contract = await getFundMePlatformContract();
    const conditions = await contract.getCertificateConditions(certificateId);
    
    // 转换条件数据格式
    return conditions.map((condition: any) => ({
      type: condition.conditionType,
      target: Number(condition.target),
      description: condition.description
    }));
        } catch (error) {
    console.error('❌ 获取证书条件失败:', error);
    return [];
  }
};

// 获取所有证书（修改版本）
export const getAllCertificates = async () => {
  try {
    console.log('🔍 开始从 FundMePlatform 获取证书列表...')
    const contract = await getFundMePlatformContract();
    const result = await contract.getAllCertificates();
    
    console.log('📋 合约返回的原始数据:', result);
    
    // 解构返回的数组
    const [ids, titles, descriptions, icons, rarities, isActives, createdAts] = result;
    
    console.log('📊 解析后的数据:', {
      ids: ids?.length || 0,
      titles: titles?.length || 0,
      descriptions: descriptions?.length || 0,
      icons: icons?.length || 0,
      rarities: rarities?.length || 0,
      isActives: isActives?.length || 0,
      createdAts: createdAts?.length || 0
    });
    
    // 如果没有证书或证书数组为空，返回空数组
    if (!ids || ids.length === 0) {
      console.log('📭 没有找到证书');
      return [];
    }
    
    // 将数组转换为对象数组，并获取每个证书的条件
    const certificates = [];
    for (let i = 0; i < ids.length; i++) {
      const certId = Number(ids[i]);
      console.log(`🔍 获取证书 ${certId} 的条件...`);
      
      const conditions = await getCertificateConditions(certId);
      console.log(`📋 证书 ${certId} 的条件:`, conditions);
      
      const cert = {
        id: certId,
        title: titles[i] || '未命名证书',
        description: descriptions[i] || '暂无描述',
        icon: icons[i] || '',
        rarity: rarities[i] || 'common',
        isActive: isActives[i] !== undefined ? isActives[i] : true,
        createdAt: Number(createdAts[i]) || 0,
        conditions: conditions
      };
      
      // 只添加有效的证书（包括ID为0的证书）
      if (cert.id >= 0 && cert.title.trim() !== '') {
        certificates.push(cert);
      }
    }
    
    console.log('✅ 成功获取证书列表:', certificates);
    return certificates;
  } catch (error: any) {
    console.error('❌ 获取证书列表失败:', error);
    // 如果获取失败，返回空数组而不是抛出错误
    return [];
  }
};

// 获取用户统计信息
export const getUserStats = async (userAddress: string) => {
  const contract = await getFundMePlatformContract();
  return await contract.getUserStats(userAddress);
};

// 获取最新证书ID
export const getLatestCertificateId = async () => {
  try {
    const contract = await getFundMePlatformContract();
    const certificateCount = await contract.getCertificateCount();
    return Number(certificateCount) - 1; // 返回最新的证书ID（从0开始）
  } catch (error) {
    console.error('❌ 获取最新证书ID失败:', error);
    return 0; // 默认返回0
  }
};

// 检查用户证书资格和进度
export const checkCertificateEligibility = async (userAddress: string, certificateId: number) => {
  try {
    const contract = await getFundMePlatformContract();
    const [eligible, progress] = await contract.checkCertificateEligibility(userAddress, certificateId);
    
    return {
      eligible,
      progress: progress.map((p: any) => Number(p))
    };
  } catch (error) {
    console.error('❌ 检查证书资格失败:', error);
    return { eligible: false, progress: [] };
  }
};

// 检查用户是否拥有特定证书
export const userHasCertificate = async (userAddress: string, certificateId: number) => {
  try {
    const contract = await getFundMePlatformContract();
    return await contract.userHasCertificate(userAddress, certificateId);
  } catch (error) {
    console.error('❌ 检查用户证书失败:', error);
    return false;
  }
};

// 更新证书状态
export const updateCertificateStatus = async (certificateId: number, isActive: boolean) => {
  try {
    const contract = await getFundMePlatformContract();
    const tx = await contract.updateCertificateStatus(certificateId, isActive);
    return await tx.wait();
  } catch (error) {
    console.error('❌ 更新证书状态失败:', error);
    throw error;
  }
};

// ===== 黑名单功能 =====

// 举报用户
export const submitBlacklistReport = async (
  reportedUser: string,
  campaignId: number,
  reason: string,
  evidence: string
) => {
  const contract = await getFundMePlatformContract();
  const tx = await contract.submitBlacklistReport(
    reportedUser,
    campaignId,
    reason,
    evidence
  );
  return await tx.wait();
};

// 审批举报
export const approveBlacklistReport = async (reportId: number, reportedUser: string) => {
  const contract = await getFundMePlatformContract();
  const tx = await contract.approveBlacklistReport(reportId, reportedUser);
  return await tx.wait();
};

// 检查黑名单状态
export const isBlacklisted = async (userAddress: string) => {
  const contract = await getFundMePlatformContract();
  return await contract.isBlacklisted(userAddress);
};

// 获取黑名单用户列表
export const getAllBlacklistedUsers = async () => {
  const contract = await getFundMePlatformContract();
  return await contract.getAllBlacklistedUsers();
};

// 提交用户举报（不涉及项目）
export const submitUserReport = async (
  reportedUser: string,
  reason: string,
  evidence: string
) => {
  const contract = await getFundMePlatformContract();
  const tx = await contract.submitUserReport(reportedUser, reason, evidence);
  return await tx.wait();
};

// 拒绝举报
export const rejectBlacklistReport = async (reportId: number, reportedUser: string) => {
  const contract = await getFundMePlatformContract();
  const tx = await contract.rejectBlacklistReport(reportId, reportedUser);
  return await tx.wait();
};

// 直接添加用户到黑名单
export const addToBlacklist = async (userAddress: string, reason: string) => {
  const contract = await getFundMePlatformContract();
  const tx = await contract.addToBlacklist(userAddress, reason);
  return await tx.wait();
};

// 从黑名单移除用户
export const removeFromBlacklist = async (userAddress: string) => {
  const contract = await getFundMePlatformContract();
  const tx = await contract.removeFromBlacklist(userAddress);
  return await tx.wait();
};

// 从黑名单移除项目
export const removeCampaignFromBlacklist = async (campaignId: number) => {
  const contract = await getFundMePlatformContract();
  const tx = await contract.removeCampaignFromBlacklist(campaignId);
  return await tx.wait();
};

// 获取用户的所有举报记录
export const getUserReports = async (userAddress: string) => {
  const contract = await getFundMePlatformContract();
  return await contract.getUserReports(userAddress);
};

// 获取举报详情
export const getReportDetails = async (reportedUser: string, reportId: number) => {
  const contract = await getFundMePlatformContract();
  return await contract.getReportDetails(reportedUser, reportId);
};

// 获取举报统计
export const getReportStats = async () => {
  const contract = await getFundMePlatformContract();
  return await contract.getReportStats();
};

// 获取项目信息（用于举报）
export const getCampaignInfoForReport = async (campaignId: number) => {
  const contract = await getFundMePlatformContract();
  return await contract.getCampaignInfoForReport(campaignId);
};

// 获取待审批举报列表（包含项目信息）
export const getPendingReportsWithCampaignInfo = async () => {
  const contract = await getFundMePlatformContract();
  return await contract.getPendingReportsWithCampaignInfo();
};

// 获取基于项目的待审批举报列表
export const getPendingCampaignReports = async () => {
  const contract = await getFundMePlatformContract();
  return await contract.getPendingCampaignReports();
};

// 获取特定项目的所有举报
export const getCampaignReports = async (campaignId: number) => {
  const contract = await getFundMePlatformContract();
  return await contract.getCampaignReports(campaignId);
};

// 获取所有黑名单项目
export const getBlacklistedCampaigns = async () => {
  const contract = await getFundMePlatformContract();
  return await contract.getBlacklistedCampaigns();
};

// 检查项目是否在黑名单中
export const isCampaignBlacklisted = async (campaignId: number) => {
  const contract = await getFundMePlatformContract();
  return await contract.isCampaignBlacklisted(campaignId);
};

// 获取黑名单项目数量
export const getBlacklistedCampaignCount = async () => {
  const contract = await getFundMePlatformContract();
  return await contract.getBlacklistedCampaignCount();
};


// ===== 代币相关功能 =====

// 获取代币余额
export const getTokenBalance = async (userAddress: string) => {
  const contract = await getFundMePlatformContract();
  return await contract.getTokenBalance(userAddress);
};

// 获取代币授权额度
export const getTokenAllowance = async (userAddress: string) => {
  const contract = await getFundMePlatformContract();
  return await contract.getTokenAllowance(userAddress);
};

// 获取代币信息
export const getTokenInfo = async () => {
  const contract = await getFundMePlatformContract();
  return await contract.getTokenInfo();
};

// 获取所有合约地址
export const getContractAddresses = async () => {
  const contract = await getFundMePlatformContract();
  return await contract.getContractAddresses();
};

// 获取所有活动（从区块链）
export const getAllCampaigns = async () => {
  try {
    const contract = await getFundMePlatformContract();
    const campaigns = await contract.getAllCampaigns();
    
    // 尝试从数据库获取项目信息以获取更准确的创建时间
    let dbProjects = [];
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
      const response = await fetch(`${apiUrl}/projects?limit=1000`); // 获取所有项目
      if (response.ok) {
        const data = await response.json();
        dbProjects = data.projects || [];
      }
    } catch (dbError) {
      console.warn('无法从数据库获取项目信息，将使用区块链数据:', dbError);
    }
    
    // 转换数据格式以匹配前端期望的格式
    return campaigns.map((campaign: any, index: number) => {
      // 构建图片URL - 使用IPFS网关
      let imageUrl = '/default-project-image.jpg' // 默认图片
      
      if (campaign.nftFrameworkCID && campaign.nftFrameworkCID.trim() !== '') {
        // 使用IPFS网关构建图片URL
        const ipfsGateways = [
          'https://gateway.pinata.cloud/ipfs/'
        ]
        imageUrl = `${ipfsGateways[0]}${campaign.nftFrameworkCID}`
      }
      
      // 计算剩余天数
      const deadlineTimestamp = Number(campaign.deadline) * 1000
      const now = new Date().getTime()
      const remainingDays = Math.ceil((deadlineTimestamp - now) / (1000 * 60 * 60 * 24))
      
      // 尝试从数据库中找到对应的项目以获取更准确的创建时间
      const dbProject = dbProjects.find((p: any) => 
        p.blockchainData?.campaignId === campaign.id.toString()
      );
      
      // 优先使用数据库的创建时间，如果没有则使用区块链的创建时间
      let createdAt;
      if (dbProject && dbProject.createdAt) {
        createdAt = new Date(dbProject.createdAt).toISOString();
      } else if (campaign.createdAt) {
        createdAt = new Date(Number(campaign.createdAt) * 1000).toISOString();
      } else {
        // 如果都没有，使用截止时间减去30天作为估算
        createdAt = new Date(deadlineTimestamp - (30 * 24 * 60 * 60 * 1000)).toISOString();
      }
      
      return {
        id: campaign.id.toString(),
        title: campaign.description, // 使用description作为title
        description: campaign.description,
        image: imageUrl, // 使用构建的图片URL
        targetAmount: parseFloat(ethers.formatEther(campaign.targetAmount)),
        currentAmount: parseFloat(ethers.formatEther(campaign.totalDonated)),
        donors: dbProject?.donors || 0, // 从数据库获取捐赠者数量
        endDate: new Date(deadlineTimestamp).toISOString(),
        organizer: campaign.creator,
        creator: campaign.creator,
        createdAt: createdAt, // 使用最准确的创建时间
        approved: campaign.approved,
        rejected: campaign.rejected,
        paused: campaign.paused,
        withdrawn: campaign.withdrawn,
        refunded: campaign.refunded,
        nftFrameworkCID: campaign.nftFrameworkCID,
        remainingDays: Math.max(0, remainingDays) // 添加剩余天数字段，确保不为负数
      }
    });
    } catch (error) {
    console.error('获取区块链活动失败:', error);
    return [];
    }
};
    
// 获取活动数量
export const getCampaignCount = async () => {
    try {
    const contract = await getFundMePlatformContract();
    return await contract.getCampaignCount();
    } catch (error) {
    console.error('获取活动数量失败:', error);
    return 0;
  }
};

