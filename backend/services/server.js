require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');

const app = express();
const PORT = process.env.PORT || 3001;
const JWT_SECRET = process.env.JWT_SECRET || 'default-jwt-secret'; 
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:37017/fundme';

// 连接 MongoDB
mongoose.connect(MONGODB_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
.then(() => {
  console.log('✅ 服务器已连接到 MongoDB');
})
.catch(err => {
  console.error('❌ MongoDB 连接失败:', err.message);
  console.log('💡 请检查 MongoDB 是否正在运行');
});

// 定义数据模型
const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  phone: { type: String }, // 手机号字段
  role: { type: String, enum: ['user', 'admin'], default: 'user' },
  walletAddress: String,
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

// 验证码临时存储模型（用于忘记密码）
const verificationCodeSchema = new mongoose.Schema({
  email: { type: String, required: true, index: true },
  code: { type: String, required: true },
  expiresAt: { type: Date, required: true, default: Date.now, expires: 600 }, // 10分钟后自动删除
  createdAt: { type: Date, default: Date.now }
});

// CAPTCHA临时存储模型
const captchaSchema = new mongoose.Schema({
  sessionId: { type: String, required: true, unique: true, index: true },
  answer: { type: String, required: true },
  expiresAt: { type: Date, required: true, default: Date.now, expires: 300 }, // 5分钟后自动删除
  createdAt: { type: Date, default: Date.now }
});

// 系统设置模型
const systemSettingsSchema = new mongoose.Schema({
  key: { type: String, required: true, unique: true },
  value: { type: mongoose.Schema.Types.Mixed, required: true },
  description: String,
  updatedAt: { type: Date, default: Date.now },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
});

const projectSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String, required: true },
  targetAmount: { type: Number, required: true },
  currentAmount: { type: Number, default: 0 },
  creator: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  category: { type: String, required: true },
  imageUrl: String,
  deadline: { type: Date, required: true },
  status: { type: String, enum: ['pending', 'active', 'completed', 'cancelled', 'expired', 'paused'], default: 'pending' },
  approvalStatus: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
  approvalNote: { type: String, default: '' },
  approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  approvedAt: { type: Date },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
  blockchainData: {
    campaignId: String,
    contractAddress: String,
    nftFrameworkCID: String,
    durationInDays: Number,
    creatorWalletAddress: String
  },
  withdrawn: { type: Boolean, default: false },
  blacklisted: { type: Boolean, default: false } // 新增黑名单字段，默认为false（正常项目）
});

// 修改 donationSchema，添加 walletAddress 字段
const donationSchema = new mongoose.Schema({
  project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
  donor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  amount: { type: Number, required: true },
  message: String,  // 可选字段，已有
  walletAddress: String,  // 新增：捐赠人的钱包地址
  transactionHash: String,
  createdAt: { type: Date, default: Date.now }
});

// 黑名单举报数据表
const blacklistReportSchema = new mongoose.Schema({
  reportId: { type: String, required: true, unique: true }, // 链上举报ID
  reporter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }, // 举报人
  reporterWalletAddress: { type: String, required: true }, // 举报人钱包地址
  reportedType: { type: String, enum: ['user', 'project'], required: true }, // 举报类型
  reportedTarget: { type: String, required: true }, // 被举报目标（用户地址或项目ID）
  projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project' }, // 如果是项目举报，关联项目
  reason: { type: String, required: true }, // 举报原因
  evidence: { type: String }, // 证据描述
  evidenceImages: [{ type: String }], // 证据图片URLs
  status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' }, // 审批状态
  approvalNote: String, // 审批备注
  approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // 审批人
  approvedAt: { type: Date },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

// 证书数据表
const certificateSchema = new mongoose.Schema({
  certificateId: { type: Number, required: true, unique: true }, // 链上证书ID
  title: { type: String, required: true },
  description: { type: String, required: true },
  icon: { type: String, required: true }, // IPFS URL
  rarity: { type: String, enum: ['common', 'rare', 'epic', 'legendary'], required: true },
  isActive: { type: Boolean, default: true },
  conditions: [{
    type: { type: String, required: true },
    target: { type: Number, required: true },
    description: { type: String, required: true }
  }],
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

const User = mongoose.model('User', userSchema);
const Project = mongoose.model('Project', projectSchema);
const Donation = mongoose.model('Donation', donationSchema);
const BlacklistReport = mongoose.model('BlacklistReport', blacklistReportSchema);
const Certificate = mongoose.model('Certificate', certificateSchema);
const VerificationCode = mongoose.model('VerificationCode', verificationCodeSchema);
const Captcha = mongoose.model('Captcha', captchaSchema);
const SystemSettings = mongoose.model('SystemSettings', systemSettingsSchema);

// 中间件
app.use(cors());
app.use(express.json({ limit: '10mb' })); // 增加到 10MB
app.use(express.urlencoded({ limit: '10mb', extended: true }));

// 认证中间件
const authenticateToken = async (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ message: '访问令牌缺失' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const user = await User.findById(decoded.id).select('-password');
    if (!user) {
      return res.status(403).json({ message: '用户不存在' });
    }
    req.user = user;
    next();
  } catch (error) {
    return res.status(403).json({ message: '无效的访问令牌' });
  }
};

// 管理员权限中间件
const requireAdmin = (req, res, next) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ message: '需要管理员权限' });
  }
  next();
};

// 将模型设置为全局变量，供路由使用
app.locals.User = User;
app.locals.Project = Project;
app.locals.Donation = Donation;

// 生成文本验证码（CAPTCHA）函数
function generateCaptcha() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // 排除容易混淆的字符
  let captcha = '';
  for (let i = 0; i < 4; i++) {
    captcha += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return captcha;
}

// 生成CAPTCHA（必须在其他路由之前定义，避免被拦截）
app.get('/api/auth/captcha', async (req, res) => {
  try {
    console.log('📝 CAPTCHA请求收到:', req.query);
    const sessionId = req.query.sessionId || `captcha_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const answer = generateCaptcha();
    console.log('✅ 生成CAPTCHA:', answer, 'sessionId:', sessionId);

    // 删除旧的CAPTCHA
    await Captcha.deleteOne({ sessionId }).catch((err) => {
      console.log('⚠️ 删除旧CAPTCHA时出错（可忽略）:', err.message);
    });

    // 保存新的CAPTCHA（5分钟有效）
    const captcha = new Captcha({
      sessionId,
      answer: answer.toLowerCase(), // 转换为小写以便不区分大小写验证
      expiresAt: new Date(Date.now() + 5 * 60 * 1000)
    });
    await captcha.save();
    console.log('💾 CAPTCHA已保存到数据库');

    res.json({
      sessionId,
      captcha: answer, // 返回验证码文本（前端显示）
      message: '验证码生成成功'
    });
  } catch (error) {
    console.error('❌ 生成CAPTCHA错误:', error);
    res.status(500).json({ message: '生成验证码失败', error: error.message });
  }
});

// 管理员路由
app.use('/api/admin', require('../routes/admin'));

// 文件上传路由
app.use('/', require('../routes/upload'));

// 路由

// 健康检查
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected'
  });
});

// 用户注册
app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, password, role, phone } = req.body;

    // 验证输入
    if (!name || !email || !password) {
      return res.status(400).json({ message: '请填写所有必填字段' });
    }

    // 检查邮箱格式
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ message: '邮箱格式不正确' });
    }

    // 如果提供了手机号，验证格式
    if (phone && phone.length > 0) {
      const phoneRegex = /^1[3-9]\d{9}$/;
      if (!phoneRegex.test(phone)) {
        return res.status(400).json({ message: '手机号格式不正确，请输入11位中国手机号' });
      }
    }

    // 检查密码长度
    if (password.length < 6) {
      return res.status(400).json({ message: '密码至少需要6个字符' });
    }

    // 检查用户是否已存在
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: '该邮箱已被注册' });
    }

    // 如果提供了手机号，检查手机号是否已被使用
    if (phone && phone.length > 0) {
      const existingPhoneUser = await User.findOne({ phone });
      if (existingPhoneUser) {
        return res.status(400).json({ message: '该手机号已被注册' });
      }
    }

    // 加密密码
    const hashedPassword = await bcrypt.hash(password, 12);

    // 创建用户
    const user = new User({
      name,
      email,
      password: hashedPassword,
      role: role || 'user',
      phone: phone || undefined
    });

    await user.save();

    // 生成 JWT token
    const token = jwt.sign(
      { id: user._id, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.status(201).json({
      message: '注册成功',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    console.error('注册错误:', error);
    res.status(500).json({ message: '服务器错误' });
  }
});

// 钱包绑定API
app.post('/api/auth/connect-wallet', authenticateToken, async (req, res) => {
  try {
    const { walletAddress } = req.body;
    
    if (!walletAddress) {
      return res.status(400).json({ message: '钱包地址不能为空' });
    }

    // 验证钱包地址格式
    if (!/^0x[a-fA-F0-9]{40}$/.test(walletAddress)) {
      return res.status(400).json({ message: '无效的钱包地址格式' });
    }

    // 检查该钱包地址是否已被其他用户绑定
    const existingUser = await User.findOne({ 
      walletAddress: walletAddress.toLowerCase(),
      _id: { $ne: req.user.id } // 排除当前用户
    });

    if (existingUser) {
      return res.status(400).json({ message: '该钱包地址已被其他用户绑定' });
    }

    // 更新用户的钱包地址
    const updatedUser = await User.findByIdAndUpdate(
      req.user.id,
      { walletAddress: walletAddress.toLowerCase() },
      { new: true }
    ).select('-password');

    res.json({ message: '钱包地址绑定成功', user: updatedUser });
  } catch (error) {
    console.error('绑定钱包地址失败:', error);
    res.status(500).json({ message: '绑定钱包地址失败' });
  }
});

// 用户登录（支持邮箱或手机号登录）
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, phone, password, loginType } = req.body;

    // 验证输入
    if (!password) {
      return res.status(400).json({ message: '请输入密码' });
    }

    // 判断登录方式
    let user;
    let loginIdentifier;

    if (loginType === 'phone' || phone) {
      // 手机号登录
      if (!phone) {
        return res.status(400).json({ message: '请输入手机号' });
      }

      // 验证手机号格式
      const phoneRegex = /^1[3-9]\d{9}$/;
      if (!phoneRegex.test(phone)) {
        return res.status(400).json({ message: '手机号格式不正确' });
      }

      user = await User.findOne({ phone });
      loginIdentifier = '手机号';
      
      if (!user) {
        return res.status(401).json({ message: '手机号或密码错误' });
      }
    } else if (loginType === 'email' || email) {
      // 邮箱登录
      if (!email) {
        return res.status(400).json({ message: '请输入邮箱地址' });
      }

      // 验证邮箱格式
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        return res.status(400).json({ message: '邮箱格式不正确' });
      }

      user = await User.findOne({ email });
      loginIdentifier = '邮箱';
      
      if (!user) {
        return res.status(401).json({ message: '邮箱或密码错误' });
      }
    } else {
      return res.status(400).json({ message: '请选择登录方式（邮箱或手机号）' });
    }

    // 验证密码
    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      return res.status(401).json({ message: `${loginIdentifier}或密码错误` });
    }

    // 生成 JWT token
    const token = jwt.sign(
      { id: user._id, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      message: '登录成功',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role
      }
    });
  } catch (error) {
    console.error('登录错误:', error);
    res.status(500).json({ message: '服务器错误' });
  }
});

// 生成6位数字验证码
function generateVerificationCode() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

// 发送验证码（忘记密码，支持邮箱或手机号）
app.post('/api/auth/forgot-password/send-code', async (req, res) => {
  try {
    const { email, phone, captcha, sessionId, resetType } = req.body;

    // 验证CAPTCHA
    if (!captcha || !sessionId) {
      return res.status(400).json({ message: '请完成图形验证码验证' });
    }

    const captchaRecord = await Captcha.findOne({ sessionId });
    if (!captchaRecord) {
      return res.status(400).json({ message: '验证码已过期，请刷新后重试' });
    }

    if (new Date() > captchaRecord.expiresAt) {
      await Captcha.deleteOne({ sessionId });
      return res.status(400).json({ message: '验证码已过期，请刷新后重试' });
    }

    if (captchaRecord.answer !== captcha.toLowerCase()) {
      return res.status(400).json({ message: '图形验证码错误，请重新输入' });
    }

    // 验证通过，删除CAPTCHA
    await Captcha.deleteOne({ sessionId });

    // 判断找回方式
    let user;
    let identifier;
    let sendTarget;

    if (resetType === 'phone' || phone) {
      // 手机号找回
      if (!phone) {
        return res.status(400).json({ message: '请输入手机号' });
      }

      // 验证手机号格式
      const phoneRegex = /^1[3-9]\d{9}$/;
      if (!phoneRegex.test(phone)) {
        return res.status(400).json({ message: '手机号格式不正确' });
      }

      user = await User.findOne({ phone });
      identifier = phone;
      sendTarget = '手机';
      
      if (!user) {
        return res.status(404).json({ message: '未找到该手机号对应的用户' });
      }
    } else if (resetType === 'email' || email) {
      // 邮箱找回
      if (!email) {
        return res.status(400).json({ message: '请输入邮箱地址' });
      }

      // 验证邮箱格式
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        return res.status(400).json({ message: '邮箱格式不正确' });
      }

      user = await User.findOne({ email });
      identifier = email;
      sendTarget = '邮箱';
      
      if (!user) {
        return res.status(404).json({ message: '未找到该邮箱对应的用户' });
      }
    } else {
      return res.status(400).json({ message: '请选择找回方式（邮箱或手机号）' });
    }

    // 生成验证码
    const code = generateVerificationCode();

    // 删除之前的验证码（使用统一的标识符）
    await VerificationCode.deleteMany({ email: identifier });

    // 保存验证码（10分钟有效）
    const verificationCode = new VerificationCode({
      email: identifier, // 使用email字段存储，但可以是邮箱或手机号
      code,
      expiresAt: new Date(Date.now() + 10 * 60 * 1000) // 10分钟后过期
    });
    await verificationCode.save();

    // 这里应该调用真实的邮件/短信服务发送验证码
    // 为了演示，我们使用控制台输出（生产环境需要替换为真实的服务）
    if (resetType === 'phone' || phone) {
      console.log(`📱 发送验证码到手机 ${phone} (用户: ${user.email}): ${code}`);
      console.log(`⚠️  注意：这是开发环境，验证码直接显示在控制台。生产环境需要配置真实的短信服务。`);
    } else {
      console.log(`📧 发送验证码到邮箱 ${email}: ${code}`);
      console.log(`⚠️  注意：这是开发环境，验证码直接显示在控制台。生产环境需要配置真实的邮件服务。`);
    }

    // 模拟发送延迟
    await new Promise(resolve => setTimeout(resolve, 500));

    res.json({
      message: `验证码已发送到您的${sendTarget}`,
      // 开发环境可以返回验证码，生产环境应该删除这行
      code: process.env.NODE_ENV === 'development' ? code : undefined
    });
  } catch (error) {
    console.error('发送验证码错误:', error);
    res.status(500).json({ message: '发送验证码失败' });
  }
});

// 重置密码（通过验证码，支持邮箱或手机号）
app.post('/api/auth/forgot-password/reset', async (req, res) => {
  try {
    const { email, phone, code, newPassword, resetType } = req.body;

    // 验证输入
    if (!code || !newPassword) {
      return res.status(400).json({ message: '请填写验证码和新密码' });
    }

    // 验证密码长度
    if (newPassword.length < 6) {
      return res.status(400).json({ message: '密码至少需要6个字符' });
    }

    // 确定标识符（邮箱或手机号）
    let identifier;
    if (resetType === 'phone' || phone) {
      if (!phone) {
        return res.status(400).json({ message: '请输入手机号' });
      }
      identifier = phone;
    } else if (resetType === 'email' || email) {
      if (!email) {
        return res.status(400).json({ message: '请输入邮箱地址' });
      }
      identifier = email;
    } else {
      return res.status(400).json({ message: '请选择找回方式（邮箱或手机号）' });
    }

    // 查找验证码
    const verificationCode = await VerificationCode.findOne({ email: identifier });
    if (!verificationCode) {
      return res.status(400).json({ message: '验证码不存在或已过期，请重新获取' });
    }

    // 检查验证码是否过期
    if (new Date() > verificationCode.expiresAt) {
      await VerificationCode.deleteOne({ email: identifier });
      return res.status(400).json({ message: '验证码已过期，请重新获取' });
    }

    // 验证验证码
    if (verificationCode.code !== code) {
      return res.status(400).json({ message: '验证码错误' });
    }

    // 查找用户
    let user;
    if (resetType === 'phone' || phone) {
      user = await User.findOne({ phone });
    } else {
      user = await User.findOne({ email });
    }

    if (!user) {
      return res.status(404).json({ message: '用户不存在' });
    }

    // 加密新密码
    const hashedPassword = await bcrypt.hash(newPassword, 12);

    // 更新密码
    user.password = hashedPassword;
    user.updatedAt = new Date();
    await user.save();

    // 删除验证码
    await VerificationCode.deleteOne({ email: identifier });

    res.json({
      message: '密码重置成功，请使用新密码登录'
    });
  } catch (error) {
    console.error('重置密码错误:', error);
    res.status(500).json({ message: '重置密码失败' });
  }
});

// 获取当前用户信息
app.get('/api/auth/me', authenticateToken, async (req, res) => {
  try {
    res.json({
      id: req.user._id,
      name: req.user.name,
      email: req.user.email,
      role: req.user.role,
      walletAddress: req.user.walletAddress
    });
  } catch (error) {
    console.error('获取用户信息错误:', error);
    res.status(500).json({ message: '获取用户信息失败' });
  }
});

// 用户登出
app.post('/api/auth/logout', authenticateToken, (req, res) => {
  res.json({ message: '登出成功' });
});

// 更新用户信息
app.put('/api/auth/profile', authenticateToken, async (req, res) => {
  try {
    const { name, walletAddress } = req.body;
    
    const updateData = {};
    if (name) updateData.name = name;
    if (walletAddress) updateData.walletAddress = walletAddress;
    updateData.updatedAt = new Date();

    const user = await User.findByIdAndUpdate(
      req.user._id,
      updateData,
      { new: true, runValidators: true }
    ).select('-password');

    res.json({
      message: '用户信息更新成功',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        walletAddress: user.walletAddress
      }
    });
  } catch (error) {
    console.error('更新用户信息错误:', error);
    res.status(500).json({ message: '更新用户信息失败' });
  }
});

// 获取项目列表（只显示已审批的项目）
app.get('/api/projects', async (req, res) => {
  try {
    const { page = 1, limit = 10, category, status, search } = req.query;
    
    const query = { 
      approvalStatus: 'approved', // 只显示已审批的项目
      blacklisted: false // 只显示已审批通过的项目（blacklisted为false）
    }; 
    if (category) query.category = category;
    if (status) query.status = status;
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }

    const skip = (page - 1) * limit;
    
    const projects = await Project.find(query)
      .populate('creator', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    // 为每个项目获取捐赠者数量
    const projectsWithDonors = await Promise.all(
      projects.map(async (project) => {
        const donorsCount = await Donation.countDocuments({ project: project._id });
        return {
          ...project.toObject(),
          donors: donorsCount
        };
      })
    );

    const total = await Project.countDocuments(query);

    res.json({
      projects: projectsWithDonors,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('获取项目列表错误:', error);
    res.status(500).json({ message: '获取项目列表失败' });
  }
});

// 获取项目详情
app.get('/api/projects/:id', async (req, res) => {
  try {
    const project = await Project.findById(req.params.id)
      .populate('creator', 'name email walletAddress');  // 添加 walletAddress

    if (!project) {
      return res.status(404).json({ message: '项目不存在' });
    }

    // 获取捐赠记录，包含 walletAddress 和 message
    const donations = await Donation.find({ project: req.params.id })
      .populate('donor', 'name email walletAddress')  // 添加 walletAddress
      .select('amount message walletAddress transactionHash createdAt')  // 明确选择字段
      .sort({ createdAt: -1 });


    res.json({
      ...project.toObject(),
      donations
    });
  } catch (error) {
    console.error('获取项目详情错误:', error);
    res.status(500).json({ message: '获取项目详情失败' });
  }
});

// 创建项目（需要登录）
app.post('/api/projects', authenticateToken, async (req, res) => {
  try {
    const { title, description, targetAmount, category, imageUrl, deadline, blockchainData } = req.body;

    // 验证输入
    if (!title || !description || !targetAmount || !category || !deadline) {
      return res.status(400).json({ message: '请填写所有必填字段' });
    }

    if (targetAmount <= 0) {
      return res.status(400).json({ message: '目标金额必须大于0' });
    }

    // 检查项目数量限制
    const maxProjectSetting = await SystemSettings.findOne({ key: 'maxProjectCount' });
    const maxProjectCount = maxProjectSetting ? parseInt(maxProjectSetting.value) : 100; // 默认100

    // 统计当前已审批通过的项目数量（不包括黑名单项目）
    const currentProjectCount = await Project.countDocuments({
      approvalStatus: 'approved',
      blacklisted: false
    });

    if (currentProjectCount >= maxProjectCount) {
      return res.status(403).json({ 
        message: `项目数量已达到系统限制（${maxProjectCount}个），无法创建新项目。请联系管理员调整限制。`,
        currentCount: currentProjectCount,
        maxCount: maxProjectCount
      });
    }

    const project = new Project({
      title,
      description,
      targetAmount,
      category,
      imageUrl,
      deadline: new Date(deadline),
      creator: req.user._id,
      approvalStatus: 'pending', 
      status: 'pending',
      blacklisted: false, // 新创建的项目默认不在黑名单中
      blockchainData: blockchainData || null // 添加 blockchainData 字段
    });

    await project.save();

    res.status(201).json({
      message: '项目创建成功，等待管理员审批',
      project
    });
  } catch (error) {
    console.error('创建项目错误:', error);
    res.status(500).json({ message: '创建项目失败' });
  }
});

// 更新项目
app.put('/api/projects/:id', authenticateToken, async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    
    if (!project) {
      return res.status(404).json({ message: '项目不存在' });
    }

    if (project.creator.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: '无权限修改此项目' });
    }

    const updatedProject = await Project.findByIdAndUpdate(
      req.params.id,
      { ...req.body, updatedAt: new Date() },
      { new: true, runValidators: true }
    ).populate('creator', 'name email');

    res.json({
      message: '项目更新成功',
      project: updatedProject
    });
  } catch (error) {
    console.error('更新项目错误:', error);
    res.status(500).json({ message: '更新项目失败' });
  }
});

// 删除项目
app.delete('/api/projects/:id', authenticateToken, async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    
    if (!project) {
      return res.status(404).json({ message: '项目不存在' });
    }

    if (project.creator.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: '无权限删除此项目' });
    }

    await Project.findByIdAndDelete(req.params.id);
    await Donation.deleteMany({ project: req.params.id });

    res.json({ message: '项目删除成功' });
  } catch (error) {
    console.error('删除项目错误:', error);
    res.status(500).json({ message: '删除项目失败' });
  }
});

// 创建捐赠
app.post('/api/donations', authenticateToken, async (req, res) => {
  try {
    const { projectId, amount, message, walletAddress } = req.body;  // 添加 walletAddress

    
    if (!projectId || !amount) {
      return res.status(400).json({ message: '请填写项目ID和捐赠金额' });
    }

    if (amount <= 0) {
      return res.status(400).json({ message: '捐赠金额必须大于0' });
    }

    
    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({ message: '项目不存在' });
    }

    if (project.status !== 'active') {
      return res.status(400).json({ message: '项目已结束，无法捐赠' });
    }

    // 创建捐赠记录
    const donation = new Donation({
      project: projectId,
      donor: req.user._id,
      amount,
      message: message || undefined,  // 可选，有就保存，没有就不保存
      walletAddress: walletAddress || req.user.walletAddress || undefined  // 优先使用传入的，否则使用用户的
    });

    await donation.save();

    
    project.currentAmount += amount;
    if (project.currentAmount >= project.targetAmount) {
      project.status = 'completed';
    }
    await project.save();

    res.status(201).json({
      message: '捐赠成功',
      donation: {
        ...donation.toObject(),
        donor: {
          id: req.user._id,
          name: req.user.name,
          email: req.user.email
        }
      }
    });
  } catch (error) {
    console.error('创建捐赠错误:', error);
    res.status(500).json({ message: '创建捐赠失败' });
  }
});

// 获取用户捐赠记录
app.get('/api/user/donations', authenticateToken, async (req, res) => {
  try {
    const donations = await Donation.find({ donor: req.user._id })
      .populate('project', 'title description imageUrl')
      .sort({ createdAt: -1 });

    res.json(donations);
  } catch (error) {
    console.error('获取捐赠记录错误:', error);
    res.status(500).json({ message: '获取捐赠记录失败' });
  }
});

// 获取用户创建的项目
app.get('/api/user/projects', authenticateToken, async (req, res) => {
  try {
    const projects = await Project.find({ creator: req.user._id })
      .populate('approvedBy', 'name email')
      .sort({ createdAt: -1 });

    res.json(projects);
  } catch (error) {
    console.error('获取用户项目错误:', error);
    res.status(500).json({ message: '获取用户项目失败' });
  }
});

// 更新项目黑名单状态（管理员专用）
app.put('/api/projects/:id/blacklist', authenticateToken, async (req, res) => {
  try {
    // 检查用户是否为管理员
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: '只有管理员可以更新项目黑名单状态' });
    }

    const { blacklisted } = req.body;
    
    if (typeof blacklisted !== 'boolean') {
      return res.status(400).json({ message: 'blacklisted字段必须是布尔值' });
    }

    const project = await Project.findById(req.params.id);
    
    if (!project) {
      return res.status(404).json({ message: '项目不存在' });
    }

    // 更新黑名单状态
    project.blacklisted = blacklisted;
    project.updatedAt = new Date();
    
    await project.save();

    
    res.json({ 
      message: blacklisted ? '项目已添加到黑名单' : '项目已从黑名单移除',
      project: {
        id: project._id,
        title: project.title,
        blacklisted: project.blacklisted
      }
    });
  } catch (error) {
    console.error('更新项目黑名单状态错误:', error);
    res.status(500).json({ message: '更新项目黑名单状态失败' });
  }
});

// 审批项目，同时更新数据库和区块链
app.post('/api/admin/projects/:id/approve', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { approvalStatus, approvalNote } = req.body;
    
    if (!['approved', 'rejected'].includes(approvalStatus)) {
      return res.status(400).json({ message: '无效的审批状态' });
    }

    const project = await Project.findById(req.params.id);
    if (!project) {
      return res.status(404).json({ message: '项目不存在' });
    }

    if (project.approvalStatus !== 'pending') {
      return res.status(400).json({ message: '项目已被审批' });
    }

    // 检查是否有区块链数据
    if (project.blockchainData && project.blockchainData.campaignId) {
      try {
        // 这里需要调用区块链合约的审批方法
        // 由于这是后端代码，我们需要通过前端或者直接调用合约
        // 暂时先记录日志，实际实现需要根据你的部署情况调整
        
        // TODO: 实际调用区块链合约
        // 这里需要实现调用合约的逻辑
        // 例如：await contract.approveCampaign(project.blockchainData.campaignId);
        // 或者：await contract.rejectCampaign(project.blockchainData.campaignId, approvalNote);
        
      } catch (blockchainError) {
        console.error('❌ 区块链审批更新失败:', blockchainError);
        // 可以选择继续更新数据库，或者返回错误
        // 这里选择继续更新数据库
      }
    }
    
    const updateData = {
      approvalStatus,
      approvalNote: approvalNote || '',
      approvedBy: req.user._id,
      approvedAt: new Date()
    };

    if (approvalStatus === 'approved') {
      updateData.status = 'active';
      updateData.blacklisted = false; // 审批通过后，项目可以显示在列表中
    }

    const updatedProject = await Project.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true }
    ).populate('creator', 'name email')
     .populate('approvedBy', 'name email');


    res.json({
      message: `项目${approvalStatus === 'approved' ? '审批通过' : '审批拒绝'}成功`,
      project: updatedProject
    });

  } catch (error) {
    console.error('❌ 审批项目错误:', error);
    res.status(500).json({ message: '审批项目失败' });
  }
});

// 添加通过 campaignId 审批项目的接口
app.post('/api/admin/projects/campaign/:campaignId/approve', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { approvalStatus, approvalNote } = req.body;
    const { campaignId } = req.params;
    
    if (!['approved', 'rejected'].includes(approvalStatus)) {
      return res.status(400).json({ message: '无效的审批状态' });
    }

    // 将 campaignId 转换为正确的格式
    const hexCampaignId = `0x${parseInt(campaignId).toString(16).padStart(64, '0')}`;

    // 通过 blockchainData.campaignId 查找项目
    const project = await Project.findOne({
      'blockchainData.campaignId': hexCampaignId
    });

    if (!project) {
      return res.status(404).json({ message: '未找到对应的数据库项目' });
    }


    if (project.approvalStatus !== 'pending') {
      return res.status(400).json({ message: '项目已被审批' });
    }

    // 更新项目状态
    project.approvalStatus = approvalStatus;
    project.approvalNote = approvalNote || '';
    project.approvedBy = req.user._id;
    project.approvedAt = new Date();
    project.status = approvalStatus === 'approved' ? 'active' : 'cancelled';
    // 审批通过后确保不在黑名单中，拒绝的项目保持原有黑名单状态
    if (approvalStatus === 'approved') {
      project.blacklisted = false;
    }
    project.updatedAt = new Date();

    await project.save();


    res.json({
      message: `项目${approvalStatus === 'approved' ? '审批通过' : '审批拒绝'}成功`,
      project
    });
  } catch (error) {
    console.error('通过 campaignId 审批项目错误:', error);
    res.status(500).json({ message: '审批失败' });
  }
});

// ===== 管理员路由 =====

// 获取所有项目（管理员用，包括未审批的）
app.get('/api/admin/projects', authenticateToken, requireAdmin, async (req, res) => {
  try {
    
    const projects = await Project.find({})
      .populate('creator', 'name email')
      .populate('approvedBy', 'name email')
      .sort({ createdAt: -1 });

    // 为每个项目获取捐赠者数量并计算实际状态
    const projectsWithDonors = await Promise.all(
      projects.map(async (project) => {
        const donorsCount = await Donation.countDocuments({ project: project._id });
        
        // 计算实际状态
        let actualStatus = project.status;
        const now = new Date();
        const deadline = new Date(project.deadline);
        
        // 如果项目已审批但已过期，状态应该是 expired
        if (project.approvalStatus === 'approved' && deadline < now && project.status !== 'completed') {
          actualStatus = 'expired';
        }
        // 如果项目已审批且未过期，状态应该是 active
        else if (project.approvalStatus === 'approved' && deadline >= now && project.status !== 'paused') {
          actualStatus = 'active';
        }
        // 如果项目已审批且已完成，状态应该是 completed
        else if (project.approvalStatus === 'approved' && project.status === 'completed') {
          actualStatus = 'completed';
        }
        // 如果项目未审批，状态应该是 pending
        else if (project.approvalStatus === 'pending') {
          actualStatus = 'pending';
        }
        
        return {
          _id: project._id,
          title: project.title,
          description: project.description,
          targetAmount: project.targetAmount,
          currentAmount: project.currentAmount,
          donors: donorsCount,
          deadline: project.deadline.toISOString(),
          status: actualStatus,
          approvalStatus: project.approvalStatus,
          approvalNote: project.approvalNote || '',
          approvedBy: project.approvedBy,
          approvedAt: project.approvedAt,
          creator: project.creator,
          createdAt: project.createdAt.toISOString(),
          updatedAt: project.updatedAt.toISOString(),
          category: project.category,
          imageUrl: project.imageUrl,
          blockchainData: project.blockchainData
        };
      })
    );

    
    res.json(projectsWithDonors);
  } catch (error) {
    console.error('❌ 获取管理员项目列表错误:', error);
    res.status(500).json({ message: '获取项目列表失败' });
  }
});

// 获取待审批项目
app.get('/api/admin/pending-projects', authenticateToken, requireAdmin, async (req, res) => {
  try {
    console.log('�� 获取待审批项目...');
    
    const projects = await Project.find({ approvalStatus: 'pending' })
      .populate('creator', 'name email')
      .sort({ createdAt: -1 });

    
    res.json({ projects });
  } catch (error) {
    console.error('❌ 获取待审批项目错误:', error);
    res.status(500).json({ message: '获取待审批项目失败' });
  }
});

// 获取所有用户（管理员用）
app.get('/api/admin/users', authenticateToken, requireAdmin, async (req, res) => {
  try {
    
    const users = await User.find({})
      .select('-password') // 不返回密码
      .sort({ createdAt: -1 });

    // 为每个用户计算统计数据
    const usersWithStats = await Promise.all(
      users.map(async (user) => {
        const projectsCount = await Project.countDocuments({ creator: user._id });
        const donationsCount = await Donation.countDocuments({ donor: user._id });
        const totalDonations = await Donation.aggregate([
          { $match: { donor: user._id } },
          { $group: { _id: null, total: { $sum: '$amount' } } }
        ]);
        
        return {
          ...user.toObject(),
          projectsCount,
          donationCount: donationsCount,
          totalDonations: totalDonations[0]?.total || 0
        };
      })
    );

    
    res.json({ users: usersWithStats });
  } catch (error) {
    console.error('❌ 获取用户列表错误:', error);
    res.status(500).json({ message: '获取用户列表失败' });
  }
});

// 获取所有捐赠记录（管理员用）
app.get('/api/admin/donations', authenticateToken, requireAdmin, async (req, res) => {
  try {
    
    const donations = await Donation.find({})
      .populate('project', 'title')
      .populate('donor', 'name email')
      .sort({ createdAt: -1 });

    
    res.json({ 
      donations,
      isDemoData: false,
      message: '真实数据'
    });
  } catch (error) {
    console.error('❌ 获取捐赠记录错误:', error);
    res.status(500).json({ message: '获取捐赠记录失败' });
  }
});

// 获取仪表板统计数据
app.get('/api/admin/dashboard', authenticateToken, requireAdmin, async (req, res) => {
  try {
    
    // 获取基本统计数据
    const totalProjects = await Project.countDocuments();
    const totalUsers = await User.countDocuments();
    const totalDonations = await Donation.countDocuments();
    
    // 计算总捐赠金额
    const totalAmountResult = await Donation.aggregate([
      { $group: { _id: null, total: { $sum: '$amount' } } }
    ]);
    const totalAmount = totalAmountResult[0]?.total || 0;
    
    // 计算活跃项目（已审批且未结束）
    const now = new Date();
    const activeProjects = await Project.countDocuments({
      approvalStatus: 'approved',
      deadline: { $gt: now }
    });
    
    // 计算已完成项目
    const completedProjects = await Project.countDocuments({
      approvalStatus: 'approved',
      deadline: { $lte: now }
    });
    
    // 获取最近5条捐赠记录
    const recentDonations = await Donation.find({})
      .populate('project', 'title')
      .populate('donor', 'name')
      .sort({ createdAt: -1 })
      .limit(5);

    
    res.json({
      totalProjects,
      totalUsers,
      totalDonations,
      totalAmount,
      activeProjects,
      completedProjects,
      recentDonations,
      monthlyStats: [], // 可以后续添加月度统计
      isDemoData: false,
      message: '真实数据'
    });
  } catch (error) {
    console.error('❌ 获取仪表板数据错误:', error);
    res.status(500).json({ message: '获取仪表板数据失败' });
  }
});

app.use((err, req, res, next) => {
  console.error('服务器错误:', err);
  res.status(500).json({ message: '服务器内部错误' });
});


// 获取统计数据
app.get('/api/analytics', async (req, res) => {
  try {
    // 获取用户统计
    const totalUsers = await User.countDocuments()
    const adminUsers = await User.countDocuments({ role: 'admin' })
    const regularUsers = totalUsers - adminUsers

    // 获取项目统计 - 只统计用户可见的项目
    const totalProjects = await Project.countDocuments({ 
      approvalStatus: 'approved', 
      $or: [{ blacklisted: false }, { blacklisted: { $exists: false } }]
    })
    const activeProjects = await Project.countDocuments({ 
      approvalStatus: 'approved', 
      $or: [{ blacklisted: false }, { blacklisted: { $exists: false } }],
      status: 'active'
    })
    const blacklistedProjects = await Project.countDocuments({ blacklisted: true })

    // 获取捐赠统计
    const donationStats = await Donation.aggregate([
      {
        $group: {
          _id: null,
          totalDonations: { $sum: '$amount' },
          donationCount: { $sum: 1 },
          avgDonation: { $avg: '$amount' }
        }
      }
    ])

    // 只统计已审批且非黑名单的项目金额
    const projectAmountStats = await Project.aggregate([
      {
        $match: {
          approvalStatus: 'approved',
          $or: [{ blacklisted: false }, { blacklisted: { $exists: false } }]
        }
      },
      {
        $group: {
          _id: null,
          totalTargetAmount: { $sum: '$targetAmount' },
          totalCurrentAmount: { $sum: '$currentAmount' },
          avgTargetAmount: { $avg: '$targetAmount' }
        }
      }
    ])

    // 获取已完成目标的项目
    const completedProjects = await Project.countDocuments({
      approvalStatus: 'approved',
      $or: [{ blacklisted: false }, { blacklisted: { $exists: false } }],
      $expr: { $gte: ['$currentAmount', '$targetAmount'] }
    })

    // 获取最近的项目创建趋势（最近30天）
    const thirtyDaysAgo = new Date()
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)
    
    const recentProjects = await Project.aggregate([
      {
        $match: {
          createdAt: { $gte: thirtyDaysAgo }
        }
      },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
            day: { $dayOfMonth: '$createdAt' }
          },
          count: { $sum: 1 }
        }
      },
      {
        $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1 }
      }
    ])

    // 获取分类统计
    const categoryStats = await Project.aggregate([
      {
        $match: { 
          approvalStatus: 'approved', 
          $or: [{ blacklisted: false }, { blacklisted: { $exists: false } }]
        }
      },
      {
        $group: {
          _id: '$category',
          count: { $sum: 1 },
          totalAmount: { $sum: '$targetAmount' }
        }
      },
      {
        $sort: { count: -1 }
      }
    ])


    // 获取真实的每日捐赠趋势数据（最近30天）
    const dailyDonationTrends = []
    const monthlyDonationTrends = []
    const currentMonthDonationTrends = []
    
    // 获取最近7天的每日捐赠数据
    for (let i = 6; i >= 0; i--) {
      const date = new Date()
      date.setDate(date.getDate() - i)
      const startOfDay = new Date(date)
      startOfDay.setHours(0, 0, 0, 0)
      const endOfDay = new Date(date)
      endOfDay.setHours(23, 59, 59, 999)
      
      const dateStr = date.toISOString().split('T')[0]
      
      // 查询当天的捐赠数据
      const dailyDonations = await Donation.find({
        createdAt: {
          $gte: startOfDay,
          $lte: endOfDay
        }
      })
      
      const dailyAmount = dailyDonations.reduce((sum, donation) => sum + donation.amount, 0)
      const dailyCount = dailyDonations.length
      
      dailyDonationTrends.push({
        date: dateStr,
        amount: dailyAmount,
        count: dailyCount
      })
    }
    
    // 获取当月每日的捐赠数据（显示整个月的所有天数）
    const now = new Date()
    const today = new Date()
    const currentMonth = now.getMonth()
    const currentYear = now.getFullYear()
    
    // 获取当月的总天数
    const daysInCurrentMonth = new Date(currentYear, currentMonth + 1, 0).getDate()
    
    for (let day = 1; day <= daysInCurrentMonth; day++) {
      // 使用UTC时间避免时区问题
      const date = new Date(Date.UTC(currentYear, currentMonth, day))
      const startOfDay = new Date(Date.UTC(currentYear, currentMonth, day, 0, 0, 0, 0))
      const endOfDay = new Date(Date.UTC(currentYear, currentMonth, day, 23, 59, 59, 999))
      
      const dateStr = date.toISOString().split('T')[0]
      
      // 查询当天的捐赠数据
      const dailyDonations = await Donation.find({
        createdAt: {
          $gte: startOfDay,
          $lte: endOfDay
        }
      })
      
      const dailyAmount = dailyDonations.reduce((sum, donation) => sum + donation.amount, 0)
      const dailyCount = dailyDonations.length
      
      currentMonthDonationTrends.push({
        date: dateStr,
        amount: dailyAmount,
        count: dailyCount
      })
    }
    
    // 获取最近12个月的每月捐赠数据
    for (let i = 11; i >= 0; i--) {
      const date = new Date()
      date.setMonth(date.getMonth() - i)
      const startOfMonth = new Date(date.getFullYear(), date.getMonth(), 1)
      const endOfMonth = new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59, 999)
      
      const monthStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
      
      // 查询当月的捐赠数据
      const monthlyDonations = await Donation.find({
        createdAt: {
          $gte: startOfMonth,
          $lte: endOfMonth
        }
      })
      
      const monthlyAmount = monthlyDonations.reduce((sum, donation) => sum + donation.amount, 0)
      const monthlyCount = monthlyDonations.length
      
      monthlyDonationTrends.push({
        month: monthStr,
        amount: monthlyAmount,
        count: monthlyCount
      })
    }

    const analyticsData = {
      users: {
        total: totalUsers,
        admins: adminUsers,
        regular: regularUsers
      },
      projects: {
        total: totalProjects,
        active: activeProjects,
        completed: completedProjects,
        blacklisted: blacklistedProjects
      },
      donations: {
        totalAmount: donationStats[0]?.totalDonations || 0,
        totalCount: donationStats[0]?.donationCount || 0,
        averageAmount: donationStats[0]?.avgDonation || 0
      },
      amounts: {
        totalTargetAmount: projectAmountStats[0]?.totalTargetAmount || 0,
        totalCurrentAmount: projectAmountStats[0]?.totalCurrentAmount || 0,
        averageTargetAmount: projectAmountStats[0]?.avgTargetAmount || 0
      },
      donationTrends: {
        daily: dailyDonationTrends,
        currentMonth: currentMonthDonationTrends,
        monthly: monthlyDonationTrends
      },
      trends: {
        recentProjects: recentProjects.map(item => ({
          date: `${item._id.year}-${String(item._id.month).padStart(2, '0')}-${String(item._id.day).padStart(2, '0')}`,
          count: item.count
        }))
      },
      categories: categoryStats.map(item => ({
        category: item._id,
        count: item.count,
        totalAmount: item.totalAmount,
        percentage: totalProjects > 0 ? Math.round((item.count / totalProjects) * 100 * 100) / 100 : 0
      })),
      lastUpdated: new Date().toISOString()
    }

    res.json(analyticsData)
  } catch (error) {
    console.error('获取统计数据失败:', error)
    res.status(500).json({ message: '获取统计数据失败' })
  }
})

// 黑名单举报管理API
app.get('/api/blacklist-reports', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const reports = await BlacklistReport.find()
      .populate('reporter', 'name email')
      .populate('projectId', 'title imageUrl creator blockchainData')
      .populate('projectId.creator', 'name email')
      .populate('approvedBy', 'name email')
      .sort({ createdAt: -1 });
    
    res.json({ reports });
  } catch (error) {
    console.error('获取黑名单举报失败:', error);
    res.status(500).json({ message: '获取黑名单举报失败' });
  }
});

// 创建黑名单举报记录
app.post('/api/blacklist-reports', authenticateToken, async (req, res) => {
  try {
    const {
      reportId,
      reporterWalletAddress,
      reportedType,
      reportedTarget,
      projectId,
      reason,
      evidence,
      evidenceImages
    } = req.body;

    // 查找举报人用户
    const reporter = await User.findOne({ walletAddress: reporterWalletAddress });
    if (!reporter) {
      return res.status(404).json({ message: '举报人用户不存在' });
    }

    // 查找项目（如果是项目举报）
    let project = null;
    if (reportedType === 'project' && projectId) {
      project = await Project.findById(projectId);
    }

    const blacklistReport = new BlacklistReport({
      reportId,
      reporter: reporter._id,
      reporterWalletAddress,
      reportedType,
      reportedTarget,
      projectId: project ? project._id : null,
      reason,
      evidence,
      evidenceImages: evidenceImages || [],
      status: 'pending'
    });

    await blacklistReport.save();
    res.json({ message: '举报记录创建成功', report: blacklistReport });
  } catch (error) {
    console.error('创建黑名单举报失败:', error);
    res.status(500).json({ message: '创建黑名单举报失败' });
  }
});

// 审批黑名单举报
app.put('/api/blacklist-reports/:id/approve', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { status, approvalNote } = req.body;
    
    const report = await BlacklistReport.findById(req.params.id);
    if (!report) {
      return res.status(404).json({ message: '举报记录不存在' });
    }

    report.status = status;
    report.approvalNote = approvalNote;
    report.approvedBy = req.user.id;
    report.approvedAt = new Date();
    report.updatedAt = new Date();

    await report.save();
    res.json({ message: '审批成功', report });
  } catch (error) {
    console.error('审批黑名单举报失败:', error);
    res.status(500).json({ message: '审批黑名单举报失败' });
  }
});

// ===== 证书管理API =====

// 获取所有证书
app.get('/api/certificates', async (req, res) => {
  try {
    const certificates = await Certificate.find({})
      .sort({ certificateId: 1 }); // 按证书ID排序
    
    res.json({ certificates });
  } catch (error) {
    console.error('获取证书列表失败:', error);
    res.status(500).json({ message: '获取证书列表失败' });
  }
});

// 创建证书（同步到数据库）
app.post('/api/certificates', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { certificateId, title, description, icon, rarity, isActive, conditions } = req.body;
    
    // 检查证书ID是否已存在
    const existingCertificate = await Certificate.findOne({ certificateId });
    if (existingCertificate) {
      return res.status(400).json({ message: '证书ID已存在' });
    }
    
    // 创建新证书
    const certificate = new Certificate({
      certificateId,
      title,
      description,
      icon,
      rarity,
      isActive: isActive !== undefined ? isActive : true,
      conditions: conditions || []
    });
    
    await certificate.save();
    
    res.status(201).json({ 
      message: '证书创建成功', 
      certificate 
    });
  } catch (error) {
    console.error('创建证书失败:', error);
    res.status(500).json({ message: '创建证书失败' });
  }
});

// 更新证书
app.put('/api/certificates/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { title, description, icon, rarity, isActive, conditions } = req.body;
    
    const certificate = await Certificate.findOne({ certificateId: req.params.id });
    if (!certificate) {
      return res.status(404).json({ message: '证书不存在' });
    }
    
    // 更新证书信息
    certificate.title = title || certificate.title;
    certificate.description = description || certificate.description;
    certificate.icon = icon || certificate.icon;
    certificate.rarity = rarity || certificate.rarity;
    certificate.isActive = isActive !== undefined ? isActive : certificate.isActive;
    certificate.conditions = conditions || certificate.conditions;
    certificate.updatedAt = new Date();
    
    await certificate.save();
    
    res.json({ 
      message: '证书更新成功', 
      certificate 
    });
  } catch (error) {
    console.error('更新证书失败:', error);
    res.status(500).json({ message: '更新证书失败' });
  }
});

// 删除证书
app.delete('/api/certificates/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const certificate = await Certificate.findOneAndDelete({ certificateId: req.params.id });
    if (!certificate) {
      return res.status(404).json({ message: '证书不存在' });
    }
    
    res.json({ message: '证书删除成功' });
  } catch (error) {
    console.error('删除证书失败:', error);
    res.status(500).json({ message: '删除证书失败' });
  }
});

// ===== 系统设置API =====

// 获取系统设置
app.get('/api/admin/settings', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const settings = await SystemSettings.find({});
    const settingsObj = {};
    settings.forEach(setting => {
      settingsObj[setting.key] = setting.value;
    });

    // 如果没有设置，返回默认值
    const defaultSettings = {
      platformName: settingsObj.platformName || '爱心捐赠平台',
      maxProjectCount: settingsObj.maxProjectCount || 100,
      enableEmailVerification: settingsObj.enableEmailVerification !== undefined ? settingsObj.enableEmailVerification : true,
      enableTwoFactorAuth: settingsObj.enableTwoFactorAuth || false
    };

    res.json({ settings: defaultSettings });
  } catch (error) {
    console.error('获取系统设置失败:', error);
    res.status(500).json({ message: '获取系统设置失败' });
  }
});

// 更新系统设置
app.put('/api/admin/settings', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { platformName, maxProjectCount, enableEmailVerification, enableTwoFactorAuth } = req.body;

    // 验证最大项目数量
    if (maxProjectCount !== undefined) {
      const count = parseInt(maxProjectCount);
      if (isNaN(count) || count < 1) {
        return res.status(400).json({ message: '最大项目数量必须是大于0的整数' });
      }
    }

    // 更新或创建设置
    const settingsToUpdate = [
      { key: 'platformName', value: platformName },
      { key: 'maxProjectCount', value: maxProjectCount },
      { key: 'enableEmailVerification', value: enableEmailVerification },
      { key: 'enableTwoFactorAuth', value: enableTwoFactorAuth }
    ];

    for (const setting of settingsToUpdate) {
      if (setting.value !== undefined) {
        await SystemSettings.findOneAndUpdate(
          { key: setting.key },
          {
            key: setting.key,
            value: setting.value,
            updatedAt: new Date(),
            updatedBy: req.user._id
          },
          { upsert: true, new: true }
        );
      }
    }

    res.json({ message: '系统设置更新成功' });
  } catch (error) {
    console.error('更新系统设置失败:', error);
    res.status(500).json({ message: '更新系统设置失败' });
  }
});

app.use('*', (req, res) => {
  res.status(404).json({ message: '接口不存在' });
});

// 启动服务器
app.listen(PORT, async () => {
  console.log(` API 服务器运行在 http://localhost:${PORT}`);
  console.log(`📊 健康检查: http://localhost:${PORT}/api/health`);
  console.log(`🗄️  MongoDB: ${MONGODB_URI}`);
});

module.exports = app;
