const func = async function (hre) {
  const { deployments, getNamedAccounts } = hre;
  const { deploy } = deployments;
  const { deployer } = await getNamedAccounts();

  console.log("Deploying FundMePlatform to Sepolia with account:", deployer);

  const fundMePlatform = await deploy("FundMePlatform", {
    from: deployer,
    args: ["KindnessCoin", "KNS"], // 代币名称: KindnessCoin, 符号: KNS
    log: true,
    waitConfirmations: 5,
  });

  console.log("FundMePlatform deployed to:", fundMePlatform.address);
  
  // 获取代币合约地址
  const platformContract = await ethers.getContractAt("FundMePlatform", fundMePlatform.address);
  const tokenAddress = await platformContract.getTokenContractAddress();
  console.log("KindnessCoin (KNS) deployed to:", tokenAddress);
  
  // 输出合约信息
  console.log("\n=== 部署信息 ===");
  console.log("FundMePlatform 地址:", fundMePlatform.address);
  console.log("KindnessCoin (KNS) 地址:", tokenAddress);
  console.log("网络: Sepolia (Chain ID: 11155111)");
  console.log("================\n");
  
  // 验证合约（可选）
  if (hre.network.name === "sepolia") {
    try {
      await hre.run("verify:verify", {
        address: fundMePlatform.address,
        constructorArguments: ["KindnessCoin", "KNS"],
      });
      console.log("FundMePlatform verified on Etherscan");
    } catch (error) {
      console.log("Verification failed:", error.message);
    }
  }
};

module.exports = func;
func.tags = ["FundMePlatform"];
