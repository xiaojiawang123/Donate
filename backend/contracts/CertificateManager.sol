// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC721/extensions/ERC721URIStorage.sol";
import "./AdminManager.sol";

contract CertificateManager is ERC721URIStorage {
    AdminManager public adminManager;
    address public platform; // 添加平台地址
    
    // 用简单的 uint256 替换 Counters
    uint256 private _tokenIds;
    uint256 private _certificateIds;
    
    // ===== 数字证书相关结构 =====
    struct Certificate {
        uint256 id;
        string title;
        string description;
        string icon;
        string rarity; // "common", "rare", "epic", "legendary"
        bool isActive;
        uint256 createdAt;
    }
    
    struct CertificateCondition {
        string conditionType; // "projects_created", "donations_made", "donation_amount", etc.
        uint256 target;
        string description;
    }
    
    struct UserCertificate {
        uint256 certificateId;
        uint256 tokenId;
        bool isClaimed;
        uint256 claimedAt;
        uint256[] progress; // 对应条件的完成进度
    }
    
    // 证书存储
    mapping(uint256 => Certificate) public certificates;
    mapping(uint256 => CertificateCondition[]) public certificateConditions;
    mapping(address => UserCertificate[]) public userCertificates;
    mapping(address => mapping(uint256 => bool)) public hasCertificate; // user => certificateId => has
    
    // 用户统计数据（用于检查证书条件）
    mapping(address => uint256) public userProjectCount;
    mapping(address => uint256) public userDonationCount;
    mapping(address => uint256) public userTotalDonated;
    mapping(address => uint256) public userProjectsSupported;
    
    // 证书相关事件
    event CertificateCreated(uint256 indexed id, string title, string rarity);
    event CertificateMinted(uint256 indexed certificateId, address indexed user, uint256 tokenId);
    event UserStatsUpdated(address indexed user, uint256 projectCount, uint256 donationCount, uint256 totalDonated);
    event NFTMetadataUpdated(uint256 indexed tokenId, string newMetadataCID);
    event BatchNFTMetadataUpdated(uint256[] tokenIds, string[] newMetadataCIDs);
    
    // 修改 onlyAdmin 修饰符，允许 FundMePlatform 和 DonationManager 调用
    modifier onlyAdmin() {
        require(
            adminManager.isAdmin(msg.sender) || 
            adminManager.isAdmin(tx.origin) ||
            msg.sender == platform, // 允许平台调用
            "Only admin can call this function"
        );
        _;
    }
    
    constructor(address _adminManagerAddress) ERC721("AchievementCertificate", "ACERT") {
        adminManager = AdminManager(_adminManagerAddress);
    }
    
    // 设置平台地址（只有管理员可以调用）
    function setPlatform(address _platform) external onlyAdmin {
        require(platform == address(0), "Platform already set");
        platform = _platform;
    }
    
    // ========== 数字证书管理功能 ==========
    
    // 管理员创建证书
    function createCertificate(
        string memory _title,
        string memory _description,
        string memory _icon,
        string memory _rarity,
        string[] memory _conditionTypes,
        uint256[] memory _targets,
        string[] memory _descriptions
    ) external onlyAdmin {
        require(bytes(_title).length > 0, "Title cannot be empty");
        require(bytes(_rarity).length > 0, "Rarity cannot be empty");
        require(_conditionTypes.length == _targets.length, "Arrays length mismatch");
        require(_conditionTypes.length == _descriptions.length, "Arrays length mismatch");
        
        uint256 certificateId = _certificateIds++;
        
        certificates[certificateId] = Certificate({
            id: certificateId,
            title: _title,
            description: _description,
            icon: _icon,
            rarity: _rarity,
            isActive: true,
            createdAt: block.timestamp
        });
        
        // 添加条件
        for (uint256 i = 0; i < _conditionTypes.length; i++) {
            certificateConditions[certificateId].push(CertificateCondition({
                conditionType: _conditionTypes[i],
                target: _targets[i],
                description: _descriptions[i]
            }));
        }
        
        emit CertificateCreated(certificateId, _title, _rarity);
    }
    
    // 更新证书状态
    function updateCertificateStatus(uint256 _certificateId, bool _isActive) external onlyAdmin {
        require(certificates[_certificateId].id == _certificateId, "Certificate not found");
        certificates[_certificateId].isActive = _isActive;
    }
    
    // 获取所有证书信息
    function getAllCertificates() external view returns (
        uint256[] memory ids,
        string[] memory titles,
        string[] memory descriptions,
        string[] memory icons,
        string[] memory rarities,
        bool[] memory isActives,
        uint256[] memory createdAts
    ) {
        uint256 totalCertificates = _certificateIds;
        
        // 初始化返回数组
        ids = new uint256[](totalCertificates);
        titles = new string[](totalCertificates);
        descriptions = new string[](totalCertificates);
        icons = new string[](totalCertificates);
        rarities = new string[](totalCertificates);
        isActives = new bool[](totalCertificates);
        createdAts = new uint256[](totalCertificates);
        
        // 填充数组
        for (uint256 i = 0; i < totalCertificates; i++) {
            Certificate storage cert = certificates[i];
            ids[i] = cert.id;
            titles[i] = cert.title;
            descriptions[i] = cert.description;
            icons[i] = cert.icon;
            rarities[i] = cert.rarity;
            isActives[i] = cert.isActive;
            createdAts[i] = cert.createdAt;
        }
    }
    
    // 检查用户是否满足证书条件
    function checkCertificateEligibility(address _user, uint256 _certificateId) public view returns (bool eligible, uint256[] memory progress) {
        require(certificates[_certificateId].id == _certificateId, "Certificate not found");
        require(certificates[_certificateId].isActive, "Certificate not active");
        
        CertificateCondition[] storage conditions = certificateConditions[_certificateId];
        progress = new uint256[](conditions.length);
        eligible = true; 

        for (uint256 i = 0; i < conditions.length; i++) {
            string memory conditionType = conditions[i].conditionType;
            uint256 target = conditions[i].target;
            uint256 current = 0;
            
            if (keccak256(bytes(conditionType)) == keccak256(bytes("projects_created"))) {
                current = userProjectCount[_user];
            } else if (keccak256(bytes(conditionType)) == keccak256(bytes("donations_made"))) {
                current = userDonationCount[_user];
            } else if (keccak256(bytes(conditionType)) == keccak256(bytes("donation_amount")) || 
                       keccak256(bytes(conditionType)) == keccak256(bytes("total_donated"))) {
                current = userTotalDonated[_user];
            } else if (keccak256(bytes(conditionType)) == keccak256(bytes("projects_supported"))) {
                current = userProjectsSupported[_user];
            }
            
            progress[i] = current;
            if (current < target) {
                eligible = false;
            }
        }
    }
    
    // 删除 mintCertificateForUser 函数，修改 mintCertificate 函数
    function mintCertificate(uint256 _certificateId) external {
        address user = tx.origin; // 使用 tx.origin 获取用户地址
        
        require(!hasCertificate[user][_certificateId], "Already has this certificate");
        
        (bool eligible, uint256[] memory progress) = checkCertificateEligibility(user, _certificateId);
        require(eligible, "Conditions not met");
        
        // 铸造 NFT
        uint256 newTokenId = ++_tokenIds;
        
        // 生成证书元数据URI
        string memory tokenURI = _generateCertificateMetadata(_certificateId, user);
        
        _mint(user, newTokenId);
        _setTokenURI(newTokenId, tokenURI);
        
        // 记录用户证书
        userCertificates[user].push(UserCertificate({
            certificateId: _certificateId,
            tokenId: newTokenId,
            isClaimed: true,
            claimedAt: block.timestamp,
            progress: progress
        }));
        
        hasCertificate[user][_certificateId] = true;
        
        emit CertificateMinted(_certificateId, user, newTokenId);
    }
    
    // ========== 用户统计更新功能 ==========
    
    // 更新用户项目创建数量
    function updateUserProjectCount(address _user) external {
        userProjectCount[_user]++;
        emit UserStatsUpdated(_user, userProjectCount[_user], userDonationCount[_user], userTotalDonated[_user]);
    }
    
    // 更新用户捐赠统计
    function updateUserDonationStats(address _user, uint256 _amount) external {
        userDonationCount[_user]++;
        userTotalDonated[_user] += _amount;
        emit UserStatsUpdated(_user, userProjectCount[_user], userDonationCount[_user], userTotalDonated[_user]);
    }
    
    // 更新用户支持项目数量
    function updateUserProjectsSupported(address _user) external {
        userProjectsSupported[_user]++;
        emit UserStatsUpdated(_user, userProjectCount[_user], userDonationCount[_user], userTotalDonated[_user]);
    }
    
    // ========== 查询功能 ==========
    
    // 获取用户所有证书
    function getUserCertificates(address _user) external view returns (UserCertificate[] memory) {
        return userCertificates[_user];
    }
    
    // 获取证书条件
    function getCertificateConditions(uint256 _certificateId) external view returns (CertificateCondition[] memory) {
        return certificateConditions[_certificateId];
    }
    
    // 获取用户统计数据
    function getUserStats(address _user) external view returns (
        uint256 projectCount,
        uint256 donationCount,
        uint256 totalDonated,
        uint256 projectsSupported
    ) {
        return (
            userProjectCount[_user],
            userDonationCount[_user],
            userTotalDonated[_user],
            userProjectsSupported[_user]
        );
    }
    
    // 检查用户是否拥有特定证书
    function userHasCertificate(address _user, uint256 _certificateId) external view returns (bool) {
        return hasCertificate[_user][_certificateId];
    }
    
    // 获取证书总数
    function getCertificateCount() external view returns (uint256) {
        return _certificateIds;
    }
    
    // ========== NFT元数据管理功能 ==========

    // 更新NFT元数据URI（任何人都可以调用，用于后台服务更新）
    function updateNFTMetadata(uint256 _tokenId, string memory _newMetadataCID) external {
        require(ownerOf(_tokenId) != address(0), "Token does not exist");
        require(bytes(_newMetadataCID).length > 0, "Metadata CID cannot be empty");
        
        _setTokenURI(_tokenId, _newMetadataCID);
        
        emit NFTMetadataUpdated(_tokenId, _newMetadataCID);
    }

    // 批量更新NFT元数据URI
    function batchUpdateNFTMetadata(
        uint256[] memory _tokenIdArray, 
        string[] memory _newMetadataCIDs
    ) external {
        require(_tokenIdArray.length == _newMetadataCIDs.length, "Arrays length mismatch");
        
        for (uint256 i = 0; i < _tokenIdArray.length; i++) {
            require(ownerOf(_tokenIdArray[i]) != address(0), "Token does not exist");
            require(bytes(_newMetadataCIDs[i]).length > 0, "Metadata CID cannot be empty");
            
            _setTokenURI(_tokenIdArray[i], _newMetadataCIDs[i]);
        }
        
        emit BatchNFTMetadataUpdated(_tokenIdArray, _newMetadataCIDs);
    }

    // 添加回 getCertificateWithConditions 函数
    function getCertificateWithConditions(uint256 _certificateId) external view returns (
        uint256 id,
        string memory title,
        string memory description,
        string memory icon,
        string memory rarity,
        bool isActive,
        uint256 createdAt,
        string[] memory conditionTypes,
        uint256[] memory targets,
        string[] memory descriptions
    ) {
        require(certificates[_certificateId].id == _certificateId, "Certificate not found");
        
        Certificate storage cert = certificates[_certificateId];
        CertificateCondition[] storage conditions = certificateConditions[_certificateId];
        
        id = cert.id;
        title = cert.title;
        description = cert.description;
        icon = cert.icon;
        rarity = cert.rarity;
        isActive = cert.isActive;
        createdAt = cert.createdAt;
        
        // 获取条件信息
        uint256 conditionCount = conditions.length;
        conditionTypes = new string[](conditionCount);
        targets = new uint256[](conditionCount);
        descriptions = new string[](conditionCount);
        
        for (uint256 i = 0; i < conditionCount; i++) {
            conditionTypes[i] = conditions[i].conditionType;
            targets[i] = conditions[i].target;
            descriptions[i] = conditions[i].description;
        }
    }
    
    // ========== 内部函数 ==========
    
    function _baseURI() internal pure override returns (string memory) {
        return "https://plum-tough-magpie-802.mypinata.cloud/ipfs/";
    }
    
    function _generateCertificateMetadata(uint256 _certificateId, address _user) internal pure returns (string memory) {
        return string(abi.encodePacked(
            "ipfs://",
            _generateMetadataHash(_certificateId, _user)
        ));
    }
    
    function _generateMetadataHash(uint256 _certificateId, address _user) internal pure returns (string memory) {
        return string(abi.encodePacked(
            "Qm",
            _uint2str(_certificateId),
            _address2str(_user)
        ));
    }
    
    function _uint2str(uint256 _i) internal pure returns (string memory) {
        if (_i == 0) return "0";
        uint256 j = _i;
        uint256 length;
        while (j != 0) {
            length++;
            j /= 10;
        }
        bytes memory bstr = new bytes(length);
        uint256 k = length;
        while (_i != 0) {
            k -= 1;
            uint8 temp = (48 + uint8(_i - _i / 10 * 10));
            bytes1 b1 = bytes1(temp);
            bstr[k] = b1;
            _i /= 10;
        }
        return string(bstr);
    }
    
    function _address2str(address _addr) internal pure returns (string memory) {
        bytes memory b = new bytes(20);
        for (uint256 i = 0; i < 20; i++) {
            b[i] = bytes1(uint8(uint256(uint160(_addr)) / (2**(8*(19 - i)))));
        }
        return string(b);
    }
}
