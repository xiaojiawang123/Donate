'use client'

import { useState, useEffect } from 'react'
import { Search, Grid, List, Heart, Users, DollarSign, Calendar, MapPin, ArrowRight, Eye } from 'lucide-react'
import { api } from '@/lib/api'
import toast from 'react-hot-toast'
import Link from 'next/link'

interface Project {
  id: string
  title: string
  description: string
  image: string
  targetAmount: number
  currentAmount: number
  donors: number
  endDate: string
  organizer: string
  createdAt: string
}

export default function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([])
  const [filteredProjects, setFilteredProjects] = useState<Project[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [sortBy, setSortBy] = useState('newest')
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')

  const sortOptions = [
    { value: 'newest', label: '最新创建' },
    { value: 'oldest', label: '最早创建' },
    { value: 'ending-soon', label: '即将结束' },
    { value: 'most-funded', label: '筹款最多' },
    { value: 'most-donors', label: '捐赠者最多' }
  ]

  useEffect(() => {
    fetchProjects()
  }, [])

  useEffect(() => {
    filterAndSortProjects()
  }, [projects, searchTerm, sortBy])

  const fetchProjects = async () => {
    try {
      setLoading(true)
      const response = await api.get('/projects')
      setProjects(response.data)
    } catch (error) {
      console.error('获取项目列表失败:', error)
      toast.error('获取项目列表失败')
    } finally {
      setLoading(false)
    }
  }

  const filterAndSortProjects = () => {
    let filtered = projects.filter(project => {
      const matchesSearch = project.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           project.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           project.organizer.toLowerCase().includes(searchTerm.toLowerCase())
      
      return matchesSearch
    })

    // 排序
    switch (sortBy) {
      case 'newest':
        filtered.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        break
      case 'oldest':
        filtered.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
        break
      case 'ending-soon':
        filtered.sort((a, b) => new Date(a.endDate).getTime() - new Date(b.endDate).getTime())
        break
      case 'most-funded':
        filtered.sort((a, b) => b.currentAmount - a.currentAmount)
        break
      case 'most-donors':
        filtered.sort((a, b) => b.donors - a.donors)
        break
    }

    setFilteredProjects(filtered)
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
        <div className="container mx-auto px-4 py-8">
          <div className="flex items-center justify-center min-h-[60vh]">
            <div className="text-center">
              <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600 mx-auto mb-4"></div>
              <p className="text-gray-600">正在加载项目列表...</p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      <div className="container mx-auto px-4 py-8">
        {/* 页面标题 */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            爱心捐赠项目
          </h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            发现并支持有意义的募捐项目，让每一份爱心都能传递温暖
          </p>
        </div>

        {/* 搜索和筛选区域 */}
        <div className="bg-white rounded-2xl shadow-lg p-6 mb-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* 搜索框 */}
            <div className="lg:col-span-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
                <input
                  type="text"
                  placeholder="搜索项目名称、描述或组织者..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                />
              </div>
            </div>

            {/* 排序 */}
            <div>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
              >
                {sortOptions.map(option => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* 视图切换和统计信息 */}
          <div className="flex items-center justify-between mt-6 pt-6 border-t border-gray-100">
            <div className="flex items-center space-x-4">
              <span className="text-gray-600">
                找到 <span className="font-semibold text-blue-600">{filteredProjects.length}</span> 个项目
              </span>
            </div>

            <div className="flex items-center space-x-2">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-2 rounded-lg transition-all ${
                  viewMode === 'grid' 
                    ? 'bg-blue-100 text-blue-600' 
                    : 'text-gray-400 hover:text-gray-600'
                }`}
              >
                <Grid className="h-5 w-5" />
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`p-2 rounded-lg transition-all ${
                  viewMode === 'list' 
                    ? 'bg-blue-100 text-blue-600' 
                    : 'text-gray-400 hover:text-gray-600'
                }`}
              >
                <List className="h-5 w-5" />
              </button>
            </div>
          </div>
        </div>

        {/* 项目列表 */}
        {filteredProjects.length === 0 ? (
          <div className="text-center py-16">
            <Heart className="h-16 w-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-900 mb-2">暂无项目</h3>
            <p className="text-gray-600 mb-6">
              {searchTerm 
                ? '没有找到匹配的项目，请尝试调整搜索条件'
                : '目前还没有捐赠项目，快来创建第一个项目吧！'
              }
            </p>
            {!searchTerm && (
              <button
                onClick={() => window.location.href = '/create'}
                className="bg-blue-600 text-white px-6 py-3 rounded-xl hover:bg-blue-700 transition-colors"
              >
                创建项目
              </button>
            )}
          </div>
        ) : (
          <div className={viewMode === 'grid' 
            ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6' 
            : 'space-y-6'
          }>
            {filteredProjects.map(project => (
              <ProjectCard 
                key={project.id} 
                project={project} 
                viewMode={viewMode}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

// 项目卡片组件
function ProjectCard({ project, viewMode }: { project: Project; viewMode: 'grid' | 'list' }) {
  const [imageLoaded, setImageLoaded] = useState(false)
  const [imageError, setImageError] = useState(false)
  
  const progress = (project.currentAmount / project.targetAmount) * 100
  const daysLeft = Math.ceil((new Date(project.endDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24))

  const handleImageLoad = () => setImageLoaded(true)
  const handleImageError = () => setImageError(true)

  if (viewMode === 'list') {
    return (
      <div className="bg-white rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 overflow-hidden">
        <div className="flex flex-col lg:flex-row">
          {/* 图片区域 */}
          <div className="lg:w-1/3 relative">
            <div className="aspect-video lg:aspect-square relative overflow-hidden">
              {!imageError ? (
                <img
                  src={project.image}
                  alt={project.title}
                  className={`w-full h-full object-cover transition-opacity duration-300 ${
                    imageLoaded ? 'opacity-100' : 'opacity-0'
                  }`}
                  onLoad={handleImageLoad}
                  onError={handleImageError}
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-blue-100 to-purple-100 flex items-center justify-center">
                  <Heart className="h-12 w-12 text-gray-400" />
                </div>
              )}
              {!imageLoaded && !imageError && (
                <div className="absolute inset-0 bg-gray-200 animate-pulse" />
              )}
            </div>
          </div>

          {/* 内容区域 */}
          <div className="lg:w-2/3 p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between mb-3">
                <h3 className="text-xl font-bold text-gray-900 line-clamp-2">
                  {project.title}
                </h3>
                <Link
                  href={`/projects/${project.id}`}
                  className="flex items-center text-blue-600 hover:text-blue-700 transition-colors ml-4"
                >
                  <Eye className="h-4 w-4 mr-1" />
                  查看详情
                </Link>
              </div>

              <p className="text-gray-600 mb-4 line-clamp-2">
                {project.description}
              </p>

              {/* 进度条 */}
              <div className="mb-4">
                <div className="flex justify-between text-sm text-gray-600 mb-2">
                  <span>已筹集 {project.currentAmount.toLocaleString()} ETH</span>
                  <span>目标 {project.targetAmount.toLocaleString()} ETH</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-gradient-to-r from-blue-500 to-purple-500 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${Math.min(progress, 100)}%` }}
                  />
                </div>
                <div className="text-sm text-gray-500 mt-1">
                  {progress.toFixed(1)}% 完成
                </div>
              </div>

              {/* 统计信息 */}
              <div className="grid grid-cols-3 gap-4 mb-4">
                <div className="text-center">
                  <Users className="h-5 w-5 text-gray-400 mx-auto mb-1" />
                  <div className="text-sm text-gray-600">捐赠者</div>
                  <div className="font-semibold text-gray-900">{project.donors}</div>
                </div>
                <div className="text-center">
                  <Calendar className="h-5 w-5 text-gray-400 mx-auto mb-1" />
                  <div className="text-sm text-gray-600">剩余天数</div>
                  <div className={`font-semibold ${daysLeft <= 7 ? 'text-red-600' : 'text-gray-900'}`}>
                    {daysLeft > 0 ? daysLeft : '已结束'}
                  </div>
                </div>
                <div className="text-center">
                  <MapPin className="h-5 w-5 text-gray-400 mx-auto mb-1" />
                  <div className="text-sm text-gray-600">组织者</div>
                  <div className="font-semibold text-gray-900 truncate">{project.organizer}</div>
                </div>
              </div>
            </div>

            {/* 操作按钮 */}
            <div className="flex items-center justify-between pt-4 border-t border-gray-100">
              <div className="text-sm text-gray-500">
                创建于 {new Date(project.createdAt).toLocaleDateString()}
              </div>
              <Link
                href={`/projects/${project.id}`}
                className="bg-gradient-to-r from-blue-600 to-purple-600 text-white px-6 py-2 rounded-xl hover:from-blue-700 hover:to-purple-700 transition-all duration-300 flex items-center"
              >
                <DollarSign className="h-4 w-4 mr-2" />
                立即捐赠
                <ArrowRight className="h-4 w-4 ml-2" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // 网格视图
  return (
    <div className="bg-white rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 overflow-hidden group">
      {/* 图片区域 */}
      <div className="relative aspect-video overflow-hidden">
        {!imageError ? (
          <img
            src={project.image}
            alt={project.title}
            className={`w-full h-full object-cover transition-all duration-300 group-hover:scale-105 ${
              imageLoaded ? 'opacity-100' : 'opacity-0'
            }`}
            onLoad={handleImageLoad}
            onError={handleImageError}
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-blue-100 to-purple-100 flex items-center justify-center">
            <Heart className="h-12 w-12 text-gray-400" />
          </div>
        )}
        {!imageLoaded && !imageError && (
          <div className="absolute inset-0 bg-gray-200 animate-pulse" />
        )}

        {/* 悬停遮罩 */}
        <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-20 transition-all duration-300 flex items-center justify-center">
          <Link
            href={`/projects/${project.id}`}
            className="opacity-0 group-hover:opacity-100 transition-all duration-300 bg-white text-gray-900 px-4 py-2 rounded-lg font-medium hover:bg-gray-100"
          >
            查看详情
          </Link>
        </div>
      </div>

      {/* 内容区域 */}
      <div className="p-6">
        <h3 className="text-lg font-bold text-gray-900 mb-2 line-clamp-2 group-hover:text-blue-600 transition-colors">
          {project.title}
        </h3>

        <p className="text-gray-600 text-sm mb-4 line-clamp-2">
          {project.description}
        </p>

        {/* 进度条 */}
        <div className="mb-4">
          <div className="flex justify-between text-sm text-gray-600 mb-2">
            <span>已筹集 {project.currentAmount.toLocaleString()} ETH</span>
            <span>目标 {project.targetAmount.toLocaleString()} ETH</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className="bg-gradient-to-r from-blue-500 to-purple-500 h-2 rounded-full transition-all duration-300"
              style={{ width: `${Math.min(progress, 100)}%` }}
            />
          </div>
          <div className="text-sm text-gray-500 mt-1">
            {progress.toFixed(1)}% 完成
          </div>
        </div>

        {/* 统计信息 */}
        <div className="grid grid-cols-3 gap-4 mb-4">
          <div className="text-center">
            <Users className="h-4 w-4 text-gray-400 mx-auto mb-1" />
            <div className="text-xs text-gray-600">捐赠者</div>
            <div className="font-semibold text-sm text-gray-900">{project.donors}</div>
          </div>
          <div className="text-center">
            <Calendar className="h-4 w-4 text-gray-400 mx-auto mb-1" />
            <div className="text-xs text-gray-600">剩余天数</div>
            <div className={`font-semibold text-sm ${daysLeft <= 7 ? 'text-red-600' : 'text-gray-900'}`}>
              {daysLeft > 0 ? daysLeft : '已结束'}
            </div>
          </div>
          <div className="text-center">
            <MapPin className="h-4 w-4 text-gray-400 mx-auto mb-1" />
            <div className="text-xs text-gray-600">组织者</div>
            <div className="font-semibold text-sm text-gray-900 truncate">{project.organizer}</div>
          </div>
        </div>

        {/* 操作按钮 */}
        <Link
          href={`/projects/${project.id}`}
          className="w-full bg-gradient-to-r from-blue-600 to-purple-600 text-white py-3 rounded-xl hover:from-blue-700 hover:to-purple-700 transition-all duration-300 flex items-center justify-center font-medium"
        >
          <DollarSign className="h-4 w-4 mr-2" />
          立即捐赠
        </Link>
      </div>
    </div>
  )
}
