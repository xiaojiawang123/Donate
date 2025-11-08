'use client'

import { useState } from 'react'
import { Search, Edit, Trash2, Eye, Users, Calendar, Mail, Shield } from 'lucide-react'
import { api } from '@/lib/api'
import toast from 'react-hot-toast'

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
  walletAddress?: string // 新增钱包地址
  blacklisted?: boolean // 新增黑名单状态
}

interface UserManagementProps {
  users: User[]
  onUserAction: (userId: string, action: 'suspend' | 'activate' | 'delete' | 'blacklist' | 'remove-blacklist') => void
  onRefresh: () => void
}

export default function UserManagement({ users, onUserAction, onRefresh }: UserManagementProps) {
  const [searchTerm, setSearchTerm] = useState('')
  const [filterRole, setFilterRole] = useState('all')
  const [sortBy, setSortBy] = useState('newest')

  // 过滤和排序用户
  const filteredUsers = users
    .filter(user => {
      const matchesSearch = user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           user.email.toLowerCase().includes(searchTerm.toLowerCase())
      const matchesRole = filterRole === 'all' || user.role === filterRole
      return matchesSearch && matchesRole
    })
    .sort((a, b) => {
      switch (sortBy) {
        case 'newest':
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        case 'oldest':
          return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        case 'most-donations':
          return b.totalDonations - a.totalDonations
        case 'name':
          return a.name.localeCompare(b.name)
        default:
          return 0
      }
    })

  const handleRoleChange = async (userId: string, newRole: 'user' | 'admin') => {
    try {
      await api.put(`/admin/users/${userId}/role`, { role: newRole })
      toast.success('用户角色更新成功')
      onRefresh()
    } catch (error) {
      console.error('更新用户角色失败:', error)
      toast.error('更新用户角色失败')
    }
  }

  const handleToggleStatus = async (userId: string, isActive: boolean) => {
    try {
      await api.put(`/admin/users/${userId}/status`, { isActive: !isActive })
      toast.success(`用户${isActive ? '禁用' : '启用'}成功`)
      onRefresh()
    } catch (error) {
      console.error('更新用户状态失败:', error)
      toast.error('更新用户状态失败')
    }
  }

  const handleDeleteUser = async (userId: string) => {
    if (!confirm('确定要删除这个用户吗？此操作不可撤销。')) {
      return
    }

    try {
      await api.delete(`/admin/users/${userId}`)
      toast.success('用户删除成功')
      onRefresh()
    } catch (error) {
      console.error('删除用户失败:', error)
      toast.error('删除用户失败')
    }
  }


  return (
    <div className="space-y-6">
      {/* 搜索和筛选 */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* 搜索框 */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
            <input
              type="text"
              placeholder="搜索用户..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
          
          {/* 角色筛选 */}
          <select
            value={filterRole}
            onChange={(e) => setFilterRole(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="all">所有角色</option>
            <option value="user">普通用户</option>
            <option value="admin">管理员</option>
          </select>
          
          {/* 排序 */}
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="newest">最新注册</option>
            <option value="oldest">最早注册</option>
            <option value="most-donations">捐赠最多</option>
            <option value="name">按姓名</option>
          </select>
        </div>
      </div>

      {/* 用户列表 */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  用户信息
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  角色
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  统计
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  状态
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  注册时间
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  操作
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredUsers.map((user) => (
                <tr key={user._id}>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className="flex-shrink-0 h-10 w-10">
                        <div className="h-10 w-10 rounded-full bg-gray-300 flex items-center justify-center">
                          <Users className="h-5 w-5 text-gray-600" />
                        </div>
                      </div>
                      <div className="ml-4">
                        <div className="text-sm font-medium text-gray-900">{user.name}</div>
                        <div className="text-sm text-gray-500">{user.email}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                      user.role === 'admin' ? 'bg-purple-100 text-purple-800' : 'bg-gray-100 text-gray-800'
                    }`}>
                      {user.role === 'admin' ? '管理员' : '普通用户'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    <div>捐赠: {user.totalDonations.toLocaleString()} KNS</div>
                    <div>项目: {user.projectsCount}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex flex-col space-y-1">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                        user.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                      }`}>
                        {user.isActive ? '活跃' : '已禁用'}
                      </span>
                      {user.blacklisted && (
                        <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-red-100 text-red-800">
                          黑名单
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {new Date(user.createdAt).toLocaleDateString('zh-CN')}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <div className="flex flex-col space-y-1">
                      <div className="flex space-x-2">
                        <button
                          onClick={() => handleRoleChange(user._id, user.role === 'admin' ? 'user' : 'admin')}
                          className="text-blue-600 hover:text-blue-900 text-xs"
                        >
                          {user.role === 'admin' ? '降级' : '升级'}
                        </button>
                        <button
                          onClick={() => handleToggleStatus(user._id, user.isActive)}
                          className="text-yellow-600 hover:text-yellow-900 text-xs"
                        >
                          {user.isActive ? '禁用' : '启用'}
                        </button>
                      </div>
                      <div className="flex space-x-2">
                        {user.blacklisted ? (
                          <button
                            onClick={() => onUserAction(user._id, 'remove-blacklist')}
                            className="text-green-600 hover:text-green-900 text-xs"
                          >
                            移出黑名单
                          </button>
                        ) : (
                          <button
                            onClick={() => onUserAction(user._id, 'blacklist')}
                            className="text-red-600 hover:text-red-900 text-xs"
                          >
                            加入黑名单
                          </button>
                        )}
                        <button
                          onClick={() => onUserAction(user._id, 'delete')}
                          className="text-red-600 hover:text-red-900 text-xs"
                        >
                          删除
                        </button>
                      </div>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
