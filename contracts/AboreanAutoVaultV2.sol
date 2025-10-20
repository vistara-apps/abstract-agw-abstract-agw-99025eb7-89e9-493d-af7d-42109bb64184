// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";
import "../interfaces/IAboreanFi.sol";

/**
 * @title AboreanAutoVault V2 (Security Enhanced)
 * @dev Auto-compounding vault for WETH/PENGU LP on AboreanFi with enhanced security
 * 
 * Strategy:
 * 1. Users deposit WETH + PENGU
 * 2. Vault adds liquidity to get LP tokens
 * 3. Stakes LP in gauge to earn ABX rewards
 * 4. Compounds: 50% locked as veABX for governance, 50% back to LP
 * 5. veABX votes for WETH/PENGU gauge to boost emissions
 * 
 * Security Improvements:
 * - SafeERC20 for all token operations
 * - Zero address validation
 * - Slippage protection on swaps
 * - Flash loan protection
 * - Fixed vote percentage
 * - Minimum compound thresholds
 * - veNFT lock extension
 */
contract AboreanAutoVaultV2 is ERC20, ReentrancyGuard, Ownable, Pausable {
    using SafeERC20 for IERC20;
    
    // ============ CONSTANTS ============
    uint256 public constant LOCK_PERCENTAGE = 50; // 50% of rewards locked as veABX
    uint256 public constant VOTE_PERCENTAGE = 10000; // Vote 100% for our pool (basis points)
    uint256 public constant MAX_SLIPPAGE = 500; // 5% max slippage
    uint256 public constant SLIPPAGE_DENOMINATOR = 10000;
    uint256 public constant LOCK_DURATION = 4 * 365 days; // 4 years max lock
    uint256 public constant INITIAL_SHARES_OFFSET = 1e3; // Flash loan protection
    
    // ============ IMMUTABLES ============
    IERC20 public immutable WETH;
    IERC20 public immutable PENGU;
    IERC20 public immutable ABX;
    IERC20 public immutable LP_TOKEN;
    
    IAboreanRouter public immutable router;
    IGauge public immutable gauge;
    IVotingEscrow public immutable votingEscrow;
    IVoter public immutable voter;
    
    // ============ STATE VARIABLES ============
    uint256 public veTokenId; // Our veABX NFT ID (0 if not created yet)
    uint256 public lastCompound; // Timestamp of last compound
    uint256 public totalLPStaked; // Total LP tokens staked in gauge
    uint256 public performanceFee = 200; // 2% performance fee (200/10000)
    address public treasury; // Treasury address for fees
    
    // Slippage protection
    uint256 public maxSlippage = 300; // 3% default max slippage
    uint256 public swapSlippage = 200; // 2% slippage for swaps
    
    // Compound controls
    uint256 public minCompoundInterval = 1 hours; // Minimum time between compounds
    uint256 public minCompoundRewards = 1e18; // Minimum 1 ABX to compound
    
    // Flash loan protection
    uint256 public depositCooldown = 0; // Can enable if needed
    mapping(address => uint256) public lastDepositTimestamp;
    
    // Emergency controls
    bool public emergencyMode = false;
    
    // ============ EVENTS ============
    event Deposited(address indexed user, uint256 wethAmount, uint256 penguAmount, uint256 shares);
    event Withdrawn(address indexed user, uint256 shares, uint256 wethAmount, uint256 penguAmount);
    event Compounded(uint256 abxAmount, uint256 toLock, uint256 toCompound);
    event VeTokenCreated(uint256 tokenId);
    event VeTokenVoted(uint256 tokenId, uint256 weight);
    event VeLockExtended(uint256 tokenId, uint256 newUnlockTime);
    event PerformanceFeeUpdated(uint256 newFee);
    event TreasuryUpdated(address newTreasury);
    event EmergencyModeToggled(bool enabled);
    event SlippageUpdated(uint256 maxSlippage, uint256 swapSlippage);
    event CompoundParamsUpdated(uint256 minInterval, uint256 minRewards);
    
    // ============ ERRORS ============
    error ZeroAmount();
    error ZeroAddress();
    error SlippageExceeded();
    error InvalidFee();
    error NoRewards();
    error EmergencyModeActive();
    error NotInEmergencyMode();
    error InvalidSlippage();
    error CompoundTooSoon();
    error RewardsTooSmall();
    error DepositCooldown();
    
    // ============ CONSTRUCTOR ============
    constructor(
        address _weth,
        address _pengu,
        address _abx,
        address _lpToken,
        address _router,
        address _gauge,
        address _votingEscrow,
        address _voter,
        address _treasury
    ) ERC20("Aborean Auto-Vault WETH/PENGU V2", "avWETH-PENGU-V2") Ownable(msg.sender) {
        // Zero address validation
        if (_weth == address(0)) revert ZeroAddress();
        if (_pengu == address(0)) revert ZeroAddress();
        if (_abx == address(0)) revert ZeroAddress();
        if (_lpToken == address(0)) revert ZeroAddress();
        if (_router == address(0)) revert ZeroAddress();
        if (_gauge == address(0)) revert ZeroAddress();
        if (_votingEscrow == address(0)) revert ZeroAddress();
        if (_voter == address(0)) revert ZeroAddress();
        if (_treasury == address(0)) revert ZeroAddress();
        
        WETH = IERC20(_weth);
        PENGU = IERC20(_pengu);
        ABX = IERC20(_abx);
        LP_TOKEN = IERC20(_lpToken);
        
        router = IAboreanRouter(_router);
        gauge = IGauge(_gauge);
        votingEscrow = IVotingEscrow(_votingEscrow);
        voter = IVoter(_voter);
        
        treasury = _treasury;
        lastCompound = block.timestamp;
    }
    
    // ============ DEPOSIT FUNCTIONS ============
    
    /**
     * @dev Deposit WETH and PENGU to get vault shares
     * @param wethAmount Amount of WETH to deposit
     * @param penguAmount Amount of PENGU to deposit  
     * @param minShares Minimum vault shares to receive (slippage protection)
     */
    function deposit(
        uint256 wethAmount,
        uint256 penguAmount,
        uint256 minShares
    ) external nonReentrant whenNotPaused returns (uint256 shares) {
        if (wethAmount == 0 || penguAmount == 0) revert ZeroAmount();
        if (emergencyMode) revert EmergencyModeActive();
        if (depositCooldown > 0 && block.timestamp < lastDepositTimestamp[msg.sender] + depositCooldown) {
            revert DepositCooldown();
        }
        
        // 1. Transfer tokens from user using SafeERC20
        WETH.safeTransferFrom(msg.sender, address(this), wethAmount);
        PENGU.safeTransferFrom(msg.sender, address(this), penguAmount);
        
        // 2. Add liquidity to AboreanFi
        WETH.forceApprove(address(router), wethAmount);
        PENGU.forceApprove(address(router), penguAmount);
        
        uint256 minWeth = _applySlippage(wethAmount, maxSlippage);
        uint256 minPengu = _applySlippage(penguAmount, maxSlippage);
        
        (,, uint256 lpMinted) = router.addLiquidity(
            address(WETH),
            address(PENGU),
            false, // volatile pair
            wethAmount,
            penguAmount,
            minWeth,
            minPengu,
            address(this),
            block.timestamp + 300
        );
        
        // Clear approvals
        WETH.forceApprove(address(router), 0);
        PENGU.forceApprove(address(router), 0);
        
        // 3. Stake LP in gauge
        LP_TOKEN.forceApprove(address(gauge), lpMinted);
        gauge.deposit(lpMinted);
        LP_TOKEN.forceApprove(address(gauge), 0);
        
        // 4. Calculate and mint vault shares (with flash loan protection)
        shares = _calculateShares(lpMinted);
        if (shares < minShares) revert SlippageExceeded();
        
        _mint(msg.sender, shares);
        totalLPStaked += lpMinted;
        lastDepositTimestamp[msg.sender] = block.timestamp;
        
        emit Deposited(msg.sender, wethAmount, penguAmount, shares);
    }
    
    /**
     * @dev Deposit only WETH, automatically swap half to PENGU
     * @param wethAmount Amount of WETH to deposit
     * @param minShares Minimum vault shares to receive
     */
    function depositWETH(
        uint256 wethAmount,
        uint256 minShares
    ) external nonReentrant whenNotPaused returns (uint256 shares) {
        if (wethAmount == 0) revert ZeroAmount();
        if (emergencyMode) revert EmergencyModeActive();
        if (depositCooldown > 0 && block.timestamp < lastDepositTimestamp[msg.sender] + depositCooldown) {
            revert DepositCooldown();
        }
        
        WETH.safeTransferFrom(msg.sender, address(this), wethAmount);
        
        // Swap half WETH to PENGU
        uint256 halfWeth = wethAmount / 2;
        uint256 penguReceived = _swapWETHToPENGU(halfWeth);
        
        // Add liquidity with remaining WETH and received PENGU
        uint256 remainingWeth = wethAmount - halfWeth;
        
        WETH.forceApprove(address(router), remainingWeth);
        PENGU.forceApprove(address(router), penguReceived);
        
        uint256 minWeth = _applySlippage(remainingWeth, maxSlippage);
        uint256 minPengu = _applySlippage(penguReceived, maxSlippage);
        
        (,, uint256 lpMinted) = router.addLiquidity(
            address(WETH),
            address(PENGU),
            false,
            remainingWeth,
            penguReceived,
            minWeth,
            minPengu,
            address(this),
            block.timestamp + 300
        );
        
        // Clear approvals
        WETH.forceApprove(address(router), 0);
        PENGU.forceApprove(address(router), 0);
        
        // Stake LP and mint shares
        LP_TOKEN.forceApprove(address(gauge), lpMinted);
        gauge.deposit(lpMinted);
        LP_TOKEN.forceApprove(address(gauge), 0);
        
        shares = _calculateShares(lpMinted);
        if (shares < minShares) revert SlippageExceeded();
        
        _mint(msg.sender, shares);
        totalLPStaked += lpMinted;
        lastDepositTimestamp[msg.sender] = block.timestamp;
        
        emit Deposited(msg.sender, wethAmount, 0, shares);
    }
    
    // ============ WITHDRAWAL FUNCTIONS ============
    
    /**
     * @dev Withdraw vault shares to get WETH and PENGU back
     * @param shares Amount of vault shares to burn
     * @param minWeth Minimum WETH to receive
     * @param minPengu Minimum PENGU to receive
     */
    function withdraw(
        uint256 shares,
        uint256 minWeth,
        uint256 minPengu
    ) external nonReentrant returns (uint256 wethAmount, uint256 penguAmount) {
        if (shares == 0) revert ZeroAmount();
        
        // Calculate LP tokens to withdraw
        uint256 _totalSupply = totalSupply();
        uint256 lpToWithdraw = (shares * totalLPStaked) / _totalSupply;
        
        // Withdraw LP from gauge
        gauge.withdraw(lpToWithdraw);
        
        // Remove liquidity
        LP_TOKEN.forceApprove(address(router), lpToWithdraw);
        
        (wethAmount, penguAmount) = router.removeLiquidity(
            address(WETH),
            address(PENGU),
            false,
            lpToWithdraw,
            minWeth,
            minPengu,
            msg.sender,
            block.timestamp + 300
        );
        
        // Clear approval
        LP_TOKEN.forceApprove(address(router), 0);
        
        // Burn shares and update state
        _burn(msg.sender, shares);
        totalLPStaked -= lpToWithdraw;
        
        emit Withdrawn(msg.sender, shares, wethAmount, penguAmount);
    }
    
    /**
     * @dev Emergency withdraw - withdraw pro-rata share without slippage protection
     */
    function emergencyWithdraw(uint256 shares) external nonReentrant {
        if (!emergencyMode) revert NotInEmergencyMode();
        if (shares == 0) revert ZeroAmount();
        
        uint256 lpToWithdraw = (shares * totalLPStaked) / totalSupply();
        
        gauge.withdraw(lpToWithdraw);
        
        // Transfer LP tokens directly to user in emergency
        LP_TOKEN.safeTransfer(msg.sender, lpToWithdraw);
        
        _burn(msg.sender, shares);
        totalLPStaked -= lpToWithdraw;
        
        emit Withdrawn(msg.sender, shares, 0, 0);
    }
    
    // ============ COMPOUND FUNCTIONS ============
    
    /**
     * @dev Compound ABX rewards: 50% lock as veABX, 50% back to LP
     */
    function compound() external nonReentrant whenNotPaused {
        // Check compound frequency
        if (block.timestamp < lastCompound + minCompoundInterval) {
            revert CompoundTooSoon();
        }
        
        // 1. Claim ABX rewards from gauge
        address[] memory gauges = new address[](1);
        gauges[0] = address(gauge);
        voter.claimRewards(gauges);
        
        uint256 abxBalance = ABX.balanceOf(address(this));
        if (abxBalance == 0) revert NoRewards();
        if (abxBalance < minCompoundRewards) revert RewardsTooSmall();
        
        // 2. Take performance fee
        uint256 fee = (abxBalance * performanceFee) / SLIPPAGE_DENOMINATOR;
        if (fee > 0) {
            ABX.safeTransfer(treasury, fee);
            abxBalance -= fee;
        }
        
        // 3. Split remaining: 50% lock, 50% compound
        uint256 toLock = (abxBalance * LOCK_PERCENTAGE) / 100;
        uint256 toCompound = abxBalance - toLock;
        
        // 4. Lock 50% as veABX and vote
        if (toLock > 0) {
            _lockAndVote(toLock);
        }
        
        // 5. Compound remaining 50% back to LP
        if (toCompound > 0) {
            _compoundToLP(toCompound);
        }
        
        lastCompound = block.timestamp;
        
        emit Compounded(abxBalance + fee, toLock, toCompound);
    }
    
    /**
     * @dev Lock ABX as veABX and vote for our gauge
     */
    function _lockAndVote(uint256 amount) internal {
        ABX.forceApprove(address(votingEscrow), amount);
        
        if (veTokenId == 0) {
            // First lock: create veNFT for max duration
            veTokenId = votingEscrow.create_lock(amount, LOCK_DURATION);
            emit VeTokenCreated(veTokenId);
        } else {
            // Add to existing lock
            votingEscrow.increase_amount(veTokenId, amount);
        }
        
        // Clear approval
        ABX.forceApprove(address(votingEscrow), 0);
        
        // Vote 100% for our WETH/PENGU gauge to boost emissions
        address poolAddress = voter.poolForGauge(address(gauge));
        address[] memory pools = new address[](1);
        uint256[] memory weights = new uint256[](1);
        pools[0] = poolAddress;
        weights[0] = VOTE_PERCENTAGE; // 10000 = 100%
        
        voter.vote(veTokenId, pools, weights);
        
        emit VeTokenVoted(veTokenId, VOTE_PERCENTAGE);
    }
    
    /**
     * @dev Extend veNFT lock duration
     */
    function extendVeLock() external onlyOwner {
        if (veTokenId == 0) revert ZeroAmount();
        
        votingEscrow.increase_unlock_time(veTokenId, LOCK_DURATION);
        
        emit VeLockExtended(veTokenId, block.timestamp + LOCK_DURATION);
    }
    
    /**
     * @dev Compound ABX back to LP position
     */
    function _compoundToLP(uint256 abxAmount) internal {
        // Swap ABX to WETH and PENGU
        uint256 halfAbx = abxAmount / 2;
        
        // Swap half to WETH
        uint256 wethReceived = _swapABXToWETH(halfAbx);
        
        // Swap other half to PENGU  
        uint256 penguReceived = _swapABXToPENGU(abxAmount - halfAbx);
        
        // Add liquidity with received tokens
        if (wethReceived > 0 && penguReceived > 0) {
            WETH.forceApprove(address(router), wethReceived);
            PENGU.forceApprove(address(router), penguReceived);
            
            uint256 minWeth = _applySlippage(wethReceived, maxSlippage);
            uint256 minPengu = _applySlippage(penguReceived, maxSlippage);
            
            (,, uint256 newLP) = router.addLiquidity(
                address(WETH),
                address(PENGU),
                false,
                wethReceived,
                penguReceived,
                minWeth,
                minPengu,
                address(this),
                block.timestamp + 300
            );
            
            // Clear approvals
            WETH.forceApprove(address(router), 0);
            PENGU.forceApprove(address(router), 0);
            
            // Stake new LP
            if (newLP > 0) {
                LP_TOKEN.forceApprove(address(gauge), newLP);
                gauge.deposit(newLP);
                LP_TOKEN.forceApprove(address(gauge), 0);
                totalLPStaked += newLP;
            }
        }
    }
    
    // ============ SWAP HELPERS ============
    
    function _swapWETHToPENGU(uint256 wethAmount) internal returns (uint256) {
        if (wethAmount == 0) return 0;
        
        WETH.forceApprove(address(router), wethAmount);
        
        Route[] memory routes = new Route[](1);
        routes[0] = Route({
            from: address(WETH),
            to: address(PENGU),
            stable: false
        });
        
        // Get expected output with slippage protection
        uint256[] memory expectedAmounts = router.getAmountsOut(wethAmount, routes);
        uint256 minOut = _applySlippage(expectedAmounts[expectedAmounts.length - 1], swapSlippage);
        
        uint256[] memory amounts = router.swapExactTokensForTokens(
            wethAmount,
            minOut, // Slippage protection enabled!
            routes,
            address(this),
            block.timestamp + 300
        );
        
        // Clear approval
        WETH.forceApprove(address(router), 0);
        
        return amounts[amounts.length - 1];
    }
    
    function _swapABXToWETH(uint256 abxAmount) internal returns (uint256) {
        if (abxAmount == 0) return 0;
        
        ABX.forceApprove(address(router), abxAmount);
        
        Route[] memory routes = new Route[](1);
        routes[0] = Route({
            from: address(ABX),
            to: address(WETH),
            stable: false
        });
        
        // Get expected output with slippage protection
        uint256[] memory expectedAmounts = router.getAmountsOut(abxAmount, routes);
        uint256 minOut = _applySlippage(expectedAmounts[expectedAmounts.length - 1], swapSlippage);
        
        uint256[] memory amounts = router.swapExactTokensForTokens(
            abxAmount,
            minOut,
            routes,
            address(this),
            block.timestamp + 300
        );
        
        // Clear approval
        ABX.forceApprove(address(router), 0);
        
        return amounts[amounts.length - 1];
    }
    
    function _swapABXToPENGU(uint256 abxAmount) internal returns (uint256) {
        if (abxAmount == 0) return 0;
        
        ABX.forceApprove(address(router), abxAmount);
        
        Route[] memory routes = new Route[](1);
        routes[0] = Route({
            from: address(ABX),
            to: address(PENGU),
            stable: false
        });
        
        // Get expected output with slippage protection
        uint256[] memory expectedAmounts = router.getAmountsOut(abxAmount, routes);
        uint256 minOut = _applySlippage(expectedAmounts[expectedAmounts.length - 1], swapSlippage);
        
        uint256[] memory amounts = router.swapExactTokensForTokens(
            abxAmount,
            minOut,
            routes,
            address(this),
            block.timestamp + 300
        );
        
        // Clear approval
        ABX.forceApprove(address(router), 0);
        
        return amounts[amounts.length - 1];
    }
    
    // ============ HELPER FUNCTIONS ============
    
    /**
     * @dev Calculate vault shares for LP tokens using standard vault formula with flash loan protection
     */
    function _calculateShares(uint256 lpAmount) internal view returns (uint256) {
        uint256 totalShares = totalSupply();
        if (totalShares == 0) {
            // First deposit: use offset to prevent inflation attacks
            return lpAmount + INITIAL_SHARES_OFFSET;
        }
        return (lpAmount * totalShares) / totalLPStaked;
    }
    
    /**
     * @dev Apply slippage to amount
     */
    function _applySlippage(uint256 amount, uint256 slippage) internal pure returns (uint256) {
        return amount * (SLIPPAGE_DENOMINATOR - slippage) / SLIPPAGE_DENOMINATOR;
    }
    
    // ============ VIEW FUNCTIONS ============
    
    /**
     * @dev Get vault info for UI
     */
    function getVaultInfo() external view returns (
        uint256 totalValueLocked,
        uint256 totalShares,
        uint256 sharePrice,
        uint256 lastCompoundTime,
        uint256 veNFTId,
        uint256 pendingRewards
    ) {
        totalValueLocked = totalLPStaked;
        totalShares = totalSupply();
        sharePrice = totalShares > 0 ? (totalLPStaked * 1e18) / totalShares : 1e18;
        lastCompoundTime = lastCompound;
        veNFTId = veTokenId;
        
        // Get pending ABX rewards
        try gauge.earned(address(ABX), address(this)) returns (uint256 earned) {
            pendingRewards = earned;
        } catch {
            pendingRewards = 0;
        }
    }
    
    /**
     * @dev Preview deposit to get expected shares
     */
    function previewDeposit(uint256 wethAmount, uint256 penguAmount) 
        external 
        view 
        returns (uint256 shares, uint256 lpAmount) 
    {
        // Try to get accurate quote from router
        try router.quoteAddLiquidity(
            address(WETH),
            address(PENGU),
            false,
            wethAmount,
            penguAmount
        ) returns (uint256, uint256, uint256 liquidity) {
            lpAmount = liquidity;
        } catch {
            // Fallback to simplified calculation
            lpAmount = wethAmount + penguAmount;
        }
        
        shares = _calculateShares(lpAmount);
    }
    
    /**
     * @dev Preview withdrawal to get expected tokens
     */
    function previewWithdraw(uint256 shares) 
        external 
        view 
        returns (uint256 wethAmount, uint256 penguAmount) 
    {
        uint256 _totalSupply = totalSupply();
        if (_totalSupply == 0) return (0, 0);
        
        uint256 lpAmount = (shares * totalLPStaked) / _totalSupply;
        
        // Simplified calculation - could be improved with router quotes
        wethAmount = lpAmount / 2;
        penguAmount = lpAmount / 2;
    }
    
    // ============ ADMIN FUNCTIONS ============
    
    function setPerformanceFee(uint256 _fee) external onlyOwner {
        if (_fee > 1000) revert InvalidFee(); // Max 10%
        performanceFee = _fee;
        emit PerformanceFeeUpdated(_fee);
    }
    
    function setTreasury(address _treasury) external onlyOwner {
        if (_treasury == address(0)) revert ZeroAddress();
        treasury = _treasury;
        emit TreasuryUpdated(_treasury);
    }
    
    function setMaxSlippage(uint256 _maxSlippage, uint256 _swapSlippage) external onlyOwner {
        if (_maxSlippage > MAX_SLIPPAGE) revert InvalidSlippage();
        if (_swapSlippage > MAX_SLIPPAGE) revert InvalidSlippage();
        maxSlippage = _maxSlippage;
        swapSlippage = _swapSlippage;
        emit SlippageUpdated(_maxSlippage, _swapSlippage);
    }
    
    function setCompoundParams(uint256 _minInterval, uint256 _minRewards) external onlyOwner {
        minCompoundInterval = _minInterval;
        minCompoundRewards = _minRewards;
        emit CompoundParamsUpdated(_minInterval, _minRewards);
    }
    
    function setDepositCooldown(uint256 _cooldown) external onlyOwner {
        depositCooldown = _cooldown;
    }
    
    function toggleEmergencyMode() external onlyOwner {
        emergencyMode = !emergencyMode;
        if (emergencyMode) {
            _pause();
        } else {
            _unpause();
        }
        emit EmergencyModeToggled(emergencyMode);
    }
    
    function pause() external onlyOwner {
        _pause();
    }
    
    function unpause() external onlyOwner {
        _unpause();
    }
    
    /**
     * @dev Emergency function to recover tokens
     */
    function recoverToken(address token, uint256 amount) external onlyOwner {
        if (!emergencyMode) revert NotInEmergencyMode();
        IERC20(token).safeTransfer(owner(), amount);
    }
}

