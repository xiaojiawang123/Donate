// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title FundMeToken
 * @dev 简单的ERC20代币合约，用户可自由铸造
 */
contract FundMeToken {
    // 1. 代币的名字
    string public name;
    
    // 2. 代币的简称
    string public symbol;
    
    // 3. 代币的总供应量（动态变化）
    uint256 public totalSupply;
    
    // 4. owner地址
    address public owner;
    
    // 5. balance address => uint256
    mapping(address => uint256) public balanceOf;
    
    // 授权映射
    mapping(address => mapping(address => uint256)) public allowance;
    
    // 事件
    event Transfer(address indexed from, address indexed to, uint256 value);
    event Approval(address indexed owner, address indexed spender, uint256 value);
    event Minted(address indexed to, uint256 amount);
    
    constructor(
        string memory _name,
        string memory _symbol
    ) {
        name = _name;
        symbol = _symbol;
        owner = msg.sender;
        totalSupply = 0; // 初始供应量为0，用户自己铸造
    }
    
    // 转账函数
    function transfer(address to, uint256 amount) public returns (bool) {
        require(balanceOf[msg.sender] >= amount, "Insufficient balance");
        require(to != address(0), "Cannot transfer to zero address");
        
        balanceOf[msg.sender] -= amount;
        balanceOf[to] += amount;
        
        emit Transfer(msg.sender, to, amount);
        return true;
    }
    
    // 授权函数
    function approve(address spender, uint256 amount) public returns (bool) {
        allowance[msg.sender][spender] = amount;
        emit Approval(msg.sender, spender, amount);
        return true;
    }
    
    // 授权转账函数
    function transferFrom(address from, address to, uint256 amount) public returns (bool) {
        require(balanceOf[from] >= amount, "Insufficient balance");
        require(allowance[from][msg.sender] >= amount, "Insufficient allowance");
        require(to != address(0), "Cannot transfer to zero address");
        
        balanceOf[from] -= amount;
        balanceOf[to] += amount;
        allowance[from][msg.sender] -= amount;
        
        emit Transfer(from, to, amount);
        return true;
    }
    
    // 铸造函数 - 任何人都可以铸造，数量自己定义
    function mint(uint256 amount) public {
        require(amount > 0, "Amount must be greater than 0");
        
        balanceOf[msg.sender] += amount;
        totalSupply += amount;
        
        emit Minted(msg.sender, amount);
        emit Transfer(address(0), msg.sender, amount);
    }
    
    // 销毁函数
    function burn(uint256 amount) public {
        require(balanceOf[msg.sender] >= amount, "Insufficient balance");
        require(amount > 0, "Amount must be greater than 0");        
        balanceOf[msg.sender] -= amount;
        totalSupply -= amount;        
        emit Transfer(msg.sender, address(0), amount);
    }
}
