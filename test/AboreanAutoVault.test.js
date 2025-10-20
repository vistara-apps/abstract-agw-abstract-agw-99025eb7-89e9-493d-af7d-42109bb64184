const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("AboreanAutoVault", function () {
  let vault;
  let owner, user1, user2, treasury;
  let mockWETH, mockPENGU, mockABX, mockLP;
  let mockRouter, mockGauge, mockVotingEscrow, mockVoter;

  beforeEach(async function () {
    [owner, user1, user2, treasury] = await ethers.getSigners();

    // Deploy mock ERC20 tokens
    const MockERC20 = await ethers.getContractFactory("MockERC20");
    mockWETH = await MockERC20.deploy("Wrapped Ether", "WETH", 18);
    mockPENGU = await MockERC20.deploy("Pengu Token", "PENGU", 18);
    mockABX = await MockERC20.deploy("AboreanFi Token", "ABX", 18);
    mockLP = await MockERC20.deploy("WETH-PENGU LP", "LP", 18);

    // Deploy mock contracts
    const MockRouter = await ethers.getContractFactory("MockRouter");
    mockRouter = await MockRouter.deploy();

    const MockGauge = await ethers.getContractFactory("MockGauge");
    mockGauge = await MockGauge.deploy();

    const MockVotingEscrow = await ethers.getContractFactory("MockVotingEscrow");
    mockVotingEscrow = await MockVotingEscrow.deploy();

    const MockVoter = await ethers.getContractFactory("MockVoter");
    mockVoter = await MockVoter.deploy();

    // Deploy vault
    const AboreanAutoVault = await ethers.getContractFactory("AboreanAutoVault");
    vault = await AboreanAutoVault.deploy(
      mockWETH.address,
      mockPENGU.address,
      mockABX.address,
      mockLP.address,
      mockRouter.address,
      mockGauge.address,
      mockVotingEscrow.address,
      mockVoter.address,
      treasury.address
    );

    // Setup mock behaviors
    await mockRouter.setLPToken(mockLP.address);
    await mockGauge.setRewardToken(mockABX.address);
  });

  describe("Deployment", function () {
    it("Should set the correct parameters", async function () {
      expect(await vault.name()).to.equal("Aborean Auto-Vault WETH/PENGU");
      expect(await vault.symbol()).to.equal("avWETH-PENGU");
      expect(await vault.owner()).to.equal(owner.address);
      expect(await vault.treasury()).to.equal(treasury.address);
    });

    it("Should have correct immutable addresses", async function () {
      expect(await vault.WETH()).to.equal(mockWETH.address);
      expect(await vault.PENGU()).to.equal(mockPENGU.address);
      expect(await vault.ABX()).to.equal(mockABX.address);
      expect(await vault.LP_TOKEN()).to.equal(mockLP.address);
    });

    it("Should have correct default values", async function () {
      expect(await vault.performanceFee()).to.equal(200); // 2%
      expect(await vault.maxSlippage()).to.equal(300); // 3%
      expect(await vault.veTokenId()).to.equal(0);
    });
  });

  describe("Deposit", function () {
    beforeEach(async function () {
      // Mint tokens to user
      await mockWETH.mint(user1.address, ethers.utils.parseEther("10"));
      await mockPENGU.mint(user1.address, ethers.utils.parseEther("1000"));
      
      // Approve vault
      await mockWETH.connect(user1).approve(vault.address, ethers.constants.MaxUint256);
      await mockPENGU.connect(user1).approve(vault.address, ethers.constants.MaxUint256);
    });

    it("Should deposit WETH and PENGU successfully", async function () {
      const wethAmount = ethers.utils.parseEther("1");
      const penguAmount = ethers.utils.parseEther("100");
      const minShares = 0;

      // Setup mock LP return
      await mockLP.mint(mockRouter.address, ethers.utils.parseEther("50"));

      await expect(
        vault.connect(user1).deposit(wethAmount, penguAmount, minShares)
      ).to.emit(vault, "Deposited");

      // Check user received shares
      const userShares = await vault.balanceOf(user1.address);
      expect(userShares).to.be.gt(0);

      // Check total LP staked
      const totalLPStaked = await vault.totalLPStaked();
      expect(totalLPStaked).to.be.gt(0);
    });

    it("Should revert with zero amounts", async function () {
      await expect(
        vault.connect(user1).deposit(0, ethers.utils.parseEther("100"), 0)
      ).to.be.revertedWith("ZeroAmount");

      await expect(
        vault.connect(user1).deposit(ethers.utils.parseEther("1"), 0, 0)
      ).to.be.revertedWith("ZeroAmount");
    });

    it("Should handle WETH-only deposit", async function () {
      const wethAmount = ethers.utils.parseEther("2");
      const minShares = 0;

      // Setup mock returns
      await mockPENGU.mint(mockRouter.address, ethers.utils.parseEther("100"));
      await mockLP.mint(mockRouter.address, ethers.utils.parseEther("75"));

      await expect(
        vault.connect(user1).depositWETH(wethAmount, minShares)
      ).to.emit(vault, "Deposited");

      const userShares = await vault.balanceOf(user1.address);
      expect(userShares).to.be.gt(0);
    });
  });

  describe("Withdrawal", function () {
    beforeEach(async function () {
      // Setup initial deposit
      await mockWETH.mint(user1.address, ethers.utils.parseEther("10"));
      await mockPENGU.mint(user1.address, ethers.utils.parseEther("1000"));
      await mockWETH.connect(user1).approve(vault.address, ethers.constants.MaxUint256);
      await mockPENGU.connect(user1).approve(vault.address, ethers.constants.MaxUint256);

      // Mock LP for deposit
      await mockLP.mint(mockRouter.address, ethers.utils.parseEther("50"));
      await vault.connect(user1).deposit(
        ethers.utils.parseEther("1"),
        ethers.utils.parseEther("100"),
        0
      );
    });

    it("Should withdraw successfully", async function () {
      const userShares = await vault.balanceOf(user1.address);
      
      // Setup mock returns for withdrawal
      await mockWETH.mint(mockRouter.address, ethers.utils.parseEther("1"));
      await mockPENGU.mint(mockRouter.address, ethers.utils.parseEther("100"));

      await expect(
        vault.connect(user1).withdraw(userShares, 0, 0)
      ).to.emit(vault, "Withdrawn");

      // Check shares were burned
      expect(await vault.balanceOf(user1.address)).to.equal(0);
    });

    it("Should revert with zero shares", async function () {
      await expect(
        vault.connect(user1).withdraw(0, 0, 0)
      ).to.be.revertedWith("ZeroAmount");
    });
  });

  describe("Compounding", function () {
    beforeEach(async function () {
      // Setup vault with some LP staked
      await mockWETH.mint(user1.address, ethers.utils.parseEther("10"));
      await mockPENGU.mint(user1.address, ethers.utils.parseEther("1000"));
      await mockWETH.connect(user1).approve(vault.address, ethers.constants.MaxUint256);
      await mockPENGU.connect(user1).approve(vault.address, ethers.constants.MaxUint256);

      await mockLP.mint(mockRouter.address, ethers.utils.parseEther("50"));
      await vault.connect(user1).deposit(
        ethers.utils.parseEther("1"),
        ethers.utils.parseEther("100"),
        0
      );
    });

    it("Should compound rewards successfully", async function () {
      // Setup ABX rewards
      const abxRewards = ethers.utils.parseEther("100");
      await mockABX.mint(vault.address, abxRewards);

      // Setup mock returns for swaps
      await mockWETH.mint(mockRouter.address, ethers.utils.parseEther("1"));
      await mockPENGU.mint(mockRouter.address, ethers.utils.parseEther("50"));
      await mockLP.mint(mockRouter.address, ethers.utils.parseEther("25"));

      // Set mock veNFT return
      await mockVotingEscrow.setNextTokenId(1);

      await expect(vault.compound()).to.emit(vault, "Compounded");

      // Check veTokenId was set
      expect(await vault.veTokenId()).to.equal(1);

      // Check total LP increased
      const totalLPAfter = await vault.totalLPStaked();
      expect(totalLPAfter).to.be.gt(ethers.utils.parseEther("50"));
    });

    it("Should revert when no rewards available", async function () {
      await expect(vault.compound()).to.be.revertedWith("NoRewards");
    });

    it("Should take performance fee correctly", async function () {
      const abxRewards = ethers.utils.parseEther("100");
      await mockABX.mint(vault.address, abxRewards);

      // Setup mock returns
      await mockWETH.mint(mockRouter.address, ethers.utils.parseEther("1"));
      await mockPENGU.mint(mockRouter.address, ethers.utils.parseEther("50"));
      await mockLP.mint(mockRouter.address, ethers.utils.parseEther("25"));
      await mockVotingEscrow.setNextTokenId(1);

      const treasuryBalanceBefore = await mockABX.balanceOf(treasury.address);
      
      await vault.compound();

      const treasuryBalanceAfter = await mockABX.balanceOf(treasury.address);
      const fee = treasuryBalanceAfter.sub(treasuryBalanceBefore);

      // Should be 2% of rewards
      const expectedFee = abxRewards.mul(200).div(10000);
      expect(fee).to.equal(expectedFee);
    });
  });

  describe("Admin Functions", function () {
    it("Should allow owner to set performance fee", async function () {
      await vault.setPerformanceFee(300); // 3%
      expect(await vault.performanceFee()).to.equal(300);
    });

    it("Should not allow non-owner to set performance fee", async function () {
      await expect(
        vault.connect(user1).setPerformanceFee(300)
      ).to.be.revertedWith("Ownable: caller is not the owner");
    });

    it("Should not allow fee above maximum", async function () {
      await expect(
        vault.setPerformanceFee(1100) // 11%
      ).to.be.revertedWith("InvalidFee");
    });

    it("Should allow owner to set treasury", async function () {
      await vault.setTreasury(user2.address);
      expect(await vault.treasury()).to.equal(user2.address);
    });

    it("Should allow owner to toggle emergency mode", async function () {
      expect(await vault.emergencyMode()).to.be.false;
      
      await vault.toggleEmergencyMode();
      expect(await vault.emergencyMode()).to.be.true;
      expect(await vault.paused()).to.be.true;
    });
  });

  describe("View Functions", function () {
    it("Should return correct vault info", async function () {
      const vaultInfo = await vault.getVaultInfo();
      
      expect(vaultInfo.totalValueLocked).to.equal(0);
      expect(vaultInfo.totalShares).to.equal(0);
      expect(vaultInfo.sharePrice).to.equal(ethers.utils.parseEther("1"));
      expect(vaultInfo.veNFTId).to.equal(0);
    });

    it("Should preview deposit correctly", async function () {
      const wethAmount = ethers.utils.parseEther("1");
      const penguAmount = ethers.utils.parseEther("100");
      
      const [shares, lpAmount] = await vault.previewDeposit(wethAmount, penguAmount);
      
      expect(shares).to.be.gt(0);
      expect(lpAmount).to.be.gt(0);
    });
  });

  describe("Edge Cases", function () {
    it("Should handle first deposit correctly", async function () {
      await mockWETH.mint(user1.address, ethers.utils.parseEther("1"));
      await mockPENGU.mint(user1.address, ethers.utils.parseEther("100"));
      await mockWETH.connect(user1).approve(vault.address, ethers.constants.MaxUint256);
      await mockPENGU.connect(user1).approve(vault.address, ethers.constants.MaxUint256);

      await mockLP.mint(mockRouter.address, ethers.utils.parseEther("50"));

      const wethAmount = ethers.utils.parseEther("1");
      const penguAmount = ethers.utils.parseEther("100");
      
      await vault.connect(user1).deposit(wethAmount, penguAmount, 0);
      
      // First deposit should get 1:1 LP to shares ratio
      const userShares = await vault.balanceOf(user1.address);
      const totalLPStaked = await vault.totalLPStaked();
      
      expect(userShares).to.equal(totalLPStaked);
    });

    it("Should handle empty vault withdrawal", async function () {
      await expect(
        vault.connect(user1).withdraw(ethers.utils.parseEther("1"), 0, 0)
      ).to.be.revertedWith("ERC20: burn amount exceeds balance");
    });
  });
});