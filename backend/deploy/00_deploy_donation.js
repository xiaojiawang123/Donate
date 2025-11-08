const func = async function (hre) {
  const { deployments, getNamedAccounts } = hre;
  const { deploy } = deployments;
  const { deployer } = await getNamedAccounts();

  console.log("Deploying Donation contract with the account:", deployer);

  const donation = await deploy("Donation", {
    from: deployer,
    args: [],
    log: true,
    waitConfirmations: 1,
  });

  console.log("Donation contract deployed to:", donation.address);

  // 部署完成后，更新前端配置
  await updateFrontendConfig(donation.address);
};

async function updateFrontendConfig(contractAddress) {
  const { exec } = require('child_process');
  const path = require('path');
  
  const scriptPath = path.join(__dirname, '../scripts/update-frontend-contract.js');
  
  // 设置环境变量
  process.env.CONTRACT_ADDRESS = contractAddress;
  
  // 运行更新脚本
  exec(`node ${scriptPath}`, (error, stdout, stderr) => {
    if (error) {
      console.error('Error updating frontend config:', error);
      return;
    }
    console.log(stdout);
  });
}

module.exports = func;
func.tags = ["Donation"];
