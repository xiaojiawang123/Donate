// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "./AdminManager.sol";
import "./CampaignManager.sol";
import "./DonationManager.sol";
import "./CertificateManager.sol";
import "./FundMeToken.sol";
import "./BlacklistManager.sol";

contract FundMePlatform {
    AdminManager public adminManager;
    CampaignManager public campaignManager;
    DonationManager public donationManager;
    CertificateManager public certificateManager;
    BlacklistManager public blacklistManager;
    FundMeToken public fundMeToken;

    constructor(
        address _adminManagerAddress,
        address _campaignManagerAddress,
        address _certificateManagerAddress,
        address _blacklistManagerAddress,
        address _fundMeTokenAddress
    ) {
        // 使用已部署的合约地址
        adminManager = AdminManager(_adminManagerAddress);
        campaignManager = CampaignManager(_campaignManagerAddress);
        
        // 创建新的 DonationManager 实例
        donationManager = new DonationManager(
            _adminManagerAddress,
            _campaignManagerAddress,
            _fundMeTokenAddress,
            _certificateManagerAddress
        );
        
        certificateManager = CertificateManager(_certificateManagerAddress);
        blacklistManager = BlacklistManager(_blacklistManagerAddress);
        fundMeToken = FundMeToken(_fundMeTokenAddress);
    }

    // 代理函数
    function createCampaign(
        string memory _description, 
        uint256 _targetAmount, 
        uint256 _durationInDays,
        string memory _nftFrameworkCID
    ) external {
        campaignManager.createCampaign(
            msg.sender,  
            _description,
            _targetAmount,
            _durationInDays,
            _nftFrameworkCID
        );
        
        // 更新用户在 CertificateManager 中的项目创建统计
        // 注意：需要确保 CertificateManager.updateUserProjectCount 没有 onlyAdmin 限制
        certificateManager.updateUserProjectCount(msg.sender);
    }


  
    
    // 修饰符
    modifier onlyAdmin() {
        require(
            adminManager.isAdmin(msg.sender) || 
            adminManager.isAdmin(tx.origin), 
            "Only admin can call this function"
        );
        _;
    }

    // 证书相关函数
    function createCertificate(
        string memory _title,
        string memory _description,
        string memory _icon,
        string memory _rarity,
        string[] memory _conditionTypes,
        uint256[] memory _targets,
        string[] memory _descriptions
    ) external onlyAdmin {
        certificateManager.createCertificate(_title, _description, _icon, _rarity, _conditionTypes, _targets, _descriptions);
    }

    function mintCertificate(uint256 _certificateId) external {
        certificateManager.mintCertificate(_certificateId);
    }

    function getUserCertificates(address _user) external view returns (CertificateManager.UserCertificate[] memory) {
        return certificateManager.getUserCertificates(_user);
    }

    function getUserStats(address _user) external view returns (
        uint256 projectCount,
        uint256 donationCount,
        uint256 totalDonated,
        uint256 projectsSupported
    ) {
        return certificateManager.getUserStats(_user);
    }

    function getAllCertificates() external view returns (
        uint256[] memory ids,
        string[] memory titles,
        string[] memory descriptions,
        string[] memory icons,
        string[] memory rarities,
        bool[] memory isActives,
        uint256[] memory createdAts
    ) {
        return certificateManager.getAllCertificates();
    }

    // 添加缺失的证书相关方法
    function getCertificateConditions(uint256 _certificateId) external view returns (CertificateManager.CertificateCondition[] memory) {
        return certificateManager.getCertificateConditions(_certificateId);
    }

    function checkCertificateEligibility(address _user, uint256 _certificateId) external view returns (bool eligible, uint256[] memory progress) {
        return certificateManager.checkCertificateEligibility(_user, _certificateId);
    }

    function userHasCertificate(address _user, uint256 _certificateId) external view returns (bool) {
        return certificateManager.userHasCertificate(_user, _certificateId);
    }

    function updateCertificateStatus(uint256 _certificateId, bool _isActive) external onlyAdmin {
        certificateManager.updateCertificateStatus(_certificateId, _isActive);
    }

    // 管理员功能
    function approveCampaign(uint256 _campaignId) external onlyAdmin {
        // 同时更新两个地方的审批状态
        campaignManager.approveCampaign(_campaignId);
        adminManager.approveCampaign(_campaignId);
    }

    function rejectCampaign(uint256 _campaignId, string memory _reason) external onlyAdmin {
        // 同时更新两个地方的拒绝状态
        campaignManager.rejectCampaign(_campaignId, _reason);
        adminManager.rejectCampaign(_campaignId, _reason);
    }

    function pauseCampaign(uint256 _campaignId) external onlyAdmin {
        campaignManager.pauseCampaign(_campaignId);
    }

    function unpauseCampaign(uint256 _campaignId) external onlyAdmin {
        campaignManager.unpauseCampaign(_campaignId);
    }

    // 查询函数
    function getCampaign(uint256 _campaignId) external view returns (CampaignManager.Campaign memory) {
        return campaignManager.getCampaign(_campaignId);
    }

    // 获取活动的代币捐赠信息
    function getCampaignTokenDonations(uint256 _campaignId) external view returns (
        uint256 totalTokenDonations,
        address[] memory tokenDonors
    ) {
        return (
            donationManager.getCampaignTotalTokenDonations(_campaignId),
            donationManager.getCampaignTokenDonors(_campaignId)
        );
    }

    function isAdmin(address _addr) external view returns (bool) {
        return adminManager.isAdmin(_addr);
    }

    // 代币相关查询函数
    function getTokenBalance(address _user) external view returns (uint256) {
        return fundMeToken.balanceOf(_user);
    }

    function getTokenAllowance(address _user) external view returns (uint256) {
        return fundMeToken.allowance(_user, address(this)); // 检查授权给当前合约的额度
    }
    
    function getTokenInfo() external view returns (string memory, string memory, uint256) {
        return (fundMeToken.name(), fundMeToken.symbol(), fundMeToken.totalSupply());
    }
    
    // 获取所有合约地址
    function getContractAddresses() external view returns (
        address _adminManager,
        address _campaignManager,
        address _donationManager,
        address _certificateManager,
        address _blacklistManager,
        address _fundMeToken
    ) {
        return (
            address(adminManager),
            address(campaignManager),
            address(donationManager),
            address(certificateManager),
            address(blacklistManager),
            address(fundMeToken)
        );
    }

    // 修正黑名单相关函数

    // ===== 黑名单相关功能 =====

    // 用户举报功能
    function submitBlacklistReport(
        address _reportedUser,
        uint256 _campaignId,
        string memory _reason,
        string memory _evidence
    ) external {
        blacklistManager.submitBlacklistReport(_reportedUser, _campaignId, _reason, _evidence);
    }

    // 直接举报用户功能
    function submitUserReport(
        address _reportedUser,
        string memory _reason,
        string memory _evidence
    ) external {
        blacklistManager.submitUserReport(_reportedUser, _reason, _evidence);
    }

    // 管理员审批举报
    function approveBlacklistReport(uint256 _reportId, address _reportedUser) external onlyAdmin {
        blacklistManager.approveBlacklistReport(_reportId, _reportedUser);
    }

    function rejectBlacklistReport(uint256 _reportId, address _reportedUser) external onlyAdmin {
        blacklistManager.rejectBlacklistReport(_reportId, _reportedUser);
    }

    // 管理员直接添加黑名单
    function addToBlacklist(address _user, string memory _reason) external onlyAdmin {
        blacklistManager.addToBlacklist(_user, _reason);
    }

    // 管理员移除黑名单
    function removeFromBlacklist(address _user) external onlyAdmin {
        blacklistManager.removeFromBlacklist(_user);
    }

    // 查询黑名单状态
    function isBlacklisted(address _user) external view returns (bool) {
        return blacklistManager.isBlacklisted(_user);
    }

    // 获取用户的所有举报记录
    function getUserReports(address _user) external view returns (
        BlacklistManager.BlacklistReport[] memory
    ) {
        return blacklistManager.getUserReports(_user);
    }

    // 获取举报详情
    function getReportDetails(address _reportedUser, uint256 _reportId) external view returns (
        BlacklistManager.BlacklistReport memory
    ) {
        return blacklistManager.getReportDetails(_reportedUser, _reportId);
    }

    // 获取黑名单用户列表（修正函数名）
    function getAllBlacklistedUsers() external view returns (address[] memory) {
        return blacklistManager.getAllBlacklistedUsers();
    }

    // 获取举报统计
    function getReportStats() external view returns (
        uint256 totalReports,
        uint256 approvedReports,
        uint256 rejectedReports,
        uint256 pendingReports
    ) {
        return blacklistManager.getReportStats();
    }

    // 获取活动信息（用于举报时显示）
    function getCampaignInfoForReport(uint256 _campaignId) external view returns (
        address creator,
        string memory description,
        uint256 targetAmount,
        uint256 totalDonated,
        uint256 deadline
    ) {
        return blacklistManager.getCampaignInfo(_campaignId);
    }

    // 获取待审批举报列表（包含活动信息）
    function getPendingReportsWithCampaignInfo() external view returns (
        address[] memory reportedUsers,
        uint256[] memory reportIds,
        string[] memory reasons,
        string[] memory evidences,
        uint256[] memory campaignIds,
        string[] memory campaignDescriptions,
        uint256[] memory createdAts
    ) {
        return blacklistManager.getPendingReportsWithCampaignInfo();
    }

    // 获取基于项目的待审批举报列表
    function getPendingCampaignReports() external view returns (
        uint256[] memory campaignIds,
        uint256[] memory reportCounts,
        string[] memory campaignDescriptions,
        address[] memory campaignCreators,
        uint256[] memory latestReportTimes
    ) {
        return blacklistManager.getPendingCampaignReports();
    }

    // 获取特定项目的所有举报
    function getCampaignReports(uint256 _campaignId) external view returns (
        BlacklistManager.BlacklistReport[] memory
    ) {
        return blacklistManager.getCampaignReports(_campaignId);
    }
    
    // 获取所有黑名单项目
    function getBlacklistedCampaigns() external view returns (uint256[] memory) {
        return blacklistManager.getBlacklistedCampaigns();
    }
    
    // 检查项目是否在黑名单中
    function isCampaignBlacklisted(uint256 _campaignId) external view returns (bool) {
        return blacklistManager.isCampaignBlacklisted(_campaignId);
    }
    
    // 获取黑名单项目数量
    function getBlacklistedCampaignCount() external view returns (uint256) {
        return blacklistManager.getBlacklistedCampaignCount();
    }

    // 添加获取所有活动的代理方法
    function getAllCampaigns() external view returns (CampaignManager.Campaign[] memory) {
        return campaignManager.getAllCampaigns();
    }

    function getCampaignCount() external view returns (uint256) {
        return campaignManager.getCampaignCount();
    }
}