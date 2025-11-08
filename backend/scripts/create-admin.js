const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const readline = require('readline');
require('dotenv').config();

// 用户模型
const UserSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true
  },
  password: {
    type: String,
    required: true,
    minlength: 6
  },
  role: {
    type: String,
    enum: ['user', 'admin'],
    default: 'user'
  },
  walletAddress: {
    type: String,
    default: null
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

const User = mongoose.model('User', UserSchema);

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function question(prompt) {
  return new Promise((resolve) => {
    rl.question(prompt, resolve);
  });
}

async function createAdmin() {
  try {
    // 连接数据库
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/fundme');
    console.log('✅ 已连接到数据库');

    // 获取管理员信息
    console.log('\n=== 创建管理员账户 ===');
    const name = await question('管理员姓名: ');
    const email = await question('管理员邮箱: ');
    const password = await question('管理员密码 (至少6位): ');

    if (!name || !email || !password) {
      console.log('❌ 所有字段都是必需的');
      process.exit(1);
    }

    if (password.length < 6) {
      console.log('❌ 密码至少需要6个字符');
      process.exit(1);
    }

    // 检查邮箱是否已存在
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      console.log('❌ 该邮箱已被注册');
      process.exit(1);
    }

    // 加密密码
    const hashedPassword = await bcrypt.hash(password, 12);

    // 创建管理员用户
    const admin = new User({
      name,
      email: email.toLowerCase(),
      password: hashedPassword,
      role: 'admin'
    });

    await admin.save();

    console.log('\n✅ 管理员账户创建成功！');
    console.log(`👤 姓名: ${name}`);
    console.log(`📧 邮箱: ${email}`);
    console.log(`🔑 角色: admin`);
    console.log('\n现在您可以使用这些凭据登录管理后台。');

  } catch (error) {
    console.error('❌ 创建管理员账户失败:', error.message);
  } finally {
    rl.close();
    mongoose.connection.close();
  }
}

// 运行脚本
createAdmin();






