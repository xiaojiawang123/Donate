const mongoose = require('mongoose');

// 定义数据模型
const donationSchema = new mongoose.Schema({
  project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
  donor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  amount: { type: Number, required: true },
  message: String,
  transactionHash: String,
  createdAt: { type: Date, default: Date.now }
});

const Donation = mongoose.model('Donation', donationSchema);

async function debugAnalytics() {
  try {
    await mongoose.connect('mongodb://localhost:27017/fundme', {
      useNewUrlParser: true,
      useUnifiedTopology: true
    });
    
    console.log('连接数据库成功');
    
    const now = new Date();
    console.log('当前时间:', now.toISOString());
    console.log('当前日期:', now.getDate());
    console.log('当前月份:', now.getMonth() + 1);
    console.log('当前年份:', now.getFullYear());
    
    // 获取当月每日的捐赠数据
    const daysInCurrentMonth = now.getDate();
    console.log(`\n需要生成 ${daysInCurrentMonth} 天的数据`);
    
    const currentMonthDonationTrends = [];
    
    for (let day = 1; day <= daysInCurrentMonth; day++) {
      const date = new Date(now.getFullYear(), now.getMonth(), day);
      const startOfDay = new Date(date);
      startOfDay.setHours(0, 0, 0, 0);
      const endOfDay = new Date(date);
      endOfDay.setHours(23, 59, 59, 999);
      
      const dateStr = date.toISOString().split('T')[0];
      
      // 查询当天的捐赠数据
      const dailyDonations = await Donation.find({
        createdAt: {
          $gte: startOfDay,
          $lte: endOfDay
        }
      });
      
      const dailyAmount = dailyDonations.reduce((sum, donation) => sum + donation.amount, 0);
      const dailyCount = dailyDonations.length;
      
      currentMonthDonationTrends.push({
        date: dateStr,
        amount: dailyAmount,
        count: dailyCount
      });
      
      console.log(`第${day}天 (${dateStr}): 金额=${dailyAmount}, 次数=${dailyCount}`);
    }
    
    console.log('\n=== 最终数据 ===');
    console.log(JSON.stringify(currentMonthDonationTrends, null, 2));
    
    process.exit(0);
  } catch (error) {
    console.error('调试失败:', error);
    process.exit(1);
  }
}

debugAnalytics();
