//const { TASK_CLEAN_GLOBAL } = require("hardhat/builtin-tasks/task-names");
const { ethers } = require("hardhat");

async function main() {
    const fundMeFaactory = await ethers.getContractFactory("Donation");//加了await之后需要这个结束后才会执行下面的代码
    console.log("Deploying FundMe...");
    const fundMe = await fundMeFaactory.deploy();
    await fundMe.waitForDeployment();
    console.log(`FundMe deployed to ${fundMe.target}`);
}

main().then().catch((error) => {
    console.error(error);
    process.exit(1)
})