'use client'

import { useState, useEffect } from 'react'
import { 
  Users, 
  DollarSign, 
  BarChart3, 
  Settings, 
  Eye, 
  Edit, 
  Trash2, 
  Plus,
  Calendar,
  TrendingUp,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Filter,
  Search,
  Download,
  RefreshCw,
  Shield,
  Activity,
  Loader2,
  Award,
  Star,
  Crown,
  Zap,
  LogOut
} from 'lucide-react'
import { api } from '@/lib/api'
import toast from 'react-hot-toast'
import AdminNavbar from './AdminNavbar'
import Dashboard from './Dashboard'
import ProjectManagement from './ProjectManagement'
import ProjectApproval from './ProjectApproval'
import UserManagement from './UserManagement'
import DonationRecords from './DonationRecords'
import SystemSettings from './SystemSettings'
import CertificateManagement from './CertificateManagement'
import BlacklistManagement from './BlacklistManagement'
import { useAuth } from '@/contexts/AuthContext'
import './admin.css'

// 统一的类型定义
interface Project {
  _id: string
  title: string
  description: string
  targetAmount: number
  currentAmount: number
  donors: number
  deadline: string
  status: 'active' | 'completed' | 'expired' | 'paused' | 'pending'
  approvalStatus: 'pending' | 'approved' | 'rejected'
  approvalNote?: string
  approvedBy?: {
    _id: string
    name: string
    email: string
  }
  approvedAt?: string
  creator: {
    _id: string
    name: string
    email: string
  }
  createdAt: string
  imageUrl?: string
  category?: string
  blockchainData?: {
    campaignId: string;
    nftFrameworkCID: string;
    durationInDays: number;
    creatorWalletAddress: string;
  };
}

interface User {
  _id: string
  name: string
  email: string
  role: 'user' | 'admin'
  totalDonations: number
  donationCount: number
  projectsCount: number
  createdAt: string
  lastLogin?: string
  isActive: boolean
  status: 'active' | 'suspended'
}

interface Donation {
  _id: string
  projectId: string
  projectTitle: string
  donorId: string
  donorName: string
  amount: number
  createdAt: string
}

interface DashboardStats {
  totalProjects: number
  totalUsers: number
  totalDonations: number
  totalAmount: number
  activeProjects: number
  completedProjects: number
  recentDonations: Donation[]
  monthlyStats: {
    month: string
    projects: number
    donations: number
    amount: number
  }[]
}

export default function AdminDashboard() {
  const { user, logout } = useAuth()
  const [activeTab, setActiveTab] = useState<'dashboard' | 'projects' | 'approvals' | 'users' | 'donations' | 'settings' | 'certificates' | 'blacklist'>('dashboard')
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [projects, setProjects] = useState<Project[]>([])
  const [pendingProjects, setPendingProjects] = useState<Project[]>([])
  const [users, setUsers] = useState<User[]>([])
  const [donations, setDonations] = useState<Donation[]>([])
  const [generatingBlockchainData, setGeneratingBlockchainData] = useState<string | null>(null);
  const [batchGenerating, setBatchGenerating] = useState(false);

  useEffect(() => {
    fetchDashboardData()
  }, [])

  const fetchDashboardData = async () => {
    try {
      setLoading(true)
      
      // 获取仪表板统计数据
      const statsResponse = await api.get('/admin/dashboard')
      
      if (statsResponse.data.isDemoData) {
        console.warn('⚠️  仪表盘使用模拟数据:', statsResponse.data.message)
      }
      
      setStats(statsResponse.data)
      
      // 获取项目列表
      const projectsResponse = await api.get('/admin/projects')
      console.log('📊 项目管理 - 获取项目数据:', projectsResponse.data)
      setProjects(projectsResponse.data || []) // 直接使用 data，不需要 .projects
      
      // 获取待审批项目列表
      const pendingResponse = await api.get('/admin/pending-projects')
      setPendingProjects(pendingResponse.data.projects || [])
      
      // 获取用户列表
      const usersResponse = await api.get('/admin/users')
      setUsers(usersResponse.data.users || [])
      
      // 获取捐赠记录
      console.log('正在获取捐赠记录...')
      const donationsResponse = await api.get('/admin/donations')
      console.log('捐赠记录响应:', donationsResponse.data)
      
      if (donationsResponse.data.isDemoData) {
        console.warn('⚠️  当前使用模拟数据:', donationsResponse.data.message)
      }
      
      setDonations(donationsResponse.data.donations || [])
      
    } catch (error: any) {
      console.error('获取管理员数据失败:', error)
      console.error('错误详情:', error.response?.data)
      toast.error('获取数据失败')
    } finally {
      setLoading(false)
    }
  }

  const handleProjectAction = async (projectId: string, action: 'pause' | 'resume' | 'delete' | 'remove-blacklist') => {
    try {
      if (action === 'delete') {
        if (!confirm('确定要删除这个项目吗？此操作不可撤销。')) return
      }
      
      if (action === 'remove-blacklist') {
        if (!confirm('确定要将此项目移出黑名单吗？')) return
      }
      
      await api.post(`/admin/projects/${projectId}/${action}`)
      
      const actionMessages = {
        'pause': '暂停',
        'resume': '恢复', 
        'delete': '删除',
        'remove-blacklist': '移出黑名单'
      }
      
      toast.success(`项目${actionMessages[action]}成功`)
      fetchDashboardData()
    } catch (error: any) {
      console.error('操作失败:', error)
      toast.error('操作失败')
    }
  }

  const handleUserAction = async (userId: string, action: 'suspend' | 'activate' | 'delete' | 'blacklist' | 'remove-blacklist') => {
    try {
      if (action === 'delete') {
        if (!confirm('确定要删除这个用户吗？此操作不可撤销。')) return
      }
      
      if (action === 'blacklist') {
        if (!confirm('确定要将此用户加入黑名单吗？')) return
      }
      
      if (action === 'remove-blacklist') {
        if (!confirm('确定要将此用户移出黑名单吗？')) return
      }
      
      await api.post(`/admin/users/${userId}/${action}`)
      
      const actionMessages = {
        'suspend': '暂停',
        'activate': '激活',
        'delete': '删除',
        'blacklist': '加入黑名单',
        'remove-blacklist': '移出黑名单'
      }
      
      toast.success(`用户${actionMessages[action]}成功`)
      fetchDashboardData()
    } catch (error: any) {
      console.error('操作失败:', error)
      toast.error('操作失败')
    }
  }

  const handleProjectApproval = async (projectId: string, approvalStatus: 'approved' | 'rejected', approvalNote?: string) => {
    try {
      console.log('发送审批请求:', {
        projectId,
        approvalStatus,
        approvalNote,
        url: `/admin/projects/${projectId}/approve`
      });

      const response = await api.post(`/admin/projects/${projectId}/approve`, {
        approvalStatus,
        approvalNote
      });

      console.log('审批响应:', response.data);
      toast.success(`项目${approvalStatus === 'approved' ? '审批通过' : '审批拒绝'}成功`);
      fetchDashboardData();
    } catch (error: any) {
      console.error('审批失败:', error);
      console.error('错误详情:', {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message
      });
      
      // 显示更详细的错误信息
      const errorMessage = error.response?.data?.message || error.message || '审批失败';
      toast.error(errorMessage);
    }
  };

  const generateBlockchainData = async (projectId: string) => {
    setGeneratingBlockchainData(projectId);
    try {
      const response = await api.post(`/api/projects/${projectId}/generate-blockchain-data`);
      
      if (response.data.success) {
        toast.success('区块链数据生成成功！');
        fetchDashboardData();
      } else {
        throw new Error(response.data.message || '生成失败');
      }
    } catch (error: any) {
      console.error('生成区块链数据失败:', error);
      toast.error(`生成失败: ${error.message}`);
    } finally {
      setGeneratingBlockchainData(null);
    }
  };

  const batchGenerateBlockchainData = async () => {
    setBatchGenerating(true);
    try {
      const response = await api.post('/admin/projects/batch-generate-blockchain-data');
      
      if (response.data.success) {
        toast.success(`批量生成完成！成功: ${response.data.results.length}，失败: ${response.data.errors.length}`);
        fetchDashboardData(); // 刷新数据
      } else {
        throw new Error(response.data.message || '批量生成失败');
      }
    } catch (error: any) {
      console.error('批量生成失败:', error);
      toast.error(`批量生成失败: ${error.message}`);
    } finally {
      setBatchGenerating(false);
    }
  };

  const handleLogout = async () => {
    try {
      await logout()
      toast.success('退出登录成功')
    } catch (error: any) {
      console.error('退出登录失败:', error)
      toast.error('退出登录失败')
    }
  }

  if (loading) {
    return (
      <>
        <AdminNavbar />
        <div className="admin-container">
          <div className="loading-container">
            <div className="loading-spinner"></div>
            <p className="text-gray-600 mt-4">正在加载管理员面板...</p>
          </div>
        </div>
      </>
    )
  }

  return (
    <>
      <AdminNavbar />
      <div className="admin-container">
        <div className="admin-content">
          {/* 左侧边栏 */}
          <div className="admin-sidebar">
            {/* 侧边栏头部 */}
            <div className="admin-sidebar-header">
              <div className="admin-avatar-large">
                <Shield className="h-8 w-8" />
              </div>
              <div className="admin-user-info">
                <div className="admin-user-name">管理员</div>
                <div className="admin-user-email">{user?.email || 'admin@fundme.com'}</div>
                <div className="admin-user-role">系统管理员</div>
              </div>
            </div>

            {/* 导航菜单 */}
            <nav className="admin-nav">
              {[
                { id: 'dashboard', label: '仪表板', icon: BarChart3 },
                { id: 'projects', label: '项目管理', icon: Eye },
                { id: 'approvals', label: '项目审批', icon: AlertTriangle },
                { id: 'users', label: '用户管理', icon: Users },
                { id: 'donations', label: '捐赠记录', icon: DollarSign },
                { id: 'blacklist', label: '黑名单管理', icon: Shield },
                { id: 'settings', label: '系统设置', icon: Settings },
                { id: 'certificates', label: '证书管理', icon: Award }
              ].map((tab) => {
                const Icon = tab.icon
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id as any)}
                    className={`admin-nav-item ${activeTab === tab.id ? 'active' : ''}`}
                  >
                    <Icon className="h-5 w-5" />
                    <span>{tab.label}</span>
                  </button>
                )
              })}
            </nav>

            {/* 侧边栏底部 */}
            <div className="admin-sidebar-footer">
              <button
                onClick={handleLogout}
                className="admin-logout-btn"
              >
                <LogOut className="h-5 w-5" />
                <span>退出登录</span>
              </button>
            </div>
          </div>

          {/* 主内容区域 */}
          <div className="admin-main">
            <div className="admin-main-header">
              <h1 className="admin-main-title">
                {activeTab === 'dashboard' && '仪表板'}
                {activeTab === 'projects' && '项目管理'}
                {activeTab === 'approvals' && '项目审批'}
                {activeTab === 'users' && '用户管理'}
                {activeTab === 'donations' && '捐赠记录'}
                {activeTab === 'blacklist' && '黑名单管理'}
                {activeTab === 'settings' && '系统设置'}
                {activeTab === 'certificates' && '证书管理'}
              </h1>
              <p className="admin-main-subtitle">
                {activeTab === 'dashboard' && '系统概览和关键指标'}
                {activeTab === 'projects' && '管理所有募捐项目'}
                {activeTab === 'approvals' && '审批待审核的项目'}
                {activeTab === 'users' && '管理用户账户和权限'}
                {activeTab === 'donations' && '查看所有捐赠记录'}
                {activeTab === 'blacklist' && '管理用户举报和黑名单'}
                {activeTab === 'settings' && '系统配置和设置'}
                {activeTab === 'certificates' && '管理成就证书'}
              </p>
            </div>

            <div className="admin-main-content">
              {activeTab === 'dashboard' && (
                <Dashboard />
              )}
              
              {activeTab === 'projects' && (
                <ProjectManagement 
                  projects={projects} 
                  onProjectAction={handleProjectAction}
                  onRefresh={fetchDashboardData}
                />
              )}
              
              {activeTab === 'approvals' && (
                <ProjectApproval />
              )}
              
              {activeTab === 'users' && (
                <UserManagement 
                  users={users} 
                  onUserAction={handleUserAction}
                  onRefresh={fetchDashboardData}
                />
              )}
              
              {activeTab === 'donations' && (
                <DonationRecords donations={donations} />
              )}
              
              {activeTab === 'settings' && (
                <SystemSettings />
              )}

              {activeTab === 'certificates' && (
                <CertificateManagement onRefresh={fetchDashboardData} />
              )}

              {activeTab === 'blacklist' && (
                <BlacklistManagement />
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
