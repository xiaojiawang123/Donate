import { ethers } from 'ethers'
import deployedContracts from '@/src/contracts/deployedContracts'

// Sepolia测试网配置
const SEPOLIA_CHAIN_ID = 11155111
const SEPOLIA_CHAIN_ID_HEX = '0xAA36A7'

// 类型定义
type ChainId = keyof typeof deployedContracts
type SepoliaContracts = typeof deployedContracts['11155111']

// 获取Web3提供者
export const getProvider = () => {
  if (typeof window !== 'undefined' && window.ethereum) {
    return new ethers.BrowserProvider(window.ethereum)
  }
  throw new Error('MetaMask not found! Please install MetaMask.')
}

// 获取当前网络
export const getCurrentNetwork = async () => {
  const provider = getProvider()
  return await provider.getNetwork()
}

// 获取FundMePlatform合约实例
export const getFundMePlatformContract = async () => {
  const provider = getProvider()
  const signer = await provider.getSigner()
  
  // 使用Sepolia测试网
  const sepoliaContracts = deployedContracts[SEPOLIA_CHAIN_ID.toString() as ChainId] as SepoliaContracts
  const contractAddress = sepoliaContracts.FundMePlatform.address
  const contractABI = sepoliaContracts.FundMePlatform.abi
  
  console.log('=== 合约配置信息 ===')
  console.log('合约地址:', contractAddress)
  console.log('网络ID:', SEPOLIA_CHAIN_ID)
  console.log('==================')
  
  if (!contractAddress) {
    throw new Error('FundMePlatform合约地址未配置，请检查环境变量')
  }
  
  return new ethers.Contract(contractAddress, contractABI, signer)
}

// 获取FundMeToken合约实例
export const getFundMeTokenContract = async () => {
  const provider = getProvider()
  const signer = await provider.getSigner()
  
  // 使用Sepolia测试网
  const sepoliaContracts = deployedContracts[SEPOLIA_CHAIN_ID.toString() as ChainId] as SepoliaContracts
  const contractAddress = sepoliaContracts.FundMeToken.address
  const contractABI = sepoliaContracts.FundMeToken.abi
  
  if (!contractAddress) {
    throw new Error('FundMeToken合约地址未配置，请检查环境变量')
  }
  
  return new ethers.Contract(contractAddress, contractABI, signer)
}

// 连接钱包
export const connectWallet = async () => {
  if (typeof window !== 'undefined' && window.ethereum) {
    try {
      await window.ethereum.request({ method: 'eth_requestAccounts' })
      return true
    } catch (error) {
      console.error('User rejected wallet connection:', error)
      return false
    }
  }
  return false
}

// 获取当前账户地址
export const getCurrentAccount = async () => {
  const provider = getProvider()
  const signer = await provider.getSigner()
  return await signer.getAddress()
}

// 检查网络是否为Sepolia
export const checkNetwork = async () => {
  const provider = getProvider()
  const network = await provider.getNetwork()
  return network.chainId === BigInt(SEPOLIA_CHAIN_ID)
}

// 切换到Sepolia网络
export const switchToCorrectNetwork = async () => {
  if (typeof window !== 'undefined' && window.ethereum) {
    try {
      await window.ethereum.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: SEPOLIA_CHAIN_ID_HEX }],
      })
      return true
    } catch (error: any) {
      // 如果网络不存在，尝试添加Sepolia网络
      if (error.code === 4902) {
        try {
          await window.ethereum.request({
            method: 'wallet_addEthereumChain',
            params: [{
              chainId: SEPOLIA_CHAIN_ID_HEX,
              chainName: 'Sepolia Test Network',
              nativeCurrency: {
                name: 'SepoliaETH',
                symbol: 'ETH',
                decimals: 18,
              },
              rpcUrls: ['https://sepolia.infura.io/v3/'],
              blockExplorerUrls: ['https://sepolia.etherscan.io/'],
            }],
          })
          return true
        } catch (addError) {
          console.error('Failed to add Sepolia network:', addError)
          return false
        }
      }
      console.error('Failed to switch network:', error)
      return false
    }
  }
  return false
}

// 格式化ETH金额
export const formatETH = (amount: number) => {
  if (amount === 0) return '0 ETH'
  if (amount < 0.001) return '< 0.001 ETH'
  return `${amount.toFixed(3)} ETH`
}

// 将ETH转换为Wei
export const ethToWei = (ethAmount: number) => {
  return ethers.parseEther(ethAmount.toString())
}

// 将Wei转换为ETH
export const weiToEth = (weiAmount: bigint) => {
  return parseFloat(ethers.formatEther(weiAmount))
}

// 获取智能合约中的活动信息
export const getCampaignInfo = async (campaignId: number) => {
  try {
    const contract = await getFundMePlatformContract()
    const campaign = await contract.campaigns(campaignId)
    
    return {
      id: campaign.id.toString(),
      creator: campaign.creator,
      description: campaign.description,
      nftFrameworkCID: campaign.nftFrameworkCID,
      targetAmount: weiToEth(campaign.targetAmount),
      totalDonated: weiToEth(campaign.totalDonated),
      deadline: new Date(Number(campaign.deadline) * 1000).toISOString(),
      withdrawn: campaign.withdrawn,
      refunded: campaign.refunded,
      paused: campaign.paused
    }
  } catch (error) {
    console.error('获取活动信息失败:', error)
    return null
  }
}

// 获取下一个活动ID
export const getNextCampaignId = async () => {
  try {
    const contract = await getFundMePlatformContract()
    return await contract.nextCampaignId()
  } catch (error) {
    console.error('获取下一个活动ID失败:', error)
    return 0
  }
}

// 获取代币信息
export const getTokenInfo = async () => {
  try {
    const contract = await getFundMePlatformContract()
    return await contract.getTokenInfo()
  } catch (error) {
    console.error('获取代币信息失败:', error)
    return null
  }
}

// 获取用户代币余额
export const getUserTokenBalance = async (address: string) => {
  try {
    const tokenContract = await getFundMeTokenContract()
    return await tokenContract.balanceOf(address)
  } catch (error) {
    console.error('获取用户代币余额失败:', error)
    return BigInt(0)
  }
}

// 铸造代币
export const mintTokens = async (amount: number) => {
  try {
    const contract = await getFundMePlatformContract()
    const tx = await contract.mintTokens(ethers.parseEther(amount.toString()))
    await tx.wait()
    return tx
  } catch (error) {
    console.error('铸造代币失败:', error)
    throw error
  }
}

// 代币捐赠
export const donateTokens = async (campaignId: number, amount: number) => {
  try {
    const contract = await getFundMePlatformContract()
    const tx = await contract.donateTokens(campaignId, ethers.parseEther(amount.toString()))
    await tx.wait()
    return tx
  } catch (error) {
    console.error('代币捐赠失败:', error)
    throw error
  }
}

// 获取平台统计数据
export const getPlatformStats = async () => {
  try {
    const contract = await getFundMePlatformContract()
    const [totalCampaigns, totalDonationCount, totalTokenSupply, totalTokenDonations] = await contract.getPlatformStats()
    
    return {
      totalCampaigns: Number(totalCampaigns),
      totalDonationCount: Number(totalDonationCount),
      totalTokenSupply: parseFloat(ethers.formatEther(totalTokenSupply)),
      totalTokenDonations: parseFloat(ethers.formatEther(totalTokenDonations))
    }
  } catch (error) {
    console.error('获取平台统计失败:', error)
    return null
  }
}

// 获取所有捐赠记录
export const getAllDonations = async () => {
  try {
    const contract = await getFundMePlatformContract()
    const nextId = await contract.nextCampaignId()
    const campaignCount = Number(nextId)
    
    let allDonations = []
    
    for (let i = 0; i < campaignCount; i++) {
      try {
        const donations = await contract.getDonations(i)
        const tokenDonations = await contract.getCampaignTotalTokenDonations(i)
        
        // 添加 ETH 捐赠
        for (const donation of donations) {
          allDonations.push({
            campaignId: i,
            donor: donation.donor,
            amount: parseFloat(ethers.formatEther(donation.amount)),
            type: 'ETH',
            timestamp: new Date().toISOString() // 注意：链上可能没有时间戳
          })
        }
        
        // 添加代币捐赠信息
        if (tokenDonations > 0) {
          allDonations.push({
            campaignId: i,
            donor: 'Token Donations',
            amount: parseFloat(ethers.formatEther(tokenDonations)),
            type: 'Token',
            timestamp: new Date().toISOString()
          })
        }
      } catch (error) {
        console.log(`获取活动 ${i} 的捐赠数据失败:`, (error as Error).message)
      }
    }
    
    return allDonations
  } catch (error) {
    console.error('获取所有捐赠记录失败:', error)
    return []
  }
}
