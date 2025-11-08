'use client'

import { useState, useEffect } from 'react'
import { 
  ArrowUpRight, 
  ArrowDownLeft, 
  Wallet, 
  Calendar,
  DollarSign,
  TrendingUp,
  TrendingDown,
  Filter,
  Download,
  RefreshCw,
  ExternalLink,
  Coins,
  Heart
} from 'lucide-react'
import { api } from '@/lib/api'
import { useAuth } from '@/contexts/AuthContext'
import toast from 'react-hot-toast'
import './TransactionHistory.css'

interface Transaction {
  id: string
  type: 'donation' | 'withdrawal' | 'mint' | 'refund' | 'income'
  amount: number
  currency: 'ETH' | 'X'  // 将 'Token' 改为 'X'
  description: string
  projectTitle?: string
  projectId?: string
  transactionHash?: string
  status: 'completed' | 'pending' | 'failed'
  timestamp: string
  fee?: number
}

interface TransactionSummary {
  totalIncome: number
  totalExpense: number
  totalDonations: number
  totalWithdrawals: number
  netBalance: number
  transactionCount: number
}

export default function TransactionHistory() {
  const { user } = useAuth()
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [summary, setSummary] = useState<TransactionSummary>({
    totalIncome: 0,
    totalExpense: 0,
    totalDonations: 0,
    totalWithdrawals: 0,
    netBalance: 0,
    transactionCount: 0
  })
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<'all' | 'income' | 'expense' | 'donation' | 'withdrawal'>('all')
  const [dateRange, setDateRange] = useState<'all' | 'week' | 'month' | 'year'>('all')

  useEffect(() => {
    fetchTransactionData()
  }, [])

  // 修改第66-141行的 fetchTransactionData 函数
  const fetchTransactionData = async () => {
    try {
      setLoading(true)
      
      // 获取用户捐赠记录
      const donationsResponse = await api.get('/user/donations')
      const userDonations = donationsResponse.data
      
      // 获取用户创建的项目（用于提现记录）
      const projectsResponse = await api.get('/user/projects')
      const userProjects = projectsResponse.data
      
      // 构建交易记录
      const transactionList: Transaction[] = []
      
      // 添加捐赠记录（支出）
      userDonations.forEach((donation: any) => {
        transactionList.push({
          id: `donation-${donation._id}`,
          type: 'donation',
          amount: donation.amount,
          currency: 'X',
          description: `捐赠给"${donation.project.title}"`,
          projectTitle: donation.project.title,
          projectId: donation.project._id,
          transactionHash: donation.transactionHash,
          status: 'completed',
          timestamp: donation.createdAt
        })
      })
      
      // 新增：从智能合约获取提现和退款记录
      await fetchBlockchainTransactions(userProjects, userDonations, transactionList)
      
      // 添加代币铸造记录（模拟）
      // 注意：这里需要从区块链获取实际的铸造记录
      transactionList.push({
        id: 'mint-1',
        type: 'mint',
        amount: 100,
        currency: 'X',
        description: '铸造代币',
        status: 'completed',
        timestamp: new Date().toISOString()
      })
      
      // 按时间排序
      transactionList.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      
      // 计算汇总数据
      const summaryData = calculateSummary(transactionList)
      
      setTransactions(transactionList)
      setSummary(summaryData)
      
    } catch (error) {
      console.error('获取交易记录失败:', error)
      toast.error('获取交易记录失败')
    } finally {
      setLoading(false)
    }
  }

  // 修改 fetchBlockchainTransactions 函数，添加更详细的调试信息
  const fetchBlockchainTransactions = async (userProjects: any[], userDonations: any[], transactionList: Transaction[]) => {
    try {
      // 检查 MetaMask 是否可用
      if (!window.ethereum) {
        console.error('MetaMask 未安装或未连接')
        return
      }

      const { ethers } = await import('ethers')
      const provider = new ethers.BrowserProvider(window.ethereum)
      const contractAddress = process.env.NEXT_PUBLIC_FUNDME_PLATFORM_ADDRESS
      
      if (!contractAddress) {
        console.error('合约地址未配置')
        return
      }

      const contractABI = [
        "function campaigns(uint256) view returns (uint256 id, address creator, string description, string nftFrameworkCID, uint256 targetAmount, uint256 totalDonated, uint256 deadline, bool withdrawn, bool refunded, bool paused)",
        "function getDonations(uint256) view returns (tuple(address donor, uint256 amount)[])"
      ]

      const contract = new ethers.Contract(contractAddress, contractABI, provider)
      
      // 检查每个项目的区块链状态
      for (const project of userProjects) {
        if (!project.blockchainData?.campaignId) {
          continue
        }
        
        const campaignId = parseInt(project.blockchainData.campaignId)
        
        try {
          const campaignData = await contract.campaigns(campaignId)
          const totalDonated = parseFloat(ethers.formatEther(campaignData.totalDonated))
          const targetAmount = parseFloat(ethers.formatEther(campaignData.targetAmount))
          const isWithdrawn = campaignData.withdrawn
          const isRefunded = campaignData.refunded
          const deadline = Number(campaignData.deadline)
          const now = Math.floor(Date.now() / 1000)
          const isExpired = now >= deadline
          
          // 如果项目已过期且已提现（项目创建者）
          if (isExpired && isWithdrawn && totalDonated > 0) {
            transactionList.push({
              id: `withdrawal-${project._id}`,
              type: 'withdrawal',
              amount: totalDonated,
              currency: 'X',
              description: `从"${project.title}"提现`,
              projectTitle: project.title,
              projectId: project._id,
              status: 'completed',
              timestamp: new Date(deadline * 1000).toISOString()
            })
          }
          
          // 如果项目已过期且已退款（捐赠者）
          if (isExpired && isRefunded && totalDonated > 0) {
           
            
            // 获取该项目的捐赠记录
            const donations = await contract.getDonations(campaignId)
            
            let userRefundAmount = 0
            
            for (const donation of donations) {
            
              // 检查用户是否是该项目的捐赠者
              if (donation.donor.toLowerCase() === user?.walletAddress?.toLowerCase()) {
                const donationAmount = parseFloat(ethers.formatEther(donation.amount))
                userRefundAmount += donationAmount
               
              }
            }
            
            if (userRefundAmount > 0) {
             
              transactionList.push({
                id: `refund-${project._id}`,
                type: 'refund',
                amount: userRefundAmount,
                currency: 'X',
                description: `从"${project.title}"退款`,
                projectTitle: project.title,
                projectId: project._id,
                status: 'completed',
                timestamp: new Date(deadline * 1000).toISOString()
              })
            } else {
              console.log(`❌ 用户没有参与该项目的捐赠，无法获得退款`)
            }
          }
          
          // 如果项目已过期但未处理
          if (isExpired && !isWithdrawn && !isRefunded) {
            console.log(`⚠️ 项目已过期但未处理，可能需要手动执行提现或退款`)
          }
          
          // 如果项目未过期
          if (!isExpired) {
            console.log(`⏰ 项目尚未到期，当前进度: ${((totalDonated / targetAmount) * 100).toFixed(1)}%`)
          }
          
        } catch (error) {
          console.error(`❌ 获取项目 ${project._id} 的区块链数据失败:`, error)
        }
      }
      
      console.log(`\n📈 最终交易记录数量: ${transactionList.length}`)
      transactionList.forEach((tx, index) => {
        console.log(`${index + 1}. ${tx.type}: ${tx.description} - ${tx.amount} ${tx.currency}`)
      })
      
    } catch (error) {
      console.error('❌ 获取区块链交易记录失败:', error)
    }
  }

  // 修改第143-174行的 calculateSummary 函数，添加退款处理
  const calculateSummary = (transactions: Transaction[]): TransactionSummary => {
    let totalIncome = 0
    let totalExpense = 0
    let totalDonations = 0
    let totalWithdrawals = 0
    
    transactions.forEach(transaction => {
      if (transaction.type === 'donation') {
        totalExpense += transaction.amount
        totalDonations += transaction.amount
      } else if (transaction.type === 'withdrawal') {
        totalIncome += transaction.amount
        totalWithdrawals += transaction.amount
      } else if (transaction.type === 'mint') {
        // 添加代币铸造到收入中
        totalIncome += transaction.amount
      } else if (transaction.type === 'refund') {
        // 退款是收入（资金回到用户手中）
        totalIncome += transaction.amount
      }
    })
    
    return {
      totalIncome,
      totalExpense,
      totalDonations,
      totalWithdrawals,
      netBalance: totalIncome - totalExpense,
      transactionCount: transactions.length
    }
  }

  const getTransactionIcon = (type: string) => {
    switch (type) {
      case 'donation':
        return <Heart className="transaction-icon donation" />
      case 'withdrawal':
        return <ArrowUpRight className="transaction-icon income" />
      case 'mint':
        return <Coins className="transaction-icon mint" />
      case 'refund':
        return <ArrowDownLeft className="transaction-icon refund" />
      default:
        return <Wallet className="transaction-icon" />
    }
  }

  const getTransactionColor = (type: string) => {
    switch (type) {
      case 'donation':
        return 'text-red-600'
      case 'withdrawal':
        return 'text-green-600'
      case 'mint':
        return 'text-blue-600'
      case 'refund':
        return 'text-orange-600'
      default:
        return 'text-gray-600'
    }
  }

  // 修改第199-202行
  const formatAmount = (amount: number, currency: string) => {
    return `${amount.toFixed(2)} ${currency}`
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const filteredTransactions = transactions.filter(transaction => {
    if (filter === 'all') return true
    if (filter === 'income') return transaction.type === 'withdrawal'
    if (filter === 'expense') return transaction.type === 'donation'
    if (filter === 'donation') return transaction.type === 'donation'
    if (filter === 'withdrawal') return transaction.type === 'withdrawal'
    return true
  })

  if (loading) {
    return (
      <div className="transaction-history-container">
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p className="loading-text">正在加载交易记录...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="transaction-history-container">
      {/* 头部 */}
      <div className="transaction-header">
        <div className="header-content">
          <h1 className="header-title">资金流水</h1>
          <p className="header-subtitle">查看您的资金使用情况</p>
        </div>
        <div className="header-actions">
          <button
            onClick={fetchTransactionData}
            className="refresh-btn"
          >
            <RefreshCw className="refresh-icon" />
            刷新
          </button>
        </div>
      </div>

      {/* 汇总卡片 */}
      <div className="summary-cards">
        <div className="summary-card income">
          <div className="card-icon">
            <TrendingUp className="icon" />
          </div>
          <div className="card-content">
            <h3>总收入</h3>
            <p className="amount">{formatAmount(summary.totalIncome, 'X')}</p>
          </div>
        </div>
        
        <div className="summary-card expense">
          <div className="card-icon">
            <TrendingDown className="icon" />
          </div>
          <div className="card-content">
            <h3>总支出</h3>
            <p className="amount">{formatAmount(summary.totalExpense, 'X')}</p>
          </div>
        </div>
        
        <div className="summary-card balance">
          <div className="card-icon">
            <Wallet className="icon" />
          </div>
          <div className="card-content">
            <h3>净余额</h3>
            <p className={`amount ${summary.netBalance >= 0 ? 'positive' : 'negative'}`}>
              {summary.netBalance >= 0 ? '+' : ''}{formatAmount(summary.netBalance, 'X')}
            </p>
          </div>
        </div>
        
        <div className="summary-card count">
          <div className="card-icon">
            <Calendar className="icon" />
          </div>
          <div className="card-content">
            <h3>交易次数</h3>
            <p className="amount">{summary.transactionCount}</p>
          </div>
        </div>
      </div>

      {/* 筛选器 */}
      <div className="filters">
        <div className="filter-group">
          <label>交易类型:</label>
          <select 
            value={filter} 
            onChange={(e) => setFilter(e.target.value as any)}
            className="filter-select"
          >
            <option value="all">全部</option>
            <option value="income">收入</option>
            <option value="expense">支出</option>
            <option value="donation">捐赠</option>
            <option value="withdrawal">提现</option>
          </select>
        </div>
        
        <div className="filter-group">
          <label>时间范围:</label>
          <select 
            value={dateRange} 
            onChange={(e) => setDateRange(e.target.value as any)}
            className="filter-select"
          >
            <option value="all">全部时间</option>
            <option value="week">最近一周</option>
            <option value="month">最近一月</option>
            <option value="year">最近一年</option>
          </select>
        </div>
      </div>

      {/* 交易列表 */}
      <div className="transaction-list">
        {filteredTransactions.length === 0 ? (
          <div className="empty-state">
            <Wallet className="empty-icon" />
            <h3>暂无交易记录</h3>
            <p>您还没有任何交易记录</p>
          </div>
        ) : (
          filteredTransactions.map((transaction) => (
            <div key={transaction.id} className="transaction-item">
              <div className="transaction-icon-container">
                {getTransactionIcon(transaction.type)}
              </div>
              
              <div className="transaction-details">
                <div className="transaction-main">
                  <h4 className="transaction-description">{transaction.description}</h4>
                  <p className="transaction-time">{formatDate(transaction.timestamp)}</p>
                </div>
                
                {transaction.projectTitle && (
                  <div className="transaction-project">
                    <span className="project-label">项目:</span>
                    <span className="project-name">{transaction.projectTitle}</span>
                  </div>
                )}
                
                {transaction.transactionHash && (
                  <div className="transaction-hash">
                    <span className="hash-label">交易哈希:</span>
                    <span className="hash-value">{transaction.transactionHash.slice(0, 10)}...</span>
                    <ExternalLink className="hash-icon" />
                  </div>
                )}
              </div>
              
              <div className="transaction-amount">
                <span className={`amount ${getTransactionColor(transaction.type)}`}>
                  {transaction.type === 'donation' ? '-' : '+'}
                  {formatAmount(transaction.amount, transaction.currency)}
                </span>
                <span className={`status ${transaction.status}`}>
                  {transaction.status === 'completed' ? '已完成' : 
                   transaction.status === 'pending' ? '处理中' : '失败'}
                </span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}


