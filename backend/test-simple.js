// 简单测试日期
const today = new Date();
console.log('当前时间:', today.toISOString());
console.log('当前日期:', today.getDate());
console.log('当前月份:', today.getMonth() + 1);
console.log('当前年份:', today.getFullYear());

console.log('\n=== 测试循环 ===');
const daysInCurrentMonth = today.getDate();
console.log(`daysInCurrentMonth = ${daysInCurrentMonth}`);

for (let day = 1; day <= daysInCurrentMonth; day++) {
  const date = new Date(today.getFullYear(), today.getMonth(), day);
  const dateStr = date.toISOString().split('T')[0];
  console.log(`第${day}天: ${dateStr}`);
}

console.log(`\n如果今天是7号，应该显示1-7号的数据`);
