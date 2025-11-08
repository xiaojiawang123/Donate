// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "./AdminManager.sol";
import "./CampaignManager.sol";
import "./FundMeToken.sol";
import "./CertificateManager.sol";

contract DonationManager {
    AdminManager public adminManager;
    CampaignManager public campaignManager;
    FundMeToken public fundMeToken;
    CertificateManager public certificateManager;
    
    // 代币捐赠相关
    mapping(uint256 => mapping(address => uint256)) public campaignTokenDonations;
    mapping(uint256 => uint256) public campaignTotalTokenDonations;
    mapping(uint256 => address[]) public campaignTokenDonors;

    event TokenDonationReceived(uint256 indexed campaignId, address donor, uint256 amount);
    event Withdrawn(uint256 indexed campaignId, uint256 amount);
    event Refunded(uint256 indexed campaignId, address donor, uint256 amount);

    constructor(
        address _adminManagerAddress,
        address _campaignManagerAddress,
        address _tokenAddress,
        address _certificateManagerAddress
    ) {
        adminManager = AdminManager(_adminManagerAddress);
        campaignManager = CampaignManager(_campaignManagerAddress);
        fundMeToken = FundMeToken(_tokenAddress);
        certificateManager = CertificateManager(_certificateManagerAddress);
    }

    function donateTokens(uint256 _campaignId, uint256 _amount) external {
        require(_amount > 0, "Amount must be greater than 0");
        
        // 检查用户余额
        require(fundMeToken.balanceOf(msg.sender) >= _amount, "Insufficient balance");
        
        // 检查用户授权给当前合约的额度
        require(fundMeToken.allowance(msg.sender, address(this)) >= _amount, "Insufficient allowance");
        
        CampaignManager.Campaign memory campaign = campaignManager.getCampaign(_campaignId);
        require(campaign.approved, "Campaign not approved");
        require(block.timestamp < campaign.deadline, "Campaign has ended");
        require(!campaign.paused, "Campaign is paused");

        // 直接从用户转移代币到当前合约
        fundMeToken.transferFrom(msg.sender, address(this), _amount);
        
        // 记录捐赠信息
        campaignTokenDonations[_campaignId][msg.sender] += _amount;
        campaignTotalTokenDonations[_campaignId] += _amount;
        
        // 如果是第一次捐赠，添加到捐赠者列表并更新支持项目数
        if (campaignTokenDonations[_campaignId][msg.sender] == _amount) {
            campaignTokenDonors[_campaignId].push(msg.sender);
            // 更新用户支持的项目数量
            certificateManager.updateUserProjectsSupported(msg.sender);
        }
        
        campaignManager.updateCampaignDonation(_campaignId, _amount);

        // 更新用户在 CertificateManager 中的捐赠统计
        certificateManager.updateUserDonationStats(msg.sender, _amount);

        emit TokenDonationReceived(_campaignId, msg.sender, _amount);
    }

    // 代币提现功能
    function withdraw(uint256 _campaignId) external {
        CampaignManager.Campaign memory campaign = campaignManager.getCampaign(_campaignId);
        require(msg.sender == campaign.creator, "Only campaign creator can withdraw");
        require(block.timestamp >= campaign.deadline, "Campaign not ended");
        require(campaign.totalDonated >= campaign.targetAmount, "Goal not reached");
        require(!campaign.withdrawn, "Already withdrawn");

        // 获取该项目的代币捐赠总额
        uint256 tokenAmount = campaignTotalTokenDonations[_campaignId];
        require(tokenAmount > 0, "No token donations to withdraw");

        // 标记为已提现
        campaignManager.markCampaignWithdrawn(_campaignId);
        
        // 将代币转移给项目创建者
        fundMeToken.transfer(campaign.creator, tokenAmount);
        
        emit Withdrawn(_campaignId, tokenAmount);
    }

    // 代币退款功能
    function refund(uint256 _campaignId) external {
        CampaignManager.Campaign memory campaign = campaignManager.getCampaign(_campaignId);
        require(block.timestamp >= campaign.deadline, "Campaign not ended");
        require(campaign.totalDonated < campaign.targetAmount, "Goal achieved, no refund");
        require(!campaign.refunded, "Already refunded");
        
        // 标记为已退款
        campaignManager.markCampaignRefunded(_campaignId);
        
        // 退款给所有代币捐赠者
        address[] memory donors = campaignTokenDonors[_campaignId];
        for (uint256 i = 0; i < donors.length; i++) {
            uint256 donationAmount = campaignTokenDonations[_campaignId][donors[i]];
            if (donationAmount > 0) {
                fundMeToken.transfer(donors[i], donationAmount);
                emit Refunded(_campaignId, donors[i], donationAmount);
            }
        }
    }

    // 查询函数
    function getCampaignTotalTokenDonations(uint256 _campaignId) external view returns (uint256) {
        return campaignTotalTokenDonations[_campaignId];
    }

    function getUserCampaignTokenDonation(uint256 _campaignId, address _user) external view returns (uint256) {
        return campaignTokenDonations[_campaignId][_user];
    }

    function getCampaignTokenDonors(uint256 _campaignId) external view returns (address[] memory) {
        return campaignTokenDonors[_campaignId];
    }
}