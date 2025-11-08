// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "./AdminManager.sol";

contract CampaignManager {
    AdminManager public adminManager;
    
    struct Campaign {
        uint256 id;
        address creator; // 移除 payable
        string description;
        string nftFrameworkCID;
        uint256 targetAmount;
        uint256 totalDonated;
        uint256 deadline;
        bool withdrawn;
        bool refunded;
        bool paused;
        bool approved;
        bool rejected; // 添加这个字段
        string rejectionReason;
        uint256 createdAt;
    }

    mapping(uint256 => Campaign) public campaigns;
    uint256 public nextCampaignId;

    event CampaignCreated(uint256 indexed id, address creator, string description, uint256 targetAmount, uint256 deadline);
    event CampaignWithdrawn(uint256 indexed id);
    event CampaignRefunded(uint256 indexed id);
    event CampaignApproved(uint256 indexed id, address approver);
    event CampaignRejected(uint256 indexed id, address rejecter, string reason);

    modifier onlyAdmin() {
        require(
            adminManager.isAdmin(msg.sender) || 
            adminManager.isAdmin(tx.origin), 
            "Only admin can call this function"
        );
        _;
    }

    constructor(address _adminManagerAddress) {
        adminManager = AdminManager(_adminManagerAddress);
    }

    function createCampaign(
        address _creator,
        string memory _description, 
        uint256 _targetAmount, 
        uint256 _durationInDays,
        string memory _nftFrameworkCID
    ) external {
        require(_targetAmount > 0, "The target amount must be greater than 0");
        require(_durationInDays > 0, "The deadline must be greater than 0");
        require(bytes(_nftFrameworkCID).length > 0, "NFT framework CID cannot be empty");

        uint256 campaignId = nextCampaignId++;
        campaigns[campaignId] = Campaign({
            id: campaignId,
            creator: _creator, // 移除 payable
            description: _description,
            nftFrameworkCID: _nftFrameworkCID,
            targetAmount: _targetAmount,
            totalDonated: 0,
            deadline: block.timestamp + (_durationInDays * 1 days),
            withdrawn: false,
            refunded: false,
            paused: false,
            approved: false,
            rejected: false, // 添加这个字段的初始化
            rejectionReason: "",
            createdAt: block.timestamp
        });

        emit CampaignCreated(campaignId, _creator, _description, _targetAmount, block.timestamp + (_durationInDays * 1 days));
    }

    function getCampaign(uint256 _campaignId) external view returns (Campaign memory) {
        return campaigns[_campaignId];
    }

    function getCampaignNFTFrameworkCID(uint256 _campaignId) external view returns (string memory) {
        return campaigns[_campaignId].nftFrameworkCID;
    }

    function updateCampaignDonation(uint256 _campaignId, uint256 _amount) external {
        campaigns[_campaignId].totalDonated += _amount;
    }

    // 新增：标记活动为已提现
    function markCampaignWithdrawn(uint256 _campaignId) external {
        require(campaigns[_campaignId].creator != address(0), "Campaign not found");
        campaigns[_campaignId].withdrawn = true;
        emit CampaignWithdrawn(_campaignId);
    }

    // 新增：标记活动为已退款
    function markCampaignRefunded(uint256 _campaignId) external {
        require(campaigns[_campaignId].creator != address(0), "Campaign not found");
        campaigns[_campaignId].refunded = true;
        emit CampaignRefunded(_campaignId);
    }

    // 新增：暂停/取消暂停活动
    function pauseCampaign(uint256 _campaignId) external onlyAdmin {
        require(campaigns[_campaignId].creator != address(0), "Campaign not found");
        campaigns[_campaignId].paused = true;
    }

    function unpauseCampaign(uint256 _campaignId) external onlyAdmin {
        require(campaigns[_campaignId].creator != address(0), "Campaign not found");
        campaigns[_campaignId].paused = false;
    }

    // 添加审批相关的方法
    function approveCampaign(uint256 _campaignId) external {
        require(
            adminManager.isAdmin(msg.sender) || 
            adminManager.isAdmin(tx.origin), 
            "Only admin can call this function"
        );
        require(!campaigns[_campaignId].approved, "Already approved");
        require(!campaigns[_campaignId].rejected, "Already rejected");
        
        campaigns[_campaignId].approved = true;
        emit CampaignApproved(_campaignId, msg.sender);
    }

    function rejectCampaign(uint256 _campaignId, string memory _reason) external {
        require(
            adminManager.isAdmin(msg.sender) || 
            adminManager.isAdmin(tx.origin), 
            "Only admin can call this function"
        );
        require(!campaigns[_campaignId].approved, "Already approved");
        require(!campaigns[_campaignId].rejected, "Already rejected");
        
        campaigns[_campaignId].rejected = true; // 添加这行
        campaigns[_campaignId].rejectionReason = _reason;
        emit CampaignRejected(_campaignId, msg.sender, _reason);
    }

    // 添加获取所有活动的方法
    function getAllCampaigns() external view returns (Campaign[] memory) {
        Campaign[] memory allCampaigns = new Campaign[](nextCampaignId);
        for (uint256 i = 0; i < nextCampaignId; i++) {
            allCampaigns[i] = campaigns[i];
        }
        return allCampaigns;
    }

    // 添加获取活动数量的方法
    function getCampaignCount() external view returns (uint256) {
        return nextCampaignId;
    }
}