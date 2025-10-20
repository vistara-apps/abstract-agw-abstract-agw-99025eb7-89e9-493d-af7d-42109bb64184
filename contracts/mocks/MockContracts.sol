// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";

/**
 * @title Mock ERC20 Token for testing
 */
contract MockERC20 is ERC20 {
    uint8 private _decimals;
    
    constructor(
        string memory name,
        string memory symbol,
        uint8 decimals_
    ) ERC20(name, symbol) {
        _decimals = decimals_;
    }
    
    function mint(address to, uint256 amount) external {
        _mint(to, amount);
    }
    
    function burn(address from, uint256 amount) external {
        _burn(from, amount);
    }
    
    function decimals() public view override returns (uint8) {
        return _decimals;
    }
}

/**
 * @title Mock Router for testing
 */
contract MockRouter {
    address public lpToken;
    
    struct Route {
        address from;
        address to;
        bool stable;
    }
    
    function setLPToken(address _lpToken) external {
        lpToken = _lpToken;
    }
    
    function addLiquidity(
        address tokenA,
        address tokenB,
        bool stable,
        uint amountADesired,
        uint amountBDesired,
        uint amountAMin,
        uint amountBMin,
        address to,
        uint deadline
    ) external returns (uint amountA, uint amountB, uint liquidity) {
        // Mock implementation
        amountA = amountADesired;
        amountB = amountBDesired;
        liquidity = (amountADesired + amountBDesired) / 2;
        
        // Transfer LP tokens to recipient
        MockERC20(lpToken).transfer(to, liquidity);
        
        return (amountA, amountB, liquidity);
    }
    
    function removeLiquidity(
        address tokenA,
        address tokenB,
        bool stable,
        uint liquidity,
        uint amountAMin,
        uint amountBMin,
        address to,
        uint deadline
    ) external returns (uint amountA, uint amountB) {
        // Mock implementation
        amountA = liquidity / 2;
        amountB = liquidity / 2;
        
        // Transfer tokens to recipient
        MockERC20(tokenA).transfer(to, amountA);
        MockERC20(tokenB).transfer(to, amountB);
        
        return (amountA, amountB);
    }
    
    function swapExactTokensForTokens(
        uint amountIn,
        uint amountOutMin,
        Route[] calldata routes,
        address to,
        uint deadline
    ) external returns (uint[] memory amounts) {
        amounts = new uint[](2);
        amounts[0] = amountIn;
        amounts[1] = amountIn / 2; // Mock 2:1 exchange rate
        
        // Transfer output token to recipient
        address tokenOut = routes[0].to;
        MockERC20(tokenOut).transfer(to, amounts[1]);
        
        return amounts;
    }
}

/**
 * @title Mock Gauge for testing
 */
contract MockGauge {
    mapping(address => uint256) public balanceOf;
    address public rewardToken;
    uint256 public totalSupply;
    
    function setRewardToken(address _rewardToken) external {
        rewardToken = _rewardToken;
    }
    
    function deposit(uint amount) external {
        balanceOf[msg.sender] += amount;
        totalSupply += amount;
    }
    
    function withdraw(uint amount) external {
        balanceOf[msg.sender] -= amount;
        totalSupply -= amount;
    }
    
    function getReward(address account) external {
        // Mock reward distribution
        uint256 reward = balanceOf[account] / 10; // 10% of staked amount
        if (reward > 0) {
            MockERC20(rewardToken).mint(account, reward);
        }
    }
    
    function earned(address token, address account) external view returns (uint) {
        if (token == rewardToken) {
            return balanceOf[account] / 10; // Mock earning calculation
        }
        return 0;
    }
}

/**
 * @title Mock Voting Escrow for testing
 */
contract MockVotingEscrow {
    uint256 public nextTokenId = 1;
    mapping(uint256 => address) public ownerOf;
    mapping(uint256 => uint256) public balanceOfNFT;
    
    function setNextTokenId(uint256 _tokenId) external {
        nextTokenId = _tokenId;
    }
    
    function create_lock(uint value, uint lock_duration) external returns (uint) {
        uint256 tokenId = nextTokenId++;
        ownerOf[tokenId] = msg.sender;
        balanceOfNFT[tokenId] = value;
        return tokenId;
    }
    
    function increase_amount(uint tokenId, uint value) external {
        require(ownerOf[tokenId] == msg.sender, "Not owner");
        balanceOfNFT[tokenId] += value;
    }
    
    function increase_unlock_time(uint tokenId, uint lock_duration) external {
        require(ownerOf[tokenId] == msg.sender, "Not owner");
        // Mock implementation - no actual time logic
    }
    
    function voting_power_at(uint tokenId, uint timestamp) external view returns (uint) {
        return balanceOfNFT[tokenId];
    }
    
    function locked(uint tokenId) external view returns (uint amount, uint end) {
        amount = balanceOfNFT[tokenId];
        end = block.timestamp + 365 days; // Mock 1 year lock
    }
}

/**
 * @title Mock Voter for testing
 */
contract MockVoter {
    mapping(uint256 => mapping(address => uint256)) public votes;
    mapping(address => address) public gauges;
    mapping(address => address) public poolForGauge;
    
    function vote(uint tokenId, address[] calldata poolVote, uint[] calldata weights) external {
        for (uint i = 0; i < poolVote.length; i++) {
            votes[tokenId][poolVote[i]] = weights[i];
        }
    }
    
    function reset(uint tokenId) external {
        // Mock implementation
    }
    
    function poke(uint tokenId) external {
        // Mock implementation
    }
    
    function claimFees(address[] memory fees, address[][] memory tokens, uint tokenId) external {
        // Mock implementation
    }
    
    function claimRewards(address[] memory _gauges) external {
        // Mock implementation - trigger reward distribution
        for (uint i = 0; i < _gauges.length; i++) {
            MockGauge(_gauges[i]).getReward(msg.sender);
        }
    }
}