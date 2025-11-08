require('dotenv').config();
const mongoose = require('mongoose');

// 设置默认连接字符串
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:37017/fundme';

console.log('🔗 检查 MongoDB 连接...');

// 连接MongoDB
mongoose.connect(MONGODB_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
.then(() => {
  console.log('✅ MongoDB 连接成功');
  process.exit(0);
})
.catch(err => {
  console.error('❌ MongoDB 连接失败:', err.message);
  console.log('💡 请确保 MongoDB 正在运行');
  process.exit(1);
});
