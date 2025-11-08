'use client'

import { useState, useEffect } from 'react'
import { api } from '@/lib/api'

// 脱敏处理函数
const maskAddress = (address: string) => {
  if (!address) return '未知地址'
  return `${address.slice(0, 6)}...${address.slice(-4)}`
}

const maskEmail = (email: string) => {
  if (!email || !email.includes('@')) return email
  const [username, domain] = email.split('@')
  if (username.length <= 2) return email
  const maskedUsername = `${username.slice(0, 2)}***${username.slice(-1)}`
  return `${maskedUsername}@${domain}`
}

// 项目ID转换函数 - 将十六进制字符串转换为简单数字（用于显示）
const formatProjectId = (projectId: string) => {
  if (!projectId) return '0'
  
  // 如果是全零的十六进制字符串，显示为0
  if (projectId === '0x0000000000000000000000000000000000000000000000000000000000000000') {
    return '0'
  }
  
  // 如果是十六进制格式，转换为数字
  if (projectId.startsWith('0x')) {
    try {
      const num = parseInt(projectId, 16)
      return num.toString()
    } catch (error) {
      return projectId
    }
  }
  
  // 如果已经是数字字符串，直接返回
  return projectId
}

// 获取项目的数字ID用于合约调用
const getProjectNumericId = (projectId: string): number => {
  if (!projectId) return 0
  
  // 如果是全零的十六进制字符串，返回0
  if (projectId === '0x0000000000000000000000000000000000000000000000000000000000000000') {
    return 0
  }
  
  // 如果是十六进制格式，转换为数字
  if (projectId.startsWith('0x')) {
    try {
      return parseInt(projectId, 16)
    } catch (error) {
      console.error('转换项目ID失败:', error)
      return 0
    }
  }
  
  // 如果已经是数字字符串，转换为数字
  try {
    return parseInt(projectId, 10)
  } catch (error) {
    console.error('转换项目ID失败:', error)
    return 0
  }
}
import { 
  Shield, 
  AlertTriangle, 
  CheckCircle, 
  XCircle, 
  Search, 
  Filter,
  Eye,
  Trash2,
  User,
  Calendar,
  FileText,
  Loader2,
  Clock,
  Ban,
  X
} from 'lucide-react'
import { 
  getPendingReportsWithCampaignInfo, 
  getPendingCampaignReports,
  getAllBlacklistedUsers,
  getBlacklistedCampaigns,
  approveBlacklistReport, 
  rejectBlacklistReport,
  removeFromBlacklist,
  removeCampaignFromBlacklist,
  getCampaignInfoForReport,
  getAllCampaigns
} from '@/lib/contract'
import { connectWallet } from '@/lib/web3'
import toast from 'react-hot-toast'

// 举报原因英文到中文的转换
const getReasonLabel = (reason: string) => {
  const reasonMap: { [key: string]: string } = {
    'fraud': '诈骗项目',
    'spam': '垃圾信息', 
    'violence': '暴力内容',
    'scam': '诈骗项目',
    'fake': '虚假信息',
    'other': '其他'
  }
  return reasonMap[reason] || reason
}

// 聚合相同项目的举报
const aggregateReportsByProject = (reports: ProjectReport[]) => {
  const projectMap = new Map<string, ProjectReport>()
  
  reports.forEach(report => {
    const key = `${report.projectId}_${report.creator}`
    
    if (projectMap.has(key)) {
      // 如果项目已存在，合并举报信息
      const existingReport = projectMap.get(key)!
      
      // 合并举报人信息
      if (!existingReport.allReporters) {
        existingReport.allReporters = [{
          name: existingReport.reporterName,
          email: existingReport.reporterEmail,
          reason: existingReport.reason,
          evidence: existingReport.evidence,
          createdAt: existingReport.createdAt,
          status: existingReport.status
        }]
      }
      
      existingReport.allReporters.push({
        name: report.reporterName,
        email: report.reporterEmail,
        reason: report.reason,
        evidence: report.evidence,
        createdAt: report.reportCreatedAt || report.createdAt,
        status: report.status
      })
      
      // 更新举报数量
      existingReport.reportCount = (existingReport.reportCount || 1) + 1
      
      // 如果有待审批的举报，保持待审批状态
      if (report.status === 'pending') {
        existingReport.status = 'pending'
      }
      
      // 合并证据图片
      if (report.evidenceImages && report.evidenceImages.length > 0) {
        existingReport.evidenceImages = [
          ...(existingReport.evidenceImages || []),
          ...report.evidenceImages
        ]
      }
      
    } else {
      // 新项目，直接添加
      projectMap.set(key, {
        ...report,
        reportCount: 1,
        allReporters: [{
          name: report.reporterName,
          email: report.reporterEmail,
          reason: report.reason,
          evidence: report.evidence,
          createdAt: report.createdAt,
          status: report.status
        }]
      })
    }
  })
  
  return Array.from(projectMap.values())
}

interface ProjectReport {
  _id: string
  projectId: string
  projectTitle: string
  projectImage?: string
  creator: string
  targetAmount?: number
  currentAmount?: number
  donors?: number
  deadline?: string
  createdAt: string
  reporterName: string
  reporterEmail: string
  reason: string
  evidence: string
  evidenceImages?: string[]
  status: 'pending' | 'approved' | 'rejected'
  reportCreatedAt: string
  reviewedBy?: string
  reviewedAt?: string
  reviewNote?: string
  reportCount?: number // 举报数量
  // 区块链相关字段
  blockchainReportId?: number // 区块链上的举报ID
  isFromBlockchain?: boolean // 是否来自区块链
  // 聚合相关字段
  allReporters?: Array<{
    name: string
    email: string
    reason: string
    evidence: string
    createdAt: string
    status: 'pending' | 'approved' | 'rejected'
  }> // 所有举报人信息
  // 数据库项目信息
  dbProject?: any // 完整的数据库项目信息
}

interface UserReport {
  _id: string
  reportedUser: string
  reportedUserName: string
  reportedUserEmail: string
  reporterName: string
  reporterEmail: string
  reason: string
  evidence: string
  status: 'pending' | 'approved' | 'rejected'
  createdAt: string
  reviewedBy?: string
  reviewedAt?: string
  reviewNote?: string
}

interface BlacklistedItem {
  _id: string
  type: 'project' | 'user'
  // 项目相关
  projectId?: string
  projectTitle?: string
  projectImage?: string
  creator?: string
  targetAmount?: number
  currentAmount?: number
  donors?: number
  deadline?: string
  createdAt?: string
  remainingDays?: number // 剩余天数
  // 用户相关
  userId?: string
  userName?: string
  userEmail?: string
  walletAddress?: string
  // 通用
  reason: string
  blacklistedAt: string
  blacklistedBy: string
  reportCount: number
}

export default function BlacklistManagement() {
  const [projectReports, setProjectReports] = useState<ProjectReport[]>([])
  const [userReports, setUserReports] = useState<UserReport[]>([])
  const [blacklistedItems, setBlacklistedItems] = useState<BlacklistedItem[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'project-reports' | 'user-reports' | 'blacklist'>('project-reports')
  const [searchTerm, setSearchTerm] = useState('')
  const [filterStatus, setFilterStatus] = useState('all')
  const [selectedReport, setSelectedReport] = useState<ProjectReport | null>(null)
  const [showReportDetail, setShowReportDetail] = useState(false)
  const [walletConnected, setWalletConnected] = useState(false)
  const [walletConnecting, setWalletConnecting] = useState(false)

  useEffect(() => {
    checkWalletConnection()
    fetchBlacklistData()
  }, [])

  const checkWalletConnection = async () => {
    try {
      if (typeof window !== 'undefined' && window.ethereum) {
        const accounts = await window.ethereum.request({ method: 'eth_accounts' })
        setWalletConnected(accounts.length > 0)
      }
    } catch (error) {
      console.error('检查钱包连接状态失败:', error)
      setWalletConnected(false)
    }
  }

  const handleConnectWallet = async () => {
    try {
      setWalletConnecting(true)
      const connected = await connectWallet()
      if (connected) {
        setWalletConnected(true)
        toast.success('钱包连接成功')
        // 重新获取数据
        fetchBlacklistData()
      } else {
        toast.error('钱包连接失败')
      }
    } catch (error) {
      console.error('连接钱包失败:', error)
      toast.error('钱包连接失败')
    } finally {
      setWalletConnecting(false)
    }
  }

  const fetchBlacklistData = async () => {
    try {
      setLoading(true)
      
      // 直接从数据库获取所有项目数据
      const projectsResponse = await api.get('/projects?limit=1000')
      const allProjects = projectsResponse.data.projects || projectsResponse.data
      console.log('📋 数据库中的所有项目:', allProjects)
      
      // 直接从数据库获取黑名单举报数据
      const reportsResponse = await api.get('/blacklist-reports')
      const allReports = reportsResponse.data.reports || reportsResponse.data
      console.log('📋 数据库中的所有举报记录:', allReports)
      
      // 过滤出项目举报
      const projectReports = allReports.filter((report: any) => report.reportedType === 'project')
      console.log('📋 项目举报记录:', projectReports)
      
      // 处理项目举报数据，直接从数据库项目信息中获取
      const projectReportsData = await Promise.all(projectReports.map(async (report: any) => {
        console.log('处理举报记录:', report)
        
        // 从已获取的项目列表中查找对应的项目
        let projectInfo = null
        const projectId = report.projectId?._id || report.projectId || report.reportedTarget
        
        if (projectId) {
          // 通过多种方式匹配项目
          projectInfo = allProjects.find((p: any) => 
            p._id === projectId || 
            p.blockchainData?.campaignId === projectId ||
            p._id === report.reportedTarget
          )
          console.log('找到的项目信息:', projectInfo)
        }
        
        return {
          _id: report._id,
          reportId: report.reportId,
          projectId: projectInfo?.blockchainData?.campaignId || projectId,
          projectTitle: projectInfo?.title || '未知项目',
          projectImage: projectInfo?.imageUrl || null,
          creator: projectInfo?.blockchainData?.creatorWalletAddress || projectInfo?.creator?.name || '未知创建者',
          targetAmount: projectInfo?.targetAmount || 0,
          currentAmount: projectInfo?.currentAmount || 0,
          donors: projectInfo?.donors || 0,
          deadline: projectInfo?.deadline,
          createdAt: projectInfo?.createdAt,
          reporterName: report.reporter?.name || maskAddress(report.reporterWalletAddress),
          reporterEmail: report.reporter?.email ? maskEmail(report.reporter.email) : maskAddress(report.reporterWalletAddress),
          reason: getReasonLabel(report.reason),
          evidence: report.evidence || '无证据',
          evidenceImages: report.evidenceImages || [],
          status: report.status,
          reportCreatedAt: report.createdAt,
          // 保存数据库项目信息用于后续操作
          dbProject: projectInfo
        }
      }))
      
      // 聚合相同项目的举报
      const aggregatedReports = aggregateReportsByProject(projectReportsData)
      console.log('✅ 数据库举报聚合后:', aggregatedReports.length, '条记录')
      
      // 只有在钱包连接的情况下才尝试获取区块链数据
      if (walletConnected) {
        try {
          // 从区块链获取待审批的举报
          const pendingReports = await getPendingReportsWithCampaignInfo()
          console.log('📋 区块链待审批举报:', pendingReports)
          
          // 将区块链举报数据转换为前端格式
          const blockchainReportsData = []
          if (pendingReports && pendingReports.length > 0) {
            const [reportedUsers, reportIds, reasons, evidences, campaignIds, campaignDescriptions, createdAts] = pendingReports
            
            for (let i = 0; i < reportIds.length; i++) {
              blockchainReportsData.push({
                _id: `blockchain_${reportIds[i]}`, // 使用区块链ID作为唯一标识
                blockchainReportId: reportIds[i], // 保存区块链报告ID用于后续操作
                reportId: reportIds[i],
                projectId: campaignIds[i]?.toString() || '0',
                projectTitle: campaignDescriptions[i] || '未知项目',
                projectImage: null, // 区块链数据中没有图片
                creator: reportedUsers[i] || '未知创建者',
                targetAmount: 0, // 需要从活动数据中获取
                reporterName: '区块链举报者',
                reporterEmail: 'blockchain@report.com',
                reason: reasons[i] || '无原因',
                evidence: evidences[i] || '无证据',
                evidenceImages: [],
                status: 'pending',
                createdAt: new Date(Number(createdAts[i]) * 1000).toISOString(),
                isFromBlockchain: true // 标记来自区块链
              })
            }
          }
          
          // 合并数据库和区块链的举报数据
          const combinedReports = [...projectReportsData, ...blockchainReportsData]
          
          // 对合并后的数据进行聚合
          const finalAggregatedReports = aggregateReportsByProject(combinedReports)
          setProjectReports(finalAggregatedReports)
          console.log('✅ 合并并聚合后的举报数据:', finalAggregatedReports.length, '条记录')
      
      // 获取黑名单项目
      const blacklistedCampaignIds = await getBlacklistedCampaigns()
      const allCampaigns = await getAllCampaigns()
      
      const blacklistedItemsData = []
      
      // 处理黑名单项目
      for (const campaignId of blacklistedCampaignIds) {
        const campaign = allCampaigns.find((c: any) => c.id === campaignId.toString())
        if (campaign) {
          blacklistedItemsData.push({
            _id: `project_${campaignId}`,
            type: 'project' as const,
            projectId: campaignId.toString(),
            projectTitle: campaign.title,
            projectImage: campaign.image,
            creator: campaign.creator,
            targetAmount: campaign.targetAmount,
            currentAmount: campaign.currentAmount,
            donors: campaign.donors || 0,
            deadline: campaign.endDate,
            createdAt: campaign.createdAt,
            remainingDays: campaign.remainingDays || 0, // 使用预计算的剩余天数
            reason: '项目被举报',
            blacklistedAt: new Date().toISOString(),
            blacklistedBy: '管理员',
            reportCount: 1
          })
        }
      }
      
      // 获取黑名单用户
      const blacklistedUsers = await getAllBlacklistedUsers()
      for (const userAddress of blacklistedUsers) {
        blacklistedItemsData.push({
          _id: `user_${userAddress}`,
          type: 'user' as const,
          userId: userAddress,
          userName: '用户',
          userEmail: 'unknown@example.com',
          walletAddress: userAddress,
          reason: '用户被举报',
          blacklistedAt: new Date().toISOString(),
          blacklistedBy: '管理员',
          reportCount: 1
        })
      }
      
      setBlacklistedItems(blacklistedItemsData)
        } catch (blockchainError: any) {
          console.error('❌ 获取区块链数据失败:', blockchainError)
          // 如果区块链调用失败，只显示数据库数据
          setProjectReports(aggregatedReports)
          setBlacklistedItems([])
          toast.error('获取区块链数据失败，仅显示数据库数据')
        }
      } else {
        // 钱包未连接时，只显示数据库数据
        setProjectReports(aggregatedReports)
        setBlacklistedItems([])
      }
      
      // 用户举报暂时设为空数组，因为合约中没有单独的用户举报功能
      setUserReports([])
      
    } catch (error: any) {
      console.error('❌ 获取黑名单数据失败:', error)
      console.error('错误详情:', {
        message: error.message,
        code: error.code,
        stack: error.stack
      })
      toast.error(`获取黑名单数据失败: ${error.message}`)
    } finally {
      setLoading(false)
    }
  }

  const handleProjectReportAction = async (reportId: string, action: 'approve' | 'reject', note?: string) => {
    if (!walletConnected) {
      toast.error('请先连接钱包')
      return
    }

    try {
      // 找到对应的举报记录
      const report = projectReports.find(r => r._id === reportId)
      if (!report) {
        toast.error('找不到举报记录')
        return
      }

      console.log('处理举报:', { reportId, action, reportCount: report.reportCount })

      // 检查是否是区块链举报
      if (report.isFromBlockchain && report.blockchainReportId !== undefined) {
        // 使用区块链举报ID和创建者地址
        const reportIdNum = report.blockchainReportId
        const reportedUser = report.creator
        
        console.log('处理区块链举报:', { reportIdNum, reportedUser, action })
      
      if (action === 'approve') {
        await approveBlacklistReport(reportIdNum, reportedUser)
        
        // 审批通过后，更新项目黑名单状态
        try {
          // 直接使用举报记录中的数据库项目信息
          const dbProject = report.dbProject
          
          if (dbProject) {
            // 更新项目黑名单状态为true（已拉黑）
            await api.put(`/projects/${dbProject._id}/blacklist`, {
              blacklisted: true
            })
            console.log('✅ 区块链举报审批通过，项目黑名单状态已更新')
          } else {
            console.warn('⚠️ 未找到对应的数据库项目，无法更新黑名单状态')
          }
        } catch (projectUpdateError) {
          console.error('更新项目黑名单状态失败:', projectUpdateError)
          // 不影响主流程，只记录错误
        }
        
        toast.success(`项目举报审批通过成功${report.reportCount && report.reportCount > 1 ? ` (共${report.reportCount}人举报)` : ''}`)
      } else {
        await rejectBlacklistReport(reportIdNum, reportedUser)
        toast.success('项目举报审批拒绝成功')
      }
      } else {
        // 数据库举报 - 直接使用已获取的数据库项目信息
        console.log('处理数据库举报:', { report, action })
        
        try {
          // 直接使用举报记录中的数据库项目信息
          const dbProject = report.dbProject
          console.log('使用已获取的项目信息:', dbProject)
          
          // 获取项目的数字ID用于合约调用
          let numericCampaignId = 0
          if (dbProject && dbProject.blockchainData && dbProject.blockchainData.campaignId) {
            numericCampaignId = getProjectNumericId(dbProject.blockchainData.campaignId)
            console.log('转换后的项目数字ID:', numericCampaignId)
          } else {
            // 如果没有数据库项目信息，尝试直接转换report.projectId
            numericCampaignId = getProjectNumericId(report.projectId)
            console.log('使用report.projectId转换的数字ID:', numericCampaignId)
          }
          
          // 第三步：查找是否已有对应的区块链举报
          let blockchainReportId = null
          const pendingReports = await getPendingReportsWithCampaignInfo()
          if (pendingReports && pendingReports.length > 0) {
            const [reportedUsers, reportIds, reasons, evidences, campaignIds, campaignDescriptions, createdAts] = pendingReports
            
            for (let i = 0; i < reportIds.length; i++) {
              // 通过数字ID匹配
              if (parseInt(campaignIds[i]?.toString() || '0') === numericCampaignId && 
                  reportedUsers[i]?.toLowerCase() === report.creator?.toLowerCase()) {
                blockchainReportId = reportIds[i]
                break
              }
            }
          }
          
          // 如果没有找到对应的区块链举报，创建一个新的
          if (blockchainReportId === null) {
            console.log('创建新的区块链举报记录...')
            console.log('使用数字项目ID:', numericCampaignId)
            
            // 导入submitBlacklistReport方法
            const { submitBlacklistReport } = await import('@/lib/contract')
            
            // 提交举报到区块链，使用转换后的数字ID
            const tx = await submitBlacklistReport(
              report.creator, // 被举报用户地址
              numericCampaignId, // 使用转换后的数字项目ID
              report.reason, // 举报原因
              report.evidence // 证据
            )
            
            console.log('区块链举报提交成功，交易哈希:', tx.hash)
            await tx.wait() // 等待交易确认
            
            // 获取新创建的举报ID（需要从事件中获取，这里简化处理）
            // 实际项目中应该监听事件获取reportId
            const updatedReports = await getPendingReportsWithCampaignInfo()
            if (updatedReports && updatedReports.length > 0) {
              const [reportedUsers, reportIds, reasons, evidences, campaignIds, campaignDescriptions, createdAts] = updatedReports
              
              for (let i = 0; i < reportIds.length; i++) {
                // 使用数字ID进行匹配
                if (parseInt(campaignIds[i]?.toString() || '0') === numericCampaignId && 
                    reportedUsers[i]?.toLowerCase() === report.creator?.toLowerCase()) {
                  blockchainReportId = reportIds[i]
                  break
                }
              }
            }
          }
          
          // 第二步：调用区块链审批方法
          if (blockchainReportId !== null) {
            console.log('调用区块链审批方法:', { blockchainReportId, reportedUser: report.creator, action })
            
            if (action === 'approve') {
              await approveBlacklistReport(blockchainReportId, report.creator)
              toast.success(`数据库举报已提交到区块链并审批通过${report.reportCount && report.reportCount > 1 ? ` (共${report.reportCount}人举报)` : ''}`)
            } else {
              await rejectBlacklistReport(blockchainReportId, report.creator)
              toast.success('数据库举报已提交到区块链并审批拒绝')
            }
            
            // 第三步：更新数据库状态以保持同步
            try {
              // 更新举报记录状态
              await api.put(`/blacklist-reports/${report._id}/approve`, {
                status: action === 'approve' ? 'approved' : 'rejected',
                approvalNote: `管理员通过区块链${action === 'approve' ? '审批通过' : '审批拒绝'}`
              })
              
              // 如果审批通过，更新项目黑名单状态
              if (action === 'approve') {
                try {
                  // 使用之前获取的数据库项目信息
                  if (dbProject) {
                    // 更新项目黑名单状态为true（已拉黑）
                    await api.put(`/projects/${dbProject._id}/blacklist`, {
                      blacklisted: true
                    })
                    console.log('✅ 项目黑名单状态已更新')
                  } else {
                    console.warn('⚠️ 未找到对应的数据库项目，无法更新黑名单状态')
                  }
                } catch (projectUpdateError) {
                  console.error('更新项目黑名单状态失败:', projectUpdateError)
                  // 不影响主流程，只记录错误
                }
              }
            } catch (dbError) {
              console.error('更新数据库状态失败:', dbError)
              // 不影响主流程，只记录错误
            }
          } else {
            toast.error('无法获取区块链举报ID，请重试')
          }
          
        } catch (error: any) {
          console.error('处理数据库举报时出错:', error)
          toast.error(`处理数据库举报失败: ${error.message}`)
        }
      }
      
      // 重新获取数据
      fetchBlacklistData()
    } catch (error: any) {
      console.error('操作失败:', error)
      
      // 提供更友好的错误信息
      if (error.message?.includes('Report not found')) {
        toast.error('举报记录未找到，可能已被处理')
      } else if (error.message?.includes('Report already approved')) {
        toast.error('举报已被审批')
      } else if (error.message?.includes('Report already rejected')) {
        toast.error('举报已被拒绝')
      } else if (error.message?.includes('Only admin can call this function')) {
        toast.error('只有管理员可以执行此操作')
      } else {
        toast.error(`操作失败: ${error.message}`)
      }
    }
  }

  const handleUserReportAction = async (reportId: string, action: 'approve' | 'reject', note?: string) => {
    try {
      // 用户举报功能暂时不实现，因为合约中没有单独的用户举报
      toast('用户举报功能暂未实现')
    } catch (error: any) {
      console.error('操作失败:', error)
      toast.error('操作失败')
    }
  }

  const handleRemoveFromBlacklist = async (itemId: string) => {
    if (!walletConnected) {
      toast.error('请先连接钱包')
      return
    }

    if (!confirm('确定要将此项目/用户移出黑名单吗？')) return
    
    try {
      if (itemId.startsWith('user_')) {
        // 移除用户黑名单
        const userAddress = itemId.replace('user_', '')
        console.log('移除用户黑名单:', userAddress)
        
        const tx = await removeFromBlacklist(userAddress)
        console.log('用户黑名单移除交易:', tx.hash)
        
        toast.success('用户已从区块链黑名单中移除')
      } else if (itemId.startsWith('project_')) {
        // 移除项目黑名单
        const campaignId = parseInt(itemId.replace('project_', ''))
        console.log('移除项目黑名单:', campaignId)
        
        const tx = await removeCampaignFromBlacklist(campaignId)
        console.log('项目黑名单移除交易:', tx.hash)
        
        toast.success('项目已从区块链黑名单中移除')
      } else {
        toast.error('无效的项目/用户ID')
        return
      }
      
      // 重新获取数据
      fetchBlacklistData()
    } catch (error: any) {
      console.error('移除黑名单失败:', error)
      
      // 提供更友好的错误信息
      if (error.message?.includes('User not blacklisted')) {
        toast.error('用户不在黑名单中')
      } else if (error.message?.includes('Campaign not blacklisted')) {
        toast.error('项目不在黑名单中')
      } else if (error.message?.includes('Only admin can call this function')) {
        toast.error('只有管理员可以执行此操作')
      } else {
        toast.error(`移除黑名单失败: ${error.message}`)
      }
    }
  }

  const filteredProjectReports = projectReports.filter(report => {
    const matchesSearch = 
      report.projectId.toLowerCase().includes(searchTerm.toLowerCase()) ||
      report.projectTitle.toLowerCase().includes(searchTerm.toLowerCase()) ||
      report.creator.toLowerCase().includes(searchTerm.toLowerCase()) ||
      report.reason.toLowerCase().includes(searchTerm.toLowerCase())
    
    const matchesStatus = filterStatus === 'all' || report.status === filterStatus
    
    return matchesSearch && matchesStatus
  })

  const filteredUserReports = userReports.filter(report => {
    const matchesSearch = 
      report.reportedUser.toLowerCase().includes(searchTerm.toLowerCase()) ||
      report.reportedUserName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      report.reason.toLowerCase().includes(searchTerm.toLowerCase())
    
    const matchesStatus = filterStatus === 'all' || report.status === filterStatus
    
    return matchesSearch && matchesStatus
  })

  const filteredBlacklistedItems = blacklistedItems.filter(item => {
    const matchesSearch = 
      (item.projectTitle && item.projectTitle.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (item.userName && item.userName.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (item.walletAddress && item.walletAddress.toLowerCase().includes(searchTerm.toLowerCase())) ||
      item.reason.toLowerCase().includes(searchTerm.toLowerCase())
    
    return matchesSearch
  })

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin text-blue-600 mx-auto mb-2" />
          <p className="text-gray-600">正在加载黑名单数据...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* 钱包连接状态 */}
      {!walletConnected && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <AlertTriangle className="h-5 w-5 text-yellow-600" />
              <div>
                <h3 className="text-sm font-medium text-yellow-800">钱包未连接</h3>
                <p className="text-sm text-yellow-700">需要连接钱包才能访问区块链数据和执行管理员操作</p>
              </div>
            </div>
            <button
              onClick={handleConnectWallet}
              disabled={walletConnecting}
              className="flex items-center px-4 py-2 bg-yellow-600 text-white rounded-md hover:bg-yellow-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {walletConnecting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  连接中...
                </>
              ) : (
                '连接钱包'
              )}
            </button>
          </div>
        </div>
      )}

      {/* 钱包已连接状态 */}
      {walletConnected && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <div className="flex items-center space-x-3">
            <CheckCircle className="h-5 w-5 text-green-600" />
            <div>
              <h3 className="text-sm font-medium text-green-800">钱包已连接</h3>
              <p className="text-sm text-green-700">可以访问区块链数据和执行管理员操作</p>
            </div>
          </div>
        </div>
      )}

      {/* 标签页切换 */}
      <div className="flex space-x-1 bg-gray-100 p-1 rounded-lg w-fit">
        <button
          onClick={() => setActiveTab('project-reports')}
          className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
            activeTab === 'project-reports'
              ? 'bg-white text-blue-600 shadow-sm'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          <FileText className="h-4 w-4 inline mr-2" />
          项目举报 ({projectReports.length})
        </button>
        <button
          onClick={() => setActiveTab('user-reports')}
          className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
            activeTab === 'user-reports'
              ? 'bg-white text-blue-600 shadow-sm'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          <User className="h-4 w-4 inline mr-2" />
          用户举报 ({userReports.length})
        </button>
        <button
          onClick={() => setActiveTab('blacklist')}
          className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
            activeTab === 'blacklist'
              ? 'bg-white text-blue-600 shadow-sm'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          <Ban className="h-4 w-4 inline mr-2" />
          黑名单管理 ({blacklistedItems.length})
        </button>
      </div>

      {/* 搜索和筛选 */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <input
              type="text"
              placeholder={
                activeTab === 'project-reports' ? '搜索项目ID、标题或创建者...' :
                activeTab === 'user-reports' ? '搜索用户信息...' :
                '搜索黑名单项目或用户...'
              }
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
          <button
            onClick={fetchBlacklistData}
            disabled={loading}
            className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <svg 
              className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} 
              fill="none" 
              stroke="currentColor" 
              viewBox="0 0 24 24"
            >
              <path 
                strokeLinecap="round" 
                strokeLinejoin="round" 
                strokeWidth={2} 
                d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" 
              />
            </svg>
            {loading ? '刷新中...' : '刷新'}
          </button>
          </div>
        </div>
        
      {/* 项目举报管理 */}
      {activeTab === 'project-reports' && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          <div className="p-6 border-b border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900 flex items-center">
              <FileText className="h-5 w-5 text-orange-600 mr-2" />
              待审批的项目举报
            </h3>
            <p className="text-sm text-gray-600 mt-1">处理针对项目的举报，维护平台项目质量</p>
          </div>
          
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    项目信息
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    举报人
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    举报原因
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    状态
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    详情
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    操作
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredProjectReports.map((report) => (
                  <tr key={report._id}>
                    <td className="px-6 py-4">
                      <div className="flex items-center space-x-3">
                        <div className="flex-shrink-0 h-12 w-12 bg-gray-100 rounded-lg flex items-center justify-center overflow-hidden">
                          {report.projectImage ? (
                            <img
                              src={report.projectImage}
                              alt={report.projectTitle}
                              className="w-full h-full object-cover"
                              onError={(e) => {
                                e.currentTarget.style.display = 'none'
                                const nextElement = e.currentTarget.nextElementSibling as HTMLElement
                                if (nextElement) {
                                  nextElement.style.display = 'flex'
                                }
                              }}
                            />
                          ) : null}
                          <div className={`h-full w-full flex items-center justify-center ${report.projectImage ? 'hidden' : 'flex'}`}>
                            <FileText className="h-6 w-6 text-gray-400" />
                          </div>
                        </div>
                        <div>
                          <div className="text-sm font-medium text-gray-900">
                            ID: {formatProjectId(report.projectId)}
                          </div>
                          <div className="text-sm text-gray-500">
                            {report.projectTitle}
                          </div>
                          <div className="text-xs text-gray-400">
                            创建者: {report.creator}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      <div className="font-medium">
                        {report.reportCount && report.reportCount > 1 
                          ? `${report.reportCount} 人举报` 
                          : report.reporterName
                        }
                      </div>
                      <div className="text-xs text-gray-500">
                        {report.reportCount && report.reportCount > 1 
                          ? `点击查看所有举报人` 
                          : report.reporterEmail
                        }
                      </div>
                      {report.isFromBlockchain && (
                        <div className="text-xs text-blue-600 mt-1">📋 区块链举报</div>
                      )}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900 max-w-xs">
                      <div className="truncate">
                        {report.reportCount && report.reportCount > 1 
                          ? `${getReasonLabel(report.reason)} 等${report.reportCount}种原因` 
                          : getReasonLabel(report.reason)
                        }
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                        report.status === 'pending' 
                          ? 'bg-yellow-100 text-yellow-800'
                          : report.status === 'approved'
                          ? 'bg-green-100 text-green-800'
                          : 'bg-red-100 text-red-800'
                      }`}>
                        {report.status === 'pending' ? '待审批' : 
                         report.status === 'approved' ? '已通过' : '已拒绝'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      <button
                        onClick={() => {
                          setSelectedReport(report)
                          setShowReportDetail(true)
                        }}
                        className="text-blue-600 hover:text-blue-800 font-medium"
                      >
                        查看详情
                      </button>
                    </td>
                    <td className="px-6 py-4 text-sm font-medium">
                      <div className="flex space-x-2">
                        {report.status === 'pending' && (
                          <>
                            <button
                              onClick={() => handleProjectReportAction(report._id, 'approve')}
                              className="text-green-600 hover:text-green-900"
                              title="审批通过"
                            >
                              <CheckCircle className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => handleProjectReportAction(report._id, 'reject')}
                              className="text-red-600 hover:text-red-900"
                              title="审批拒绝"
                            >
                              <XCircle className="h-4 w-4" />
                            </button>
                          </>
                        )}
                        <button
                          onClick={() => {/* 查看详情 */}}
                          className="text-blue-600 hover:text-blue-900"
                          title="查看详情"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          
          {filteredProjectReports.length === 0 && (
            <div className="text-center py-8">
              <FileText className="h-12 w-12 text-gray-400 mx-auto mb-2" />
              <p className="text-gray-500">暂无项目举报记录</p>
            </div>
          )}
        </div>
      )}

      {/* 用户举报管理 */}
      {activeTab === 'user-reports' && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          <div className="p-6 border-b border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900 flex items-center">
              <User className="h-5 w-5 text-red-600 mr-2" />
              待审批的用户举报
            </h3>
            <p className="text-sm text-gray-600 mt-1">处理针对用户的举报，维护平台用户环境</p>
          </div>
          
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    被举报用户
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    举报人
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    举报原因
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    状态
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    操作
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredUserReports.map((report) => (
                  <tr key={report._id}>
                    <td className="px-6 py-4">
                      <div className="flex items-center space-x-3">
                        <div className="flex-shrink-0 h-10 w-10">
                          <div className="h-10 w-10 rounded-full bg-gray-100 flex items-center justify-center">
                            <User className="h-5 w-5 text-gray-600" />
                          </div>
                        </div>
                        <div>
                          <div className="text-sm font-medium text-gray-900">
                            {report.reportedUserName}
                          </div>
                          <div className="text-sm text-gray-500">
                            {report.reportedUserEmail}
                          </div>
                          <div className="text-xs text-gray-400 font-mono">
                            {report.reportedUser.slice(0, 10)}...{report.reportedUser.slice(-8)}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      <div>{report.reporterName}</div>
                      <div className="text-xs text-gray-500">{report.reporterEmail}</div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900 max-w-xs">
                      <div className="truncate">{getReasonLabel(report.reason)}</div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                        report.status === 'pending' 
                          ? 'bg-yellow-100 text-yellow-800'
                          : report.status === 'approved'
                          ? 'bg-green-100 text-green-800'
                          : 'bg-red-100 text-red-800'
                      }`}>
                        {report.status === 'pending' ? '待审批' : 
                         report.status === 'approved' ? '已通过' : '已拒绝'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm font-medium">
                      <div className="flex space-x-2">
                        {report.status === 'pending' && (
                          <>
                            <button
                              onClick={() => handleUserReportAction(report._id, 'approve')}
                              className="text-green-600 hover:text-green-900"
                              title="审批通过"
                            >
                              <CheckCircle className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => handleUserReportAction(report._id, 'reject')}
                              className="text-red-600 hover:text-red-900"
                              title="审批拒绝"
                            >
                              <XCircle className="h-4 w-4" />
                            </button>
                          </>
                        )}
                        <button
                          onClick={() => {/* 查看详情 */}}
                          className="text-blue-600 hover:text-blue-900"
                          title="查看详情"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          
          {filteredUserReports.length === 0 && (
            <div className="text-center py-8">
              <User className="h-12 w-12 text-gray-400 mx-auto mb-2" />
              <p className="text-gray-500">暂无用户举报记录</p>
            </div>
          )}
        </div>
      )}

      {/* 黑名单管理 */}
      {activeTab === 'blacklist' && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          <div className="p-6 border-b border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900 flex items-center">
              <Ban className="h-5 w-5 text-red-600 mr-2" />
              黑名单管理
            </h3>
            <p className="text-sm text-gray-600 mt-1">管理已被拉黑的项目和用户，可以查看详情或移出黑名单</p>
          </div>
          
          <div className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredBlacklistedItems.map((item) => (
                <div key={item._id} className="border border-gray-200 rounded-lg overflow-hidden">
                  {/* 项目类型 */}
                  {item.type === 'project' && (
                    <>
                      <div className="relative">
                        <img
                          src={item.projectImage || '/default-project-image.jpg'}
                          alt={item.projectTitle}
                          className="w-full h-48 object-cover"
                        />
                        <div className="absolute top-2 left-2">
                          <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-red-100 text-red-800">
                            已拉黑
                          </span>
          </div>
        </div>
                      <div className="p-4">
                        <h4 className="text-lg font-semibold text-gray-900 mb-2">
                          {item.projectTitle}
                        </h4>
                        <div className="space-y-2 text-sm text-gray-600">
                          <div>项目ID: {formatProjectId(item.projectId || '')}</div>
                          <div>创建者: {item.creator}</div>
                          <div>目标金额: {item.targetAmount} KNS</div>
                          <div>已筹集: {item.currentAmount} KNS</div>
                          <div>创建时间: {item.createdAt ? new Date(item.createdAt).toLocaleDateString('zh-CN') : '未知'}</div>
                        </div>
                        <div className="mt-4 pt-4 border-t border-gray-200">
                          <div className="grid grid-cols-3 gap-4 text-center text-sm">
                            <div>
                              <div className="font-semibold text-gray-900">{item.donors || 0}</div>
                              <div className="text-gray-500">捐赠者</div>
                            </div>
                            <div>
                              <div className="font-semibold text-gray-900">
                                {item.remainingDays !== undefined ? item.remainingDays : 
                                 (item.deadline ? Math.ceil((new Date(item.deadline).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)) : 0)}
                              </div>
                              <div className="text-gray-500">剩余天数</div>
                            </div>
                            <div>
                              <div className="font-semibold text-gray-900 truncate">
                                {item.creator?.slice(0, 6)}...{item.creator?.slice(-4)}
      </div>
                              <div className="text-gray-500">组织者</div>
          </div>
                  </div>
                </div>
                  </div>
                    </>
                  )}
                  
                  {/* 用户类型 */}
                  {item.type === 'user' && (
                    <div className="p-4">
                      <div className="flex items-center space-x-3 mb-4">
                        <div className="flex-shrink-0 h-12 w-12">
                          <div className="h-12 w-12 rounded-full bg-red-100 flex items-center justify-center">
                            <User className="h-6 w-6 text-red-600" />
                          </div>
                        </div>
                        <div>
                          <h4 className="text-lg font-semibold text-gray-900">
                            {item.userName}
                          </h4>
                          <div className="text-sm text-gray-500">{item.userEmail}</div>
                        </div>
                  </div>
                      <div className="space-y-2 text-sm text-gray-600">
                        <div>钱包地址: {item.walletAddress?.slice(0, 10)}...{item.walletAddress?.slice(-8)}</div>
                        <div>举报次数: {item.reportCount}</div>
                        <div>拉黑时间: {new Date(item.blacklistedAt).toLocaleDateString()}</div>
                  </div>
                </div>
                  )}
                  
                  {/* 操作按钮 */}
                  <div className="px-4 pb-4">
                    <div className="flex space-x-2">
                      <button
                        onClick={() => handleRemoveFromBlacklist(item._id)}
                        className="flex-1 bg-green-600 text-white px-3 py-2 rounded-md text-sm hover:bg-green-700 transition-colors"
                      >
                        移出黑名单
                      </button>
                  <button
                        onClick={() => {/* 查看详情 */}}
                        className="px-3 py-2 border border-gray-300 rounded-md text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                      >
                    查看详情
                  </button>
                </div>
                </div>
              </div>
            ))}
      </div>

            {filteredBlacklistedItems.length === 0 && (
              <div className="text-center py-8">
                <Ban className="h-12 w-12 text-gray-400 mx-auto mb-2" />
                <p className="text-gray-500">暂无黑名单项目或用户</p>
              </div>
            )}
          </div>
          </div>
        )}

      {/* 举报详情弹窗 */}
      {showReportDetail && selectedReport && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200">
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-semibold text-gray-900">举报详情</h3>
              <button
                  onClick={() => setShowReportDetail(false)}
                  className="text-gray-400 hover:text-gray-600"
              >
                  <X className="h-6 w-6" />
              </button>
              </div>
            </div>
            
            <div className="p-6 space-y-6">
              {/* 项目信息 */}
              <div className="bg-gray-50 p-4 rounded-lg">
                <h4 className="font-medium text-gray-900 mb-3">被举报项目</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">项目标题</label>
                    <p className="mt-1 text-sm text-gray-900">{selectedReport.projectTitle}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">项目ID</label>
                    <p className="mt-1 text-sm text-gray-900">{formatProjectId(selectedReport.projectId)}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">创建者</label>
                    <p className="mt-1 text-sm text-gray-900">{selectedReport.creator}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">目标金额</label>
                    <p className="mt-1 text-sm text-gray-900">{selectedReport.targetAmount} KNS</p>
                  </div>
                </div>
              </div>
              
              {/* 举报信息 */}
              <div className="bg-gray-50 p-4 rounded-lg">
                <h4 className="font-medium text-gray-900 mb-3">
                  举报信息 
                  {selectedReport.reportCount && selectedReport.reportCount > 1 && (
                    <span className="ml-2 text-sm text-blue-600">
                      (共 {selectedReport.reportCount} 人举报)
                    </span>
                  )}
                </h4>
                
                {selectedReport.allReporters && selectedReport.allReporters.length > 1 ? (
                  // 多个举报人
                  <div className="space-y-4">
                    {selectedReport.allReporters.map((reporter, index) => (
                      <div key={index} className="bg-white p-3 rounded border">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs font-medium text-gray-600">举报人 {index + 1}</label>
                            <p className="mt-1 text-sm text-gray-900">{reporter.name}</p>
                            <p className="text-xs text-gray-500">{reporter.email}</p>
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-gray-600">举报时间</label>
                            <p className="mt-1 text-sm text-gray-900">
                              {new Date(reporter.createdAt).toLocaleString('zh-CN')}
                            </p>
                          </div>
                          <div className="md:col-span-2">
                            <label className="block text-xs font-medium text-gray-600">举报原因</label>
                            <p className="mt-1 text-sm text-gray-900">{getReasonLabel(reporter.reason) || '无举报原因'}</p>
                          </div>
                          <div className="md:col-span-2">
                            <label className="block text-xs font-medium text-gray-600">证据描述</label>
                            <p className="mt-1 text-sm text-gray-900 bg-gray-50 p-2 rounded">
                              {reporter.evidence || '无证据描述'}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  // 单个举报人
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700">举报人</label>
                      <p className="mt-1 text-sm text-gray-900">{selectedReport.reporterName}</p>
                      <p className="text-xs text-gray-500">{selectedReport.reporterEmail}</p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700">举报时间</label>
                      <p className="mt-1 text-sm text-gray-900">
                        {new Date(selectedReport.createdAt).toLocaleString('zh-CN')}
                      </p>
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-sm font-medium text-gray-700">举报原因</label>
                      <p className="mt-1 text-sm text-gray-900">{getReasonLabel(selectedReport.reason) || '无举报原因'}</p>
                    </div>
                  </div>
                )}
              </div>
              
              {/* 证据信息 */}
              <div className="bg-gray-50 p-4 rounded-lg">
                <h4 className="font-medium text-gray-900 mb-3">证据材料</h4>
                <div>
                  <label className="block text-sm font-medium text-gray-700">文字证据</label>
                  <p className="mt-1 text-sm text-gray-900 bg-white p-3 rounded border">
                    {selectedReport.evidence ? 
                      selectedReport.evidence
                        .replace(/ipfs:\/\/[A-Za-z0-9]+/g, '') // 删除IPFS链接
                        .replace(/图片证据:\s*/g, '') // 删除"图片证据:"文本
                        .replace(/\n\s*\n/g, '\n') // 清理多余的空行
                        .trim() : 
                      '无文字证据'
                    }
                  </p>
                </div>
                
                {/* 图片证据显示 */}
                {selectedReport.evidenceImages && selectedReport.evidenceImages.length > 0 && (
                  <div className="mt-4">
                    <label className="block text-sm font-medium text-gray-700">图片证据</label>
                    <div className="mt-2 grid grid-cols-2 md:grid-cols-3 gap-4">
                      {selectedReport.evidenceImages.map((imageUrl, index) => {
                        // 处理IPFS链接
                        let imageSrc = imageUrl
                        if (imageUrl.startsWith('ipfs://')) {
                          const hash = imageUrl.replace('ipfs://', '')
                          imageSrc = `https://gateway.pinata.cloud/ipfs/${hash}`
                        }
                        
                        return (
                          <div key={index} className="relative">
                            <img
                              src={imageSrc}
                              alt={`证据图片 ${index + 1}`}
                              className="w-full h-32 object-cover rounded-lg border"
                              onError={(e) => {
                                console.error('图片加载失败:', imageSrc)
                                e.currentTarget.src = '/default-image.jpg'
                              }}
                            />
                            <div className="absolute bottom-2 right-2 bg-black bg-opacity-50 text-white text-xs px-2 py-1 rounded">
                              {index + 1}
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )}
              </div>
              
              {/* 审批状态 */}
              <div className="bg-gray-50 p-4 rounded-lg">
                <h4 className="font-medium text-gray-900 mb-3">审批状态</h4>
                <div className="flex items-center space-x-2">
                  <span className={`inline-flex px-3 py-1 text-sm font-semibold rounded-full ${
                    selectedReport.status === 'pending' 
                      ? 'bg-yellow-100 text-yellow-800'
                      : selectedReport.status === 'approved'
                      ? 'bg-green-100 text-green-800'
                      : 'bg-red-100 text-red-800'
                  }`}>
                    {selectedReport.status === 'pending' ? '待审批' : 
                     selectedReport.status === 'approved' ? '已通过' : '已拒绝'}
                  </span>
                  {selectedReport.reviewedBy && (
                    <span className="text-sm text-gray-500">
                      审批人: {selectedReport.reviewedBy}
                    </span>
                  )}
                </div>
              </div>
            </div>
            
            <div className="p-6 border-t border-gray-200 flex justify-end space-x-3">
              <button
                onClick={() => setShowReportDetail(false)}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-md"
              >
                关闭
              </button>
              {selectedReport.status === 'pending' && (
                <>
                  <button
                    onClick={() => {
                      handleProjectReportAction(selectedReport._id, 'approve')
                      setShowReportDetail(false)
                    }}
                    className="px-4 py-2 text-sm font-medium text-white bg-green-600 hover:bg-green-700 rounded-md"
                  >
                    审批通过
                  </button>
              <button
                    onClick={() => {
                      handleProjectReportAction(selectedReport._id, 'reject')
                      setShowReportDetail(false)
                    }}
                    className="px-4 py-2 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded-md"
                  >
                    审批拒绝
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}