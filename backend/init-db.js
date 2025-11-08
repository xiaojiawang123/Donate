const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:37017/fundme';

// 连接数据库
mongoose.connect(MONGODB_URI)
  .then(() => console.log('✅ MongoDB 连接成功'))
  .catch(err => console.error('❌ MongoDB 连接失败:', err));

// 用户模型
const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['user', 'admin'], default: 'user' },
  walletAddress: String,
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

const User = mongoose.model('User', userSchema);

// 项目模型
const projectSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String, required: true },
  targetAmount: { type: Number, required: true },
  currentAmount: { type: Number, default: 0 },
  creator: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  category: { type: String, required: true },
  imageUrl: String,
  deadline: { type: Date, required: true },
  status: { type: String, enum: ['active', 'completed', 'cancelled', 'pending'], default: 'active' },
  approvalStatus: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
  approvalNote: { type: String, default: '' },
  approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  approvedAt: { type: Date },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

const Project = mongoose.model('Project', projectSchema);

// 捐赠模型
const donationSchema = new mongoose.Schema({
  project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
  donor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  amount: { type: Number, required: true },
  message: String,
  transactionHash: String,
  createdAt: { type: Date, default: Date.now }
});

const Donation = mongoose.model('Donation', donationSchema);

// 初始化数据
async function initDatabase() {
  try {
    // 清空现有数据
    await User.deleteMany({});
    await Project.deleteMany({});
    await Donation.deleteMany({});

    console.log('🗑️ 清空现有数据');

    // 创建管理员用户
    const adminPassword = await bcrypt.hash('admin123', 12);
    const admin = new User({
      name: '管理员',
      email: 'admin@fundme.com',
      password: adminPassword,
      role: 'admin'
    });
    await admin.save();

    // 创建测试用户
    const userPassword = await bcrypt.hash('user123', 12);
    const user = new User({
      name: '测试用户',
      email: 'user@fundme.com',
      password: userPassword,
      role: 'user'
    });
    await user.save();

    // 创建示例项目
    const project1 = new Project({
      title: '帮助贫困学生完成学业',
      description: '这是一个帮助贫困学生完成学业的众筹项目。我们将为100名贫困学生提供学费和生活费支持，帮助他们完成大学学业。',
      targetAmount: 50000,
      currentAmount: 15000,
      creator: user._id,
      category: '教育',
      imageUrl: 'https://images.unsplash.com/photo-1523050854058-8df90110c9e1?w=500',
      deadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30天后
      status: 'active',
      approvalStatus: 'approved',
      approvedBy: admin._id,
      approvedAt: new Date()
    });
    await project1.save();

    const project2 = new Project({
      title: '建设乡村图书馆',
      description: '在偏远乡村建设一座现代化的图书馆，为当地居民提供阅读和学习的机会。',
      targetAmount: 100000,
      currentAmount: 25000,
      creator: admin._id,
      category: '文化',
      imageUrl: 'https://images.unsplash.com/photo-1481627834876-b7833e8f5570?w=500',
      deadline: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000), // 60天后
      status: 'active',
      approvalStatus: 'approved',
      approvedBy: admin._id,
      approvedAt: new Date()
    });
    await project2.save();

    const project3 = new Project({
      title: '环保植树计划',
      description: '在城市周边种植10000棵树，改善空气质量，保护生态环境。',
      targetAmount: 30000,
      currentAmount: 30000,
      creator: user._id,
      category: '环保',
      imageUrl: 'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=500',
      deadline: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000), // 45天后
      status: 'completed',
      approvalStatus: 'approved',
      approvedBy: admin._id,
      approvedAt: new Date()
    });
    await project3.save();

    // 创建示例捐赠
    const donation1 = new Donation({
      project: project1._id,
      donor: admin._id,
      amount: 5000,
      message: '支持教育事业，希望孩子们都能有书读！'
    });
    await donation1.save();

    const donation2 = new Donation({
      project: project1._id,
      donor: user._id,
      amount: 3000,
      message: '为贫困学生尽一份力'
    });
    await donation2.save();

    const donation3 = new Donation({
      project: project2._id,
      donor: user._id,
      amount: 10000,
      message: '知识改变命运，支持乡村教育'
    });
    await donation3.save();

    console.log('✅ 数据库初始化完成');
    console.log('👤 管理员账户: admin@fundme.com / admin123');
    console.log('👤 测试账户: user@fundme.com / user123');
    console.log('📊 已创建 3 个项目，3 笔捐赠记录');

  } catch (error) {
    console.error('❌ 数据库初始化失败:', error);
  } finally {
    mongoose.connection.close();
  }
}

// 运行初始化
initDatabase();
