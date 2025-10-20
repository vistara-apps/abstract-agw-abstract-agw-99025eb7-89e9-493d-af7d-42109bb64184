// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title AboreanFi Protocol Interfaces
 * @dev Based on Velodrome's battle-tested architecture
 */

struct Route {
    address from;
    address to;
    bool stable;
}

interface IAboreanRouter {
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
    ) external returns (uint amountA, uint amountB, uint liquidity);

    function removeLiquidity(
        address tokenA,
        address tokenB,
        bool stable,
        uint liquidity,
        uint amountAMin,
        uint amountBMin,
        address to,
        uint deadline
    ) external returns (uint amountA, uint amountB);

    function swapExactTokensForTokens(
        uint amountIn,
        uint amountOutMin,
        Route[] calldata routes,
        address to,
        uint deadline
    ) external returns (uint[] memory amounts);

    function getAmountsOut(uint amountIn, Route[] memory routes)
        external
        view
        returns (uint[] memory amounts);

    function quoteAddLiquidity(
        address tokenA,
        address tokenB,
        bool stable,
        uint amountADesired,
        uint amountBDesired
    ) external view returns (uint amountA, uint amountB, uint liquidity);
}

interface IGauge {
    function deposit(uint amount) external;
    function withdraw(uint amount) external;
    function getReward(address account) external;
    function earned(address token, address account) external view returns (uint);
    function balanceOf(address account) external view returns (uint);
    function totalSupply() external view returns (uint);
    function rewardToken() external view returns (address);
}

interface IVotingEscrow {
    function create_lock(uint value, uint lock_duration) external returns (uint);
    function increase_amount(uint tokenId, uint value) external;
    function increase_unlock_time(uint tokenId, uint lock_duration) external;
    function withdraw(uint tokenId) external;
    function voting_power_at(uint tokenId, uint timestamp) external view returns (uint);
    function balanceOfNFT(uint tokenId) external view returns (uint);
    function locked(uint tokenId) external view returns (uint amount, uint end);
    function ownerOf(uint tokenId) external view returns (address);
    function approve(address to, uint tokenId) external;
    function transferFrom(address from, address to, uint tokenId) external;
}

interface IVoter {
    function vote(uint tokenId, address[] calldata poolVote, uint[] calldata weights) external;
    function reset(uint tokenId) external;
    function poke(uint tokenId) external;
    function claimFees(address[] memory fees, address[][] memory tokens, uint tokenId) external;
    function claimRewards(address[] memory gauges) external;
    function gauges(address pool) external view returns (address);
    function poolForGauge(address gauge) external view returns (address);
    function weights(address pool) external view returns (uint);
    function votes(uint tokenId, address pool) external view returns (uint);
    function lastVoted(uint tokenId) external view returns (uint);
}

interface IPair {
    function metadata() external view returns (
        uint dec0,
        uint dec1,
        uint r0,
        uint r1,
        bool st,
        address t0,
        address t1
    );
    
    function tokens() external view returns (address, address);
    function token0() external view returns (address);
    function token1() external view returns (address);
    function stable() external view returns (bool);
    function getReserves() external view returns (uint, uint, uint);
    function getAmountOut(uint, address) external view returns (uint);
}

interface IERC20Extended {
    function totalSupply() external view returns (uint256);
    function balanceOf(address account) external view returns (uint256);
    function transfer(address to, uint256 amount) external returns (bool);
    function allowance(address owner, address spender) external view returns (uint256);
    function approve(address spender, uint256 amount) external returns (bool);
    function transferFrom(address from, address to, uint256 amount) external returns (bool);
    function name() external view returns (string memory);
    function symbol() external view returns (string memory);
    function decimals() external view returns (uint8);
}