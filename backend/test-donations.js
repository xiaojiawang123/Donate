const mongoose = require('mongoose');

// 定义数据模型
const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['user', 'admin'], default: 'user' },
  walletAddress: String,
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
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
  blacklisted: { type: Boolean, default: false }
});

const donationSchema = new mongoose.Schema({
  project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
  donor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  amount: { type: Number, required: true },
  message: String,
  transactionHash: String,
  createdAt: { type: Date, default: Date.now }
});

const User = mongoose.model('User', userSchema);
const Project = mongoose.model('Project', projectSchema);
const Donation = mongoose.model('Donation', donationSchema);

async function createTestData() {
  try {
    await mongoose.connect('mongodb://localhost:27017/fundme', {
      useNewUrlParser: true,
      useUnifiedTopology: true
    });
    
    console.log('连接数据库成功');
    
    // 查找一个已审批的项目
    const project = await Project.findOne({ 
      approvalStatus: 'approved',
      blacklisted: false 
    });
    
    if (!project) {
      console.log('没有找到已审批的项目，请先创建并审批一个项目');
      return;
    }
    
    console.log(`找到项目: ${project.title}`);
    
    // 查找一个用户
    const user = await User.findOne();
    if (!user) {
      console.log('没有找到用户，请先注册一个用户');
      return;
    }
    
    console.log(`找到用户: ${user.name}`);
    
    // 创建测试捐赠数据 - 最近7天每天都有捐赠
    const testDonations = [];
    const now = new Date();
    
    for (let i = 6; i >= 0; i--) {
      const date = new Date(now);
      date.setDate(date.getDate() - i);
      date.setHours(12, 0, 0, 0); // 设置为中午12点
      
      // 每天创建1-3个捐赠记录
      const donationsCount = Math.floor(Math.random() * 3) + 1;
      
      for (let j = 0; j < donationsCount; j++) {
        const amount = Math.floor(Math.random() * 1000) + 100; // 100-1100之间的随机金额
        
        testDonations.push({
          project: project._id,
          donor: user._id,
          amount: amount,
          message: `测试捐赠 ${i}天前`,
          createdAt: date
        });
      }
    }
    
    // 插入测试数据
    await Donation.insertMany(testDonations);
    console.log(`成功创建 ${testDonations.length} 条测试捐赠记录`);
    
    // 更新项目的当前金额
    const totalAmount = testDonations.reduce((sum, d) => sum + d.amount, 0);
    project.currentAmount += totalAmount;
    await project.save();
    
    console.log(`项目当前金额更新为: ${project.currentAmount}`);
    
    // 验证数据
    const recentDonations = await Donation.find().sort({ createdAt: -1 }).limit(10);
    console.log('\n最近的捐赠记录:');
    recentDonations.forEach(d => {
      console.log(`日期: ${d.createdAt.toISOString().split('T')[0]}, 金额: ${d.amount}`);
    });
    
    process.exit(0);
  } catch (error) {
    console.error('创建测试数据失败:', error);
    process.exit(1);
  }
}

createTestData();
