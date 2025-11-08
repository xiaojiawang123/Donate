// 测试日期计算逻辑
const now = new Date();
console.log('当前时间:', now.toISOString());
console.log('当前日期:', now.getDate());
console.log('当前月份:', now.getMonth() + 1);
console.log('当前年份:', now.getFullYear());

console.log('\n=== 当月每日数据生成测试 ===');
const daysInCurrentMonth = now.getDate();

for (let day = 1; day <= daysInCurrentMonth; day++) {
  const date = new Date(now.getFullYear(), now.getMonth(), day);
  const dateStr = date.toISOString().split('T')[0];
  console.log(`第${day}天: ${dateStr} (${date.getDate()}日)`);
}

console.log(`\n总共生成了 ${daysInCurrentMonth} 天的数据`);
console.log(`最后一天应该是: ${now.getDate()}日`);
