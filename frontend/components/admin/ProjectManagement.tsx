import { useState } from 'react'
import { Search, Eye, AlertTriangle, CheckCircle, Trash2 } from 'lucide-react'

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
  blacklisted?: boolean
  creator: {
    _id: string
    name: string
    email: string
  }
  createdAt: string
}

interface ProjectManagementProps {
  projects: Project[]
  onProjectAction: (projectId: string, action: 'pause' | 'resume' | 'delete' | 'remove-blacklist') => void
  onRefresh: () => void
}

export default function ProjectManagement({ projects, onProjectAction, onRefresh }: ProjectManagementProps) {
  const [searchTerm, setSearchTerm] = useState('')
  const [filterStatus, setFilterStatus] = useState('all')

  // 获取已结束项目的数量
  const expiredProjectsCount = projects.filter(project => {
    const endDate = new Date(project.deadline)
    return endDate < new Date()
  }).length

  // 批量删除已结束项目
  const handleDeleteExpiredProjects = async () => {
    if (!confirm(`确定要删除 ${expiredProjectsCount} 个已结束的项目吗？此操作不可撤销。`)) {
      return
    }

    try {
      const expiredProjects = projects.filter(project => {
        const endDate = new Date(project.deadline)
        return endDate < new Date()
      })

      // 批量删除
      const deletePromises = expiredProjects.map(project => 
        onProjectAction(project._id, 'delete')
      )

      await Promise.all(deletePromises)
      onRefresh() // 刷新项目列表
    } catch (error) {
      console.error('批量删除失败:', error)
    }
  }

  // 获取状态样式和文本
  const getStatusInfo = (project: Project) => {
    // 优先检查黑名单状态
    if (project.blacklisted === true) {
      return {
        className: 'inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-red-100 text-red-800',
        label: '黑名单'
      }
    }

    const statusConfig = {
      active: { bg: 'bg-green-100', text: 'text-green-800', label: '活跃' },
      completed: { bg: 'bg-blue-100', text: 'text-blue-800', label: '已完成' },
      expired: { bg: 'bg-red-100', text: 'text-red-800', label: '已过期' },
      paused: { bg: 'bg-yellow-100', text: 'text-yellow-800', label: '已暂停' },
      pending: { bg: 'bg-gray-100', text: 'text-gray-800', label: '待审批' }
    }
    
    const config = statusConfig[project.status] || { bg: 'bg-gray-100', text: 'text-gray-800', label: '未知' }
    return {
      className: `inline-flex px-2 py-1 text-xs font-semibold rounded-full ${config.bg} ${config.text}`,
      label: config.label
    }
  }

  // 渲染操作按钮
  const renderActionButtons = (project: Project, isMobile = false) => {
    const buttonSize = isMobile ? 'p-2' : 'p-1'
    
    return (
      <div className="flex items-center space-x-2">
        <button
          onClick={() => window.open(`/projects/${project._id}`, '_blank')}
          className={`text-blue-600 hover:text-blue-900 ${buttonSize}`}
          title="查看详情"
        >
          <Eye className="h-4 w-4" />
        </button>
        
        {/* 黑名单项目的特殊操作 */}
        {project.blacklisted === true ? (
          <button
            onClick={() => onProjectAction(project._id, 'remove-blacklist')}
            className={`text-green-600 hover:text-green-900 ${buttonSize}`}
            title="移出黑名单"
          >
            <CheckCircle className="h-4 w-4" />
          </button>
        ) : project.status === 'active' ? (
          <button
            onClick={() => onProjectAction(project._id, 'pause')}
            className={`text-yellow-600 hover:text-yellow-900 ${buttonSize}`}
            title="暂停项目"
          >
            <AlertTriangle className="h-4 w-4" />
          </button>
        ) : (
          <button
            onClick={() => onProjectAction(project._id, 'resume')}
            className={`text-green-600 hover:text-green-900 ${buttonSize}`}
            title="恢复项目"
          >
            <CheckCircle className="h-4 w-4" />
          </button>
        )}
        <button
          onClick={() => onProjectAction(project._id, 'delete')}
          className={`text-red-600 hover:text-red-900 ${buttonSize}`}
          title="删除项目"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
    )
  }

  const filteredProjects = projects.filter(project => {
    const matchesSearch = project.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (project.creator?.name || '未知用户').toLowerCase().includes(searchTerm.toLowerCase())
    
    // 处理状态过滤，包括黑名单状态
    let matchesStatus = true
    if (filterStatus !== 'all') {
      if (filterStatus === 'blacklisted') {
        matchesStatus = project.blacklisted === true
      } else {
        matchesStatus = project.status === filterStatus && project.blacklisted !== true
      }
    }
    
    return matchesSearch && matchesStatus
  })

  return (
    <div className="bg-white rounded-lg shadow-sm">
      <div className="px-4 sm:px-6 py-4 border-b border-gray-200">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0">
          <h3 className="text-lg font-medium text-gray-900">项目管理</h3>
          <div className="flex flex-col sm:flex-row items-start sm:items-center space-y-3 sm:space-y-0 sm:space-x-4">
            {/* 批量删除已结束项目按钮 */}
            {expiredProjectsCount > 0 && (
              <button
                onClick={handleDeleteExpiredProjects}
                className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors flex items-center space-x-2 w-full sm:w-auto justify-center"
              >
                <Trash2 className="h-4 w-4" />
                <span>清理已结束项目 ({expiredProjectsCount})</span>
              </button>
            )}
            
            <div className="flex flex-col sm:flex-row items-start sm:items-center space-y-3 sm:space-y-0 sm:space-x-4 w-full sm:w-auto">
              <div className="flex items-center space-x-2 w-full sm:w-auto">
                <Search className="h-4 w-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="搜索项目..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-blue-500 focus:border-blue-500 w-full sm:w-48"
                />
              </div>
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-blue-500 focus:border-blue-500 w-full sm:w-32"
              >
                <option value="all">所有状态</option>
                <option value="active">活跃</option>
                <option value="completed">已完成</option>
                <option value="expired">已过期</option>
                <option value="paused">已暂停</option>
                <option value="pending">待审批</option>
                <option value="blacklisted">黑名单</option>
              </select>
            </div>
          </div>
        </div>
      </div>
      
      {/* 移动端卡片视图 */}
      <div className="block lg:hidden">
        <div className="space-y-4 p-4">
          {filteredProjects.map((project) => {
            const statusInfo = getStatusInfo(project)
            return (
              <div key={project._id} className="border border-gray-200 rounded-lg p-4 space-y-3">
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <h4 className="text-sm font-medium text-gray-900 truncate">{project.title}</h4>
                    <p className="text-sm text-gray-500 mt-1 line-clamp-2">{project.description}</p>
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-gray-500">创建者:</span>
                    <span className="ml-2 text-gray-900">{project.creator?.name || '未知用户'}</span>
                  </div>
                  <div>
                    <span className="text-gray-500">状态:</span>
                    <span className={statusInfo.className}>
                      {statusInfo.label}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-500">目标:</span>
                    <span className="ml-2 text-gray-900">{project.targetAmount.toLocaleString()} KNS</span>
                  </div>
                  <div>
                    <span className="text-gray-500">已筹集:</span>
                    <span className="ml-2 text-gray-900">{project.currentAmount.toLocaleString()} KNS</span>
                  </div>
                </div>
                
                <div className="flex items-center justify-between pt-3 border-t border-gray-100">
                  {renderActionButtons(project, true)}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* 桌面端表格视图 */}
      <div className="hidden lg:block">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                项目名称
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                创建者
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                目标金额
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                已筹集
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
            {filteredProjects.map((project) => {
              const statusInfo = getStatusInfo(project)
              return (
                <tr key={project._id}>
                  <td className="px-6 py-4">
                    <div className="max-w-xs">
                      <div className="text-sm font-medium text-gray-900 truncate">{project.title}</div>
                      <div className="text-sm text-gray-500 truncate">{project.description}</div>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-900">
                    {project.creator?.name || '未知用户'}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-900">
                    {project.targetAmount.toLocaleString()} KNS
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-900">
                    {project.currentAmount.toLocaleString()} KNS
                  </td>
                  <td className="px-6 py-4">
                    <span className={statusInfo.className}>
                      {statusInfo.label}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm font-medium">
                    {renderActionButtons(project, false)}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}


