const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("TockenToken", function () {
  let TockenToken;
  let token;
  let owner;
  let addr1;
  let addr2;
  let addrs;

  beforeEach(async function () {
    [owner, addr1, addr2, ...addrs] = await ethers.getSigners();
    
    TockenToken = await ethers.getContractFactory("TockenToken");
    token = await TockenToken.deploy("Tocken Token", "TKN", owner.address);
    await token.deployed();
  });

  describe("Deployment", function () {
    it("Should set the right owner", async function () {
      expect(await token.hasRole(await token.DEFAULT_ADMIN_ROLE(), owner.address)).to.equal(true);
    });

    it("Should assign the total supply of tokens to the owner", async function () {
      const ownerBalance = await token.balanceOf(owner.address);
      expect(await token.totalSupply()).to.equal(ownerBalance);
    });

    it("Should set correct token info", async function () {
      expect(await token.name()).to.equal("Tocken Token");
      expect(await token.symbol()).to.equal("TKN");
      expect(await token.decimals()).to.equal(18);
    });

    it("Should assign correct roles to owner", async function () {
      const MINTER_ROLE = await token.MINTER_ROLE();
      const PAUSER_ROLE = await token.PAUSER_ROLE();
      const BLACKLIST_ROLE = await token.BLACKLIST_ROLE();

      expect(await token.hasRole(MINTER_ROLE, owner.address)).to.equal(true);
      expect(await token.hasRole(PAUSER_ROLE, owner.address)).to.equal(true);
      expect(await token.hasRole(BLACKLIST_ROLE, owner.address)).to.equal(true);
    });
  });

  describe("Transactions", function () {
    it("Should transfer tokens between accounts", async function () {
      // Transfer 50 tokens from owner to addr1
      await token.transfer(addr1.address, 50);
      const addr1Balance = await token.balanceOf(addr1.address);
      expect(addr1Balance).to.equal(50);

      // Transfer 50 tokens from addr1 to addr2
      await token.connect(addr1).transfer(addr2.address, 50);
      const addr2Balance = await token.balanceOf(addr2.address);
      expect(addr2Balance).to.equal(50);
    });

    it("Should fail if sender doesn't have enough tokens", async function () {
      const initialOwnerBalance = await token.balanceOf(owner.address);
      
      // Try to send 1 token from addr1 (0 tokens) to owner (1000000 tokens).
      await expect(
        token.connect(addr1).transfer(owner.address, 1)
      ).to.be.revertedWith("ERC20: transfer amount exceeds balance");

      // Owner balance shouldn't have changed.
      expect(await token.balanceOf(owner.address)).to.equal(initialOwnerBalance);
    });

    it("Should update balances after transfers", async function () {
      const initialOwnerBalance = await token.balanceOf(owner.address);

      // Transfer 100 tokens from owner to addr1.
      await token.transfer(addr1.address, 100);

      // Transfer another 50 tokens from owner to addr2.
      await token.transfer(addr2.address, 50);

      // Check balances.
      const finalOwnerBalance = await token.balanceOf(owner.address);
      expect(finalOwnerBalance).to.equal(initialOwnerBalance.sub(150));

      const addr1Balance = await token.balanceOf(addr1.address);
      expect(addr1Balance).to.equal(100);

      const addr2Balance = await token.balanceOf(addr2.address);
      expect(addr2Balance).to.equal(50);
    });
  });

  describe("Minting", function () {
    it("Should allow owner to mint tokens", async function () {
      const initialSupply = await token.totalSupply();
      const mintAmount = ethers.utils.parseEther("1000");
      
      await token.mint(addr1.address, mintAmount);
      
      expect(await token.balanceOf(addr1.address)).to.equal(mintAmount);
      expect(await token.totalSupply()).to.equal(initialSupply.add(mintAmount));
    });

    it("Should fail if non-owner tries to mint", async function () {
      const mintAmount = ethers.utils.parseEther("1000");
      
      await expect(
        token.connect(addr1).mint(addr2.address, mintAmount)
      ).to.be.revertedWith("AccessControl: account");
    });

    it("Should fail if minting would exceed max supply", async function () {
      const maxSupply = await token.MAX_SUPPLY();
      const currentSupply = await token.totalSupply();
      const remainingSupply = maxSupply.sub(currentSupply);
      const exceedAmount = remainingSupply.add(ethers.utils.parseEther("1"));
      
      await expect(
        token.mint(addr1.address, exceedAmount)
      ).to.be.revertedWith("Exceeds max supply");
    });

    it("Should emit TokensMinted event", async function () {
      const mintAmount = ethers.utils.parseEther("1000");
      
      await expect(token.mint(addr1.address, mintAmount))
        .to.emit(token, "TokensMinted")
        .withArgs(addr1.address, mintAmount);
    });
  });

  describe("Burning", function () {
    beforeEach(async function () {
      // Give addr1 some tokens to burn
      await token.transfer(addr1.address, ethers.utils.parseEther("1000"));
    });

    it("Should allow users to burn their own tokens", async function () {
      const initialBalance = await token.balanceOf(addr1.address);
      const burnAmount = ethers.utils.parseEther("100");
      
      await token.connect(addr1).burn(burnAmount);
      
      expect(await token.balanceOf(addr1.address)).to.equal(initialBalance.sub(burnAmount));
    });

    it("Should fail if user tries to burn more than they have", async function () {
      const balance = await token.balanceOf(addr1.address);
      const burnAmount = balance.add(ethers.utils.parseEther("1"));
      
      await expect(
        token.connect(addr1).burn(burnAmount)
      ).to.be.revertedWith("ERC20: burn amount exceeds balance");
    });

    it("Should emit TokensBurned event", async function () {
      const burnAmount = ethers.utils.parseEther("100");
      
      await expect(token.connect(addr1).burn(burnAmount))
        .to.emit(token, "TokensBurned")
        .withArgs(addr1.address, burnAmount);
    });
  });

  describe("Pausing", function () {
    it("Should allow owner to pause and unpause", async function () {
      await token.pause();
      expect(await token.paused()).to.equal(true);
      
      await token.unpause();
      expect(await token.paused()).to.equal(false);
    });

    it("Should fail if non-owner tries to pause", async function () {
      await expect(
        token.connect(addr1).pause()
      ).to.be.revertedWith("AccessControl: account");
    });

    it("Should prevent transfers when paused", async function () {
      await token.pause();
      
      await expect(
        token.transfer(addr1.address, 100)
      ).to.be.revertedWith("Pausable: paused");
    });

    it("Should allow transfers when unpaused", async function () {
      await token.pause();
      await token.unpause();
      
      await expect(
        token.transfer(addr1.address, 100)
      ).to.not.be.reverted;
    });
  });

  describe("Blacklisting", function () {
    it("Should allow owner to blacklist addresses", async function () {
      await token.setBlacklist(addr1.address, true);
      expect(await token.isBlacklisted(addr1.address)).to.equal(true);
    });

    it("Should allow owner to unblacklist addresses", async function () {
      await token.setBlacklist(addr1.address, true);
      await token.setBlacklist(addr1.address, false);
      expect(await token.isBlacklisted(addr1.address)).to.equal(false);
    });

    it("Should fail if non-owner tries to blacklist", async function () {
      await expect(
        token.connect(addr1).setBlacklist(addr2.address, true)
      ).to.be.revertedWith("AccessControl: account");
    });

    it("Should prevent blacklisted addresses from transferring", async function () {
      await token.transfer(addr1.address, ethers.utils.parseEther("1000"));
      await token.setBlacklist(addr1.address, true);
      
      await expect(
        token.connect(addr1).transfer(addr2.address, 100)
      ).to.be.revertedWith("Sender is blacklisted");
    });

    it("Should prevent transfers to blacklisted addresses", async function () {
      await token.setBlacklist(addr1.address, true);
      
      await expect(
        token.transfer(addr1.address, 100)
      ).to.be.revertedWith("Recipient is blacklisted");
    });

    it("Should allow batch blacklisting", async function () {
      const addresses = [addr1.address, addr2.address, addrs[0].address];
      
      await token.batchSetBlacklist(addresses, true);
      
      for (let address of addresses) {
        expect(await token.isBlacklisted(address)).to.equal(true);
      }
    });

    it("Should emit Blacklisted event", async function () {
      await expect(token.setBlacklist(addr1.address, true))
        .to.emit(token, "Blacklisted")
        .withArgs(addr1.address, true);
    });
  });

  describe("Role Management", function () {
    it("Should allow role granting and revocation", async function () {
      const MINTER_ROLE = await token.MINTER_ROLE();
      
      await token.grantRole(MINTER_ROLE, addr1.address);
      expect(await token.hasRole(MINTER_ROLE, addr1.address)).to.equal(true);
      
      await token.revokeRole(MINTER_ROLE, addr1.address);
      expect(await token.hasRole(MINTER_ROLE, addr1.address)).to.equal(false);
    });

    it("Should allow addr1 to mint after being granted minter role", async function () {
      const MINTER_ROLE = await token.MINTER_ROLE();
      await token.grantRole(MINTER_ROLE, addr1.address);
      
      const mintAmount = ethers.utils.parseEther("1000");
      await token.connect(addr1).mint(addr2.address, mintAmount);
      
      expect(await token.balanceOf(addr2.address)).to.equal(mintAmount);
    });
  });

  describe("Token Info", function () {
    it("Should return correct token info", async function () {
      const info = await token.getTokenInfo();
      
      expect(info.tokenName).to.equal("Tocken Token");
      expect(info.tokenSymbol).to.equal("TKN");
      expect(info.tokenDecimals).to.equal(18);
      expect(info.maxSupply).to.equal(await token.MAX_SUPPLY());
    });
  });

  describe("Emergency Recovery", function () {
    it("Should allow owner to recover other tokens", async function () {
      // Deploy another token for testing
      const TestToken = await ethers.getContractFactory("TockenToken");
      const testToken = await TestToken.deploy("Test Token", "TEST", addr1.address);
      
      // Transfer some test tokens to the main token contract
      await testToken.connect(addr1).transfer(token.address, ethers.utils.parseEther("100"));
      
      // Owner should be able to recover them
      await token.emergencyRecover(testToken.address, addr2.address, ethers.utils.parseEther("100"));
      
      expect(await testToken.balanceOf(addr2.address)).to.equal(ethers.utils.parseEther("100"));
    });

    it("Should fail if trying to recover own token", async function () {
      await expect(
        token.emergencyRecover(token.address, addr1.address, 100)
      ).to.be.revertedWith("Cannot recover own token");
    });

    it("Should fail if non-owner tries to recover", async function () {
      await expect(
        token.connect(addr1).emergencyRecover(addr2.address, addr1.address, 100)
      ).to.be.revertedWith("AccessControl: account");
    });
  });
});
