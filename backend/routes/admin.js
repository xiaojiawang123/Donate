const express = require('express')
const { ethers } = require('ethers')
const router = express.Router()

// 从主服务器文件获取认证中间件
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ message: '访问令牌缺失' });
  }

  try {
    const jwt = require('jsonwebtoken');
    const JWT_SECRET = process.env.JWT_SECRET || 'default-jwt-secret';
    const decoded = jwt.verify(token, JWT_SECRET);
    
    // 从主服务器文件获取User模型
    const User = req.app.locals.User;
    User.findById(decoded.id).select('-password').then(user => {
      if (!user) {
        return res.status(403).json({ message: '用户不存在' });
      }
      req.user = user;
      next();
    });
  } catch (error) {
    return res.status(403).json({ message: '无效的访问令牌' });
  }
};

// 管理员权限中间件
function adminAuth(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ message: '需要管理员权限' })
  }
  next()
}

// 在文件开头添加状态更新函数
// 自动更新项目状态
async function updateProjectStatus(Project) {
  try {
    const now = new Date()
    
    // 更新已过期的项目状态
    const expiredProjects = await Project.find({
      deadline: { $lt: now },
      status: { $nin: ['expired', 'completed'] }
    })
    
    if (expiredProjects.length > 0) {
      await Project.updateMany(
        { _id: { $in: expiredProjects.map(p => p._id) } },
        { 
          $set: { 
            status: 'expired',
            updatedAt: now
          }
        }
      )
      console.log(`自动更新了 ${expiredProjects.length} 个过期项目状态`)
    }
    
    // 更新已完成的项目状态（达到目标金额且已过期）
    const completedProjects = await Project.find({
  deadline: { $lt: now },
  $expr: { $gte: ['$currentAmount', '$targetAmount'] },
  status: { $nin: ['completed', 'expired'] }
})
    
    if (completedProjects.length > 0) {
      await Project.updateMany(
        { _id: { $in: completedProjects.map(p => p._id) } },
        { 
          $set: { 
            status: 'completed',
            updatedAt: now
          }
        }
      )
      console.log(`自动更新了 ${completedProjects.length} 个已完成项目状态`)
    }
    
    return { expired: expiredProjects.length, completed: completedProjects.length }
  } catch (error) {
    console.error('自动更新项目状态失败:', error)
    return { expired: 0, completed: 0 }
  }
}

// 在文件顶部添加这个函数
// 创建带有重试机制的 Provider
async function createProviderWithRetry() {
  const rpcUrls = [
    'https://sepolia.infura.io/v3/9aa3d95b3bc440fa88ea12eaa4456161',
    'https://rpc.sepolia.org',
    'https://sepolia.drpc.org',
    'https://ethereum-sepolia-rpc.publicnode.com'
  ]
  
  for (let i = 0; i < rpcUrls.length; i++) {
    try {
      console.log(`🔗 尝试 RPC 端点 ${i + 1}/${rpcUrls.length}:`, rpcUrls[i])
      
      const provider = new ethers.JsonRpcProvider(rpcUrls[i], {
        name: 'sepolia',
        chainId: 11155111,
        timeout: 8000,
        pollingInterval: 3000
      })
      
      // 测试连接
      await provider.getBlockNumber()
      console.log(`✅ RPC 端点连接成功:`, rpcUrls[i])
      return provider
      
    } catch (error) {
      console.warn(`⚠️ RPC 端点 ${i + 1} 连接失败:`, error.message)
      if (i === rpcUrls.length - 1) {
        throw new Error(`所有 RPC 端点都连接失败: ${error.message}`)
      }
    }
  }
}

// 保留原有的 createProvider 函数作为备用
function createProvider() {
  const rpcUrl = 'https://sepolia.infura.io/v3/9aa3d95b3bc440fa88ea12eaa4456161'
  console.log(' 使用备用 RPC 端点:', rpcUrl)
  
  const provider = new ethers.JsonRpcProvider(rpcUrl, {
    name: 'sepolia',
    chainId: 11155111,
    timeout: 10000,
    pollingInterval: 4000
  })
  
  provider.on('error', (error) => {
    console.error('RPC Provider Error:', error.message)
  })
  
  return provider
}

// 验证网络是否为 Sepolia 测试网
async function validateSepoliaNetwork(provider) {
  try {
    const network = await provider.getNetwork()
    const expectedChainId = 11155111n // Sepolia 测试网 Chain ID
    
    if (network.chainId !== expectedChainId) {
      throw new Error(`网络不匹配: 期望 Sepolia (${expectedChainId}), 实际 ${network.name} (${network.chainId})`)
    }
    
    console.log(`✅ 已连接到 Sepolia 测试网 (Chain ID: ${network.chainId})`)
    return true
  } catch (error) {
    console.error('❌ 网络验证失败:', error.message)
    throw error
  }
}

// 修改获取仪表板数据的路由
router.get('/dashboard', authenticateToken, adminAuth, async (req, res) => {
  try {
    const Project = req.app.locals.Project
    const User = req.app.locals.User
    const Donation = req.app.locals.Donation
    
    // 从数据库获取基础统计
    const totalProjects = await Project.countDocuments()
    const totalUsers = await User.countDocuments()
    const totalDonations = await Donation.countDocuments()
    
    // 计算活跃项目数量（已审批且状态为active的项目）
    const activeProjects = await Project.countDocuments({ 
      approvalStatus: 'approved', 
      status: 'active',
      blacklisted: false 
    })
    
    // 计算总捐赠金额
    const donations = await Donation.find()
    const totalAmount = donations.reduce((sum, d) => sum + d.amount, 0)
    
    // 获取最近的捐赠记录
    const recentDonations = await Donation.find()
      .populate('project', 'title')
      .populate('donor', 'name')
      .sort({ createdAt: -1 })
      .limit(5)
      .select('amount type createdAt project donor')
    
    // 格式化最近捐赠记录
    const formattedRecentDonations = recentDonations.map(d => ({
      campaignId: d.project?._id || 'unknown',
      donor: d.donor?.name || 'Unknown',
      project: d.project?.title || 'Unknown Project',
      amount: d.amount,
      type: d.type || 'ETH',
      createdAt: d.createdAt ? new Date(d.createdAt).toLocaleString('zh-CN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false
      }) : 'Unknown'
    }))
    
    // 直接返回数据库数据，不包含区块链数据
    res.json({
      totalProjects,
      activeProjects,
      totalUsers,
      totalDonations,
      totalAmount: totalAmount.toFixed(4),
      recentDonations: formattedRecentDonations,
      dataSource: 'database' // 标识数据来源
    })
    
  } catch (error) {
    console.error('获取仪表板数据失败:', error)
    res.status(500).json({ message: '获取仪表板数据失败' })
  }
})

// 修改获取项目列表接口，添加自动状态更新
router.get('/projects', authenticateToken, adminAuth, async (req, res) => {
  try {
    const Project = req.app.locals.Project
    
    // 先自动更新项目状态
    const statusUpdate = await updateProjectStatus(Project)
    console.log('状态更新结果:', statusUpdate)
    
    const projects = await Project.find()
      .populate('creator', 'name email')
      .sort({ createdAt: -1 })
    
    res.json({ 
      projects,
      statusUpdate // 返回状态更新信息
    })
  } catch (error) {
    console.error('获取项目列表失败:', error)
    res.status(500).json({ message: '获取项目列表失败' })
  }
})

// 获取待审批项目
router.get('/pending-projects', authenticateToken, adminAuth, async (req, res) => {
  try {
    const Project = req.app.locals.Project
    
    const projects = await Project.find({ approvalStatus: 'pending' })
      .populate('creator', 'name email')
      .sort({ createdAt: -1 })
    
    res.json({ projects })
  } catch (error) {
    console.error('获取待审批项目失败:', error)
    res.status(500).json({ message: '获取待审批项目失败' })
  }
})

// 审批项目（必须在通用操作路由之前定义）
router.post('/projects/:id/approve', authenticateToken, adminAuth, async (req, res) => {
  try {
    console.log('审批请求参数:', {
      projectId: req.params.id,
      body: req.body,
      user: req.user._id,
      userRole: req.user.role
    });

    const { approvalStatus, approvalNote } = req.body;
    
    // 验证审批状态
    if (!approvalStatus) {
      return res.status(400).json({ message: '审批状态不能为空' });
    }
    
    if (!['approved', 'rejected'].includes(approvalStatus)) {
      return res.status(400).json({ message: '无效的审批状态，必须是 approved 或 rejected' });
    }

    // 验证项目ID格式
    if (!req.params.id || req.params.id.length !== 24) {
      return res.status(400).json({ message: '无效的项目ID格式' });
    }

    const Project = req.app.locals.Project;
    const project = await Project.findById(req.params.id);
    if (!project) {
      return res.status(404).json({ message: '项目不存在' });
    }

    console.log('找到项目:', {
      id: project._id,
      title: project.title,
      currentApprovalStatus: project.approvalStatus,
      currentStatus: project.status
    });

    if (project.approvalStatus !== 'pending') {
      return res.status(400).json({ 
        message: '项目已被审批',
        currentStatus: project.approvalStatus 
      });
    }

    // 检查是否为区块链项目
    const isBlockchainProject = project.campaignId && project.campaignId > 0;
    
    if (isBlockchainProject) {
      // 对于区块链项目，检查审批备注是否包含"区块链确认"
      const isBlockchainConfirmed = approvalNote && approvalNote.includes('区块链确认');
      
      if (!isBlockchainConfirmed) {
        return res.status(400).json({ 
          message: '区块链项目必须先通过智能合约审批，请确保已调用合约方法' 
        });
      }
    }

    const updateData = {
      approvalStatus,
      approvalNote: approvalNote || '',
      approvedBy: req.user._id,
      approvedAt: new Date()
    };

    // 如果审批通过，将项目状态设置为active
    if (approvalStatus === 'approved') {
      updateData.status = 'active';
    }

    console.log('更新数据:', updateData);

    const updatedProject = await Project.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true }
    ).populate('creator', 'name email')
     .populate('approvedBy', 'name email');

    console.log('项目更新成功:', updatedProject._id);

    res.json({
      message: `项目${approvalStatus === 'approved' ? '审批通过' : '审批拒绝'}成功`,
      project: updatedProject
    });
  } catch (error) {
    console.error('审批项目错误:', error);
    console.error('错误详情:', {
      name: error.name,
      message: error.message,
      stack: error.stack
    });
    res.status(500).json({ 
      message: '审批项目失败',
      error: error.message 
    });
  }
});

// 区块链审批路由 - 必须在通用路由之前
router.post('/projects/:id/blockchain-approve', authenticateToken, adminAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const { approvalStatus, approvalNote } = req.body;
    const Project = req.app.locals.Project;
    
    const project = await Project.findById(id);
    if (!project) {
      return res.status(404).json({ message: '项目不存在' });
    }

    // 更新项目的审批状态
    const updateData = {
      approvalStatus,
      approvalNote: approvalNote || '',
      approvedBy: req.user._id,
      approvedAt: new Date()
    };

    // 如果审批通过，将项目状态设置为active
    if (approvalStatus === 'approved') {
      updateData.status = 'active';
    }

    const updatedProject = await Project.findByIdAndUpdate(
      id,
      updateData,
      { new: true, runValidators: true }
    ).populate('creator', 'name email')
     .populate('approvedBy', 'name email');

    res.json({
      success: true,
      message: `项目审批${approvalStatus === 'approved' ? '通过' : '拒绝'}成功`,
      project: updatedProject
    });

  } catch (error) {
    console.error('项目审批失败:', error);
    res.status(500).json({ 
      success: false,
      error: error.message,
      message: '项目审批失败' 
    });
  }
});

// 项目操作（通用操作路由）- 必须在具体路由之后
router.post('/projects/:id/:action', authenticateToken, adminAuth, async (req, res) => {
  try {
    const { id, action } = req.params
    const Project = req.app.locals.Project
    
    switch (action) {
      case 'pause':
        await Project.findByIdAndUpdate(id, { status: 'paused' })
        break
      case 'resume':
        await Project.findByIdAndUpdate(id, { status: 'active' })
        break
      case 'delete':
        await Project.findByIdAndDelete(id)
        break
      default:
        return res.status(400).json({ message: '无效的操作' })
    }
    
    res.json({ message: '操作成功' })
  } catch (error) {
    console.error('项目操作失败:', error)
    res.status(500).json({ message: '操作失败' })
  }
})

// 添加手动状态更新接口
router.post('/projects/update-status', authenticateToken, adminAuth, async (req, res) => {
  try {
    const Project = req.app.locals.Project
    
    // 手动更新所有项目状态
    const statusUpdate = await updateProjectStatus(Project)
    
    res.json({ 
      message: '项目状态更新成功',
      statusUpdate
    })
  } catch (error) {
    console.error('手动更新项目状态失败:', error)
    res.status(500).json({ message: '更新项目状态失败' })
  }
})

// 添加单个项目状态更新接口
router.post('/projects/:id/update-status', authenticateToken, adminAuth, async (req, res) => {
  try {
    const Project = req.app.locals.Project
    const project = await Project.findById(req.params.id)
    
    if (!project) {
      return res.status(404).json({ message: '项目不存在' })
    }
    
    const now = new Date()
    const isExpired = new Date(project.deadline) < now
    const isCompleted = project.currentAmount >= project.targetAmount && isExpired
    
    let newStatus = project.status
    let updateReason = ''
    
    if (isExpired && project.status !== 'expired' && project.status !== 'completed') {
      if (isCompleted) {
        newStatus = 'completed'
        updateReason = '项目已达到目标金额且已过期'
      } else {
        newStatus = 'expired'
        updateReason = '项目已过期'
      }
    }
    
    if (newStatus !== project.status) {
      await Project.findByIdAndUpdate(req.params.id, {
        status: newStatus,
        updatedAt: now
      })
      
      res.json({ 
        message: '项目状态更新成功',
        oldStatus: project.status,
        newStatus: newStatus,
        reason: updateReason
      })
    } else {
      res.json({ 
        message: '项目状态无需更新',
        currentStatus: project.status
      })
    }
  } catch (error) {
    console.error('更新单个项目状态失败:', error)
    res.status(500).json({ message: '更新项目状态失败' })
  }
})

// 获取所有用户
router.get('/users', authenticateToken, adminAuth, async (req, res) => {
  try {
    const User = req.app.locals.User
    const Project = req.app.locals.Project
    const Donation = req.app.locals.Donation
    
    const users = await User.find()
      .select('-password')
      .sort({ createdAt: -1 })
    
    // 获取用户的项目数量和总捐赠金额
    const usersWithStats = await Promise.all(
      users.map(async (user) => {
        const projectsCount = await Project.countDocuments({ creator: user._id })
        const donations = await Donation.find({ donor: user._id })
        const totalDonations = donations.reduce((sum, d) => sum + d.amount, 0)
        
        return {
          ...user.toObject(),
          projectsCount,
          totalDonations
        }
      })
    )
    
    res.json({ users: usersWithStats })
  } catch (error) {
    console.error('获取用户列表失败:', error)
    res.status(500).json({ message: '获取用户列表失败' })
  }
})

// 用户操作
router.post('/users/:id/:action', authenticateToken, adminAuth, async (req, res) => {
  try {
    const { id, action } = req.params
    const User = req.app.locals.User
    
    switch (action) {
      case 'suspend':
        await User.findByIdAndUpdate(id, { status: 'suspended' })
        break
      case 'activate':
        await User.findByIdAndUpdate(id, { status: 'active' })
        break
      case 'delete':
        await User.findByIdAndDelete(id)
        break
      default:
        return res.status(400).json({ message: '无效的操作' })
    }
    
    res.json({ message: '操作成功' })
  } catch (error) {
    console.error('用户操作失败:', error)
    res.status(500).json({ message: '操作失败' })
  }
})

// 获取捐赠记录（从数据库）
router.get('/donations', authenticateToken, adminAuth, async (req, res) => {
  try {
    const Donation = req.app.locals.Donation
    const Project = req.app.locals.Project
    const User = req.app.locals.User
    
    console.log('📊 从数据库获取捐赠记录...')
    
    // 从数据库获取捐赠记录
    const donations = await Donation.find()
      .populate('project', 'title')
      .populate('donor', 'name email')
      .sort({ createdAt: -1 })
    
    // 转换数据格式以匹配前端期望的格式
    const formattedDonations = donations
      .filter(d => d.project && d.donor) // 确保项目和捐赠者信息完整
      .map(d => ({
        _id: d._id,
        projectId: d.project._id,
        projectTitle: d.project.title,
        donorId: d.donor._id,
        donorName: d.donor.name,
        amount: d.amount,
        type: d.type || 'ETH', // 默认为 ETH，如果有代币捐赠则显示 Token
        createdAt: d.createdAt
      }))
    
    console.log(`✅ 成功获取 ${formattedDonations.length} 条捐赠记录`)
    
    res.json({ 
      donations: formattedDonations,
      isDatabaseData: true,
      message: '数据来自数据库'
    })
    
  } catch (error) {
    console.error('获取捐赠记录失败:', error)
    res.status(500).json({ message: '获取捐赠记录失败' })
  }
})


module.exports = router
