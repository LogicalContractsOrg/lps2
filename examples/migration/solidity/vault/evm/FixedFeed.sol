// SPDX-License-Identifier: MIT
// A price feed whose price anyone can set: a stand-in for the feed that
// Vault.sol reads, for running Vault.sol on an EVM (vault_on_evm.cjs, or Remix).
pragma solidity ^0.8.20;

contract FixedFeed {
    uint256 public latestPrice;
    constructor(uint256 p) { latestPrice = p; }
    function report(uint256 p) external { latestPrice = p; }
}
