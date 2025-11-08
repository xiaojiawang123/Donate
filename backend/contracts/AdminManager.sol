// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract AdminManager {
    address public owner;
    mapping(address => bool) public admins;
    mapping(uint256 => bool) public approved; // campaignId => approved
    mapping(uint256 => bool) public rejected; // campaignId => rejected

    event CampaignApproved(uint256 indexed id, address approver);
    event CampaignRejected(uint256 indexed id, address rejector, string reason);

    modifier onlyOwner() {
        require(msg.sender == owner, "Only owner");
        _;
    }

    modifier onlyAdmin() {
        require(
            admins[msg.sender] || msg.sender == owner ||
            admins[tx.origin] || tx.origin == owner, 
            "Only admin"
        );
        _;
    }
    
    constructor() {
        owner = msg.sender;
        admins[msg.sender] = true;
    }

    function setAdmin(address _addr, bool _isAdmin) external onlyOwner {
        admins[_addr] = _isAdmin;
    }

    function isAdmin(address _addr) external view returns (bool) {
        return admins[_addr] || _addr == owner;
    }

    function approveCampaign(uint256 _campaignId) external onlyAdmin {
        require(!approved[_campaignId], "Already approved");
        require(!rejected[_campaignId], "Already rejected");
        approved[_campaignId] = true;
        emit CampaignApproved(_campaignId, msg.sender);
    }

    function rejectCampaign(uint256 _campaignId, string memory _reason) external onlyAdmin {
        require(!approved[_campaignId], "Already approved");
        require(!rejected[_campaignId], "Already rejected");
        rejected[_campaignId] = true;
        emit CampaignRejected(_campaignId, msg.sender, _reason);
    }
}