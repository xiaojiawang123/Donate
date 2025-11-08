// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "./AdminManager.sol";
import "./CampaignManager.sol";

contract BlacklistManager {
    AdminManager public adminManager;
    CampaignManager public campaignManager;
    
    // 黑名单相关
    mapping(address => bool) public blacklistedUsers;
    mapping(address => BlacklistReport[]) public userReports;
    address[] public blacklistedUserList;
    uint256 public nextReportId;
    
    // 项目黑名单相关
    mapping(uint256 => bool) public blacklistedCampaigns;
    uint256[] public blacklistedCampaignList;
    
    // 添加所有举报用户的列表，用于遍历待审批举报
    address[] public allReportedUsers;
    mapping(address => bool) public isReportedUser;
    
    // 基于项目ID的举报系统
    mapping(uint256 => BlacklistReport[]) public campaignReports;
    uint256[] public allReportedCampaigns;
    mapping(uint256 => bool) public isReportedCampaign;
    
    struct BlacklistReport {
        uint256 id;
        address reporter;
        address reportedUser;
        uint256 campaignId;
        string reason;
        string evidence;
        bool isApproved;
        bool isRejected;
        uint256 createdAt;
        address approvedBy;
        uint256 approvedAt;
    }
    
    // 统计信息
    uint256 public totalReports;
    uint256 public approvedReports;
    uint256 public rejectedReports;
    
    // 事件
    event BlacklistReportSubmitted(uint256 indexed reportId, address indexed reporter, address indexed reportedUser, uint256 campaignId);
    event BlacklistReportApproved(uint256 indexed reportId, address indexed approver, address indexed blacklistedUser);
    event BlacklistReportRejected(uint256 indexed reportId, address indexed rejector);
    event UserBlacklisted(address indexed user, string reason);
    event UserRemovedFromBlacklist(address indexed user);
    event CampaignBlacklisted(uint256 indexed campaignId, address indexed campaignCreator, string reason);
    event CampaignRemovedFromBlacklist(uint256 indexed campaignId);

    // 修改 onlyAdmin 修饰符
    modifier onlyAdmin() {
        // 检查调用者是否为管理员，或者调用者是否为 FundMePlatform 合约
        require(
            adminManager.isAdmin(msg.sender) || 
            adminManager.isAdmin(tx.origin), 
            "Only admin can call this function"
        );
        _;
    }
    
    constructor(
        address _adminManagerAddress,
        address _campaignManagerAddress
    ) {
        adminManager = AdminManager(_adminManagerAddress);
        campaignManager = CampaignManager(_campaignManagerAddress);
    }
    
    // ========== 黑名单管理功能 ==========
    
    // 举报项目功能（原有功能）
    function submitBlacklistReport(
        address _reportedUser,
        uint256 _campaignId,
        string memory _reason,
        string memory _evidence
    ) external {
        require(_reportedUser != address(0), "Invalid user address");
        require(_reportedUser != msg.sender, "Cannot report yourself");
        require(bytes(_reason).length > 0, "Reason cannot be empty");
        require(!blacklistedUsers[_reportedUser], "User already blacklisted");
        
        // 验证活动是否存在
        require(_campaignId < campaignManager.nextCampaignId(), "Campaign does not exist");
        
        uint256 reportId = nextReportId++;
        
        // 项目举报：只存储到项目举报列表，不存储到用户举报列表
        campaignReports[_campaignId].push(BlacklistReport({
            id: reportId,
            reporter: msg.sender,
            reportedUser: _reportedUser,
            campaignId: _campaignId,
            reason: _reason,
            evidence: _evidence,
            isApproved: false,
            isRejected: false,
            createdAt: block.timestamp,
            approvedBy: address(0),
            approvedAt: 0
        }));
        
        // 如果是第一次举报这个项目，添加到allReportedCampaigns列表
        if (!isReportedCampaign[_campaignId]) {
            allReportedCampaigns.push(_campaignId);
            isReportedCampaign[_campaignId] = true;
        }
        
        totalReports++;
        emit BlacklistReportSubmitted(reportId, msg.sender, _reportedUser, _campaignId);
    }
    
    // 直接举报用户功能（新增）
    function submitUserReport(
        address _reportedUser,
        string memory _reason,
        string memory _evidence
    ) external {
        require(_reportedUser != address(0), "Invalid user address");
        require(_reportedUser != msg.sender, "Cannot report yourself");
        require(bytes(_reason).length > 0, "Reason cannot be empty");
        require(!blacklistedUsers[_reportedUser], "User already blacklisted");
        
        uint256 reportId = nextReportId++;
        
        // 使用 campaignId = 0 表示直接举报用户，不涉及特定项目
        userReports[_reportedUser].push(BlacklistReport({
            id: reportId,
            reporter: msg.sender,
            reportedUser: _reportedUser,
            campaignId: 0, // 0 表示直接举报用户
            reason: _reason,
            evidence: _evidence,
            isApproved: false,
            isRejected: false,
            createdAt: block.timestamp,
            approvedBy: address(0),
            approvedAt: 0
        }));
        
        // 如果是第一次举报这个用户，添加到allReportedUsers列表
        if (!isReportedUser[_reportedUser]) {
            allReportedUsers.push(_reportedUser);
            isReportedUser[_reportedUser] = true;
        }
        
        totalReports++;
        emit BlacklistReportSubmitted(reportId, msg.sender, _reportedUser, 0);
    }
    
    // 管理员审批举报
    function approveBlacklistReport(uint256 _reportId, address _reportedUser) external onlyAdmin {
        bool found = false;
        bool isCampaignReport = false;
        uint256 campaignId = 0;
        
        // 首先在用户举报中查找
        BlacklistReport[] storage userReportList = userReports[_reportedUser];
        for (uint256 i = 0; i < userReportList.length; i++) {
            if (userReportList[i].id == _reportId) {
                require(!userReportList[i].isApproved, "Report already approved");
                require(!userReportList[i].isRejected, "Report already rejected");
                
                userReportList[i].isApproved = true;
                userReportList[i].approvedBy = msg.sender;
                userReportList[i].approvedAt = block.timestamp;
                
                // 这是用户举报，拉黑用户
                blacklistedUsers[_reportedUser] = true;
                blacklistedUserList.push(_reportedUser);
                
                // 当用户被拉黑时，同时拉黑该用户创建的所有项目
                _blacklistUserCampaigns(_reportedUser);
                
                found = true;
                approvedReports++;
                break;
            }
        }
        
        // 如果没找到，在项目举报中查找
        if (!found) {
            for (uint256 campaignIndex = 0; campaignIndex < allReportedCampaigns.length; campaignIndex++) {
                campaignId = allReportedCampaigns[campaignIndex];
                BlacklistReport[] storage campaignReportList = campaignReports[campaignId];
                
                for (uint256 i = 0; i < campaignReportList.length; i++) {
                    if (campaignReportList[i].id == _reportId && campaignReportList[i].reportedUser == _reportedUser) {
                        require(!campaignReportList[i].isApproved, "Report already approved");
                        require(!campaignReportList[i].isRejected, "Report already rejected");
                        
                        campaignReportList[i].isApproved = true;
                        campaignReportList[i].approvedBy = msg.sender;
                        campaignReportList[i].approvedAt = block.timestamp;
                        
                        // 这是项目举报，只拉黑项目本身，不拉黑用户
                        blacklistedCampaigns[campaignId] = true;
                        blacklistedCampaignList.push(campaignId);
                        
                        found = true;
                        isCampaignReport = true;
                        approvedReports++;
                        break;
                    }
                }
                if (found) break;
            }
        }
        
        require(found, "Report not found");
        emit BlacklistReportApproved(_reportId, msg.sender, _reportedUser);
        
        // 根据举报类型触发相应的事件
        if (isCampaignReport) {
            // 项目举报：只触发项目黑名单事件
            emit CampaignBlacklisted(campaignId, _reportedUser, "Project report approved by admin");
        } else {
            // 用户举报：只触发用户黑名单事件
            emit UserBlacklisted(_reportedUser, "User report approved by admin");
        }
    }
    
    // 管理员拒绝举报
    function rejectBlacklistReport(uint256 _reportId, address _reportedUser) external onlyAdmin {
        bool found = false;
        
        // 首先在用户举报中查找
        BlacklistReport[] storage userReportList = userReports[_reportedUser];
        for (uint256 i = 0; i < userReportList.length; i++) {
            if (userReportList[i].id == _reportId) {
                require(!userReportList[i].isApproved, "Report already approved");
                require(!userReportList[i].isRejected, "Report already rejected");
                
                userReportList[i].isRejected = true;
                userReportList[i].approvedBy = msg.sender;
                userReportList[i].approvedAt = block.timestamp;
                
                found = true;
                rejectedReports++;
                break;
            }
        }
        
        // 如果没找到，在项目举报中查找
        if (!found) {
            for (uint256 campaignIndex = 0; campaignIndex < allReportedCampaigns.length; campaignIndex++) {
                uint256 campaignId = allReportedCampaigns[campaignIndex];
                BlacklistReport[] storage campaignReportList = campaignReports[campaignId];
                
                for (uint256 i = 0; i < campaignReportList.length; i++) {
                    if (campaignReportList[i].id == _reportId && campaignReportList[i].reportedUser == _reportedUser) {
                        require(!campaignReportList[i].isApproved, "Report already approved");
                        require(!campaignReportList[i].isRejected, "Report already rejected");
                        
                        campaignReportList[i].isRejected = true;
                        campaignReportList[i].approvedBy = msg.sender;
                        campaignReportList[i].approvedAt = block.timestamp;
                        
                        found = true;
                        rejectedReports++;
                        break;
                    }
                }
                if (found) break;
            }
        }
        
        require(found, "Report not found");
        emit BlacklistReportRejected(_reportId, msg.sender);
    }
    
    // 管理员直接添加黑名单
    function addToBlacklist(address _user, string memory _reason) external onlyAdmin {
        require(_user != address(0), "Invalid user address");
        require(!blacklistedUsers[_user], "User already blacklisted");
        
        blacklistedUsers[_user] = true;
        blacklistedUserList.push(_user);
        emit UserBlacklisted(_user, _reason);
    }
    
    // 管理员移除黑名单
    function removeFromBlacklist(address _user) external onlyAdmin {
        require(blacklistedUsers[_user], "User not blacklisted");
        
        blacklistedUsers[_user] = false;
        
        for (uint256 i = 0; i < blacklistedUserList.length; i++) {
            if (blacklistedUserList[i] == _user) {
                blacklistedUserList[i] = blacklistedUserList[blacklistedUserList.length - 1];
                blacklistedUserList.pop();
                break;
            }
        }
        
        emit UserRemovedFromBlacklist(_user);
    }
    
    // 管理员移除项目黑名单
    function removeCampaignFromBlacklist(uint256 _campaignId) external onlyAdmin {
        require(blacklistedCampaigns[_campaignId], "Campaign not blacklisted");
        
        blacklistedCampaigns[_campaignId] = false;
        
        // 从黑名单列表中移除
        for (uint256 i = 0; i < blacklistedCampaignList.length; i++) {
            if (blacklistedCampaignList[i] == _campaignId) {
                blacklistedCampaignList[i] = blacklistedCampaignList[blacklistedCampaignList.length - 1];
                blacklistedCampaignList.pop();
                break;
            }
        }
        
        emit CampaignRemovedFromBlacklist(_campaignId);
    }
    
    // ========== 查询功能 ==========
    
    // 检查用户是否在黑名单中
    function isBlacklisted(address _user) external view returns (bool) {
        return blacklistedUsers[_user];
    }
    
    // 获取用户的所有举报记录
    function getUserReports(address _user) external view returns (BlacklistReport[] memory) {
        return userReports[_user];
    }
    
    // 获取举报详情
    function getReportDetails(address _reportedUser, uint256 _reportId) external view returns (BlacklistReport memory) {
        BlacklistReport[] storage reports = userReports[_reportedUser];
        
        for (uint256 i = 0; i < reports.length; i++) {
            if (reports[i].id == _reportId) {
                return reports[i];
            }
        }
        
        revert("Report not found");
    }
    
    // 获取所有黑名单用户
    function getAllBlacklistedUsers() external view returns (address[] memory) {
        return blacklistedUserList;
    }
    
    // 获取举报统计
    function getReportStats() external view returns (
        uint256 _totalReports,
        uint256 _approvedReports,
        uint256 _rejectedReports,
        uint256 _pendingReports
    ) {
        uint256 pendingReports = totalReports - approvedReports - rejectedReports;
        return (totalReports, approvedReports, rejectedReports, pendingReports);
    }
    
    // 获取活动信息（用于举报时显示）
    function getCampaignInfo(uint256 _campaignId) external view returns (
        address creator,
        string memory description,
        uint256 targetAmount,
        uint256 totalDonated,
        uint256 deadline
    ) {
        CampaignManager.Campaign memory campaign = campaignManager.getCampaign(_campaignId);
        return (
            campaign.creator,
            campaign.description,
            campaign.targetAmount,
            campaign.totalDonated,
            campaign.deadline
        );
    }
    
    // 获取待审批的举报列表（包含活动信息）
    function getPendingReportsWithCampaignInfo() external view returns (
        address[] memory reportedUsers,
        uint256[] memory reportIds,
        string[] memory reasons,
        string[] memory evidences,
        uint256[] memory campaignIds,
        string[] memory campaignDescriptions,
        uint256[] memory createdAts
    ) {
        // 先计算待审批举报数量 - 从项目举报中计算
        uint256 pendingCount = 0;
        for (uint256 i = 0; i < allReportedCampaigns.length; i++) {
            uint256 campaignId = allReportedCampaigns[i];
            BlacklistReport[] storage reports = campaignReports[campaignId];
            for (uint256 j = 0; j < reports.length; j++) {
                if (!reports[j].isApproved && !reports[j].isRejected) {
                    pendingCount++;
                }
            }
        }
        
        // 创建返回数组
        reportedUsers = new address[](pendingCount);
        reportIds = new uint256[](pendingCount);
        reasons = new string[](pendingCount);
        evidences = new string[](pendingCount);
        campaignIds = new uint256[](pendingCount);
        campaignDescriptions = new string[](pendingCount);
        createdAts = new uint256[](pendingCount);
        
        uint256 index = 0;
        for (uint256 i = 0; i < allReportedCampaigns.length; i++) {
            uint256 campaignId = allReportedCampaigns[i];
            BlacklistReport[] storage reports = campaignReports[campaignId];
            for (uint256 j = 0; j < reports.length; j++) {
                if (!reports[j].isApproved && !reports[j].isRejected) {
                    reportedUsers[index] = reports[j].reportedUser;
                    reportIds[index] = reports[j].id;
                    reasons[index] = reports[j].reason;
                    evidences[index] = reports[j].evidence;
                    campaignIds[index] = reports[j].campaignId;
                    
                    // 获取活动描述
                    CampaignManager.Campaign memory campaign = campaignManager.getCampaign(reports[j].campaignId);
                    campaignDescriptions[index] = campaign.description;
                    createdAts[index] = reports[j].createdAt;
                    index++;
                }
            }
        }
        
        return (reportedUsers, reportIds, reasons, evidences, campaignIds, campaignDescriptions, createdAts);
    }
    
    // 获取基于项目的待审批举报列表
    function getPendingCampaignReports() external view returns (
        uint256[] memory campaignIds,
        uint256[] memory reportCounts,
        string[] memory campaignDescriptions,
        address[] memory campaignCreators,
        uint256[] memory latestReportTimes
    ) {
        // 先计算有待审批举报的项目数量
        uint256 pendingCampaignCount = 0;
        for (uint256 i = 0; i < allReportedCampaigns.length; i++) {
            uint256 campaignId = allReportedCampaigns[i];
            BlacklistReport[] storage reports = campaignReports[campaignId];
            bool hasPending = false;
            for (uint256 j = 0; j < reports.length; j++) {
                if (!reports[j].isApproved && !reports[j].isRejected) {
                    hasPending = true;
                    break;
                }
            }
            if (hasPending) {
                pendingCampaignCount++;
            }
        }
        
        // 创建返回数组
        campaignIds = new uint256[](pendingCampaignCount);
        reportCounts = new uint256[](pendingCampaignCount);
        campaignDescriptions = new string[](pendingCampaignCount);
        campaignCreators = new address[](pendingCampaignCount);
        latestReportTimes = new uint256[](pendingCampaignCount);
        
        uint256 index = 0;
        for (uint256 i = 0; i < allReportedCampaigns.length; i++) {
            uint256 campaignId = allReportedCampaigns[i];
            BlacklistReport[] storage reports = campaignReports[campaignId];
            
            // 检查是否有待审批的举报
            uint256 pendingCount = 0;
            uint256 latestTime = 0;
            for (uint256 j = 0; j < reports.length; j++) {
                if (!reports[j].isApproved && !reports[j].isRejected) {
                    pendingCount++;
                    if (reports[j].createdAt > latestTime) {
                        latestTime = reports[j].createdAt;
                    }
                }
            }
            
            if (pendingCount > 0) {
                campaignIds[index] = campaignId;
                reportCounts[index] = pendingCount;
                latestReportTimes[index] = latestTime;
                
                // 获取项目信息
                CampaignManager.Campaign memory campaign = campaignManager.getCampaign(campaignId);
                campaignDescriptions[index] = campaign.description;
                campaignCreators[index] = campaign.creator;
                index++;
            }
        }
    }

    // 获取特定项目的所有举报
    function getCampaignReports(uint256 _campaignId) external view returns (BlacklistReport[] memory) {
        return campaignReports[_campaignId];
    }
    
    // 获取所有黑名单项目
    function getBlacklistedCampaigns() external view returns (uint256[] memory) {
        return blacklistedCampaignList;
    }
    
    // 检查项目是否在黑名单中
    function isCampaignBlacklisted(uint256 _campaignId) external view returns (bool) {
        return blacklistedCampaigns[_campaignId];
    }
    
    // 获取黑名单项目数量
    function getBlacklistedCampaignCount() external view returns (uint256) {
        return blacklistedCampaignList.length;
    }
    
    // 内部函数：拉黑用户创建的所有项目
    function _blacklistUserCampaigns(address _user) internal {
        // 使用简单的方法：遍历所有项目，找到该用户创建的项目
        try campaignManager.getCampaignCount() returns (uint256 campaignCount) {
            for (uint256 i = 0; i < campaignCount; i++) {
                try campaignManager.getCampaign(i) returns (CampaignManager.Campaign memory campaign) {
                    if (campaign.creator == _user && !blacklistedCampaigns[i]) {
                        blacklistedCampaigns[i] = true;
                        blacklistedCampaignList.push(i);
                        
                        // 触发项目黑名单事件
                        emit CampaignBlacklisted(i, _user, "User blacklisted, auto-blacklist campaigns");
                    }
                } catch {
                    // 如果单个项目获取失败，跳过
                    continue;
                }
            }
        } catch {
            // 如果无法获取项目数量，静默失败
            // 用户仍然会被拉黑，只是项目不会被自动拉黑
        }
    }
}
