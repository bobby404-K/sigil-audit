// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/// @title CurveLikePool — DELIBERATELY VULNERABLE for Sigil demo
/// @notice A simplified Solidity port of the bug pattern that drained
///         multiple Curve pools (alETH-ETH, msETH-ETH, pETH-ETH, CRV-ETH)
///         in July 2023, totaling ~$73M.
///
///         The original incident was a Vyper compiler bug that produced
///         malformed reentrancy locks. The pattern below is the same in
///         spirit: a withdrawal flow that performs an external transfer
///         BEFORE updating internal balances, allowing a malicious LP
///         token's `transferFrom` (or callback) to reenter `removeLiquidity`
///         and drain the pool multiple times in one transaction.
///
///         Real-world attack write-ups:
///         - https://hackmd.io/@vyperlang/HJUgNMhs2
///         - https://twitter.com/danielvf/status/1685212354497867776
///
///         Do NOT deploy.
contract CurveLikePool {
    address public lpToken;
    mapping(address => uint256) public balances;
    uint256 public totalSupply;

    event LiquidityAdded(address indexed user, uint256 amount);
    event LiquidityRemoved(address indexed user, uint256 amount);

    constructor(address _lpToken) {
        lpToken = _lpToken;
    }

    function addLiquidity() external payable {
        require(msg.value > 0, "zero deposit");
        balances[msg.sender] += msg.value;
        totalSupply += msg.value;
        emit LiquidityAdded(msg.sender, msg.value);
    }

    /// @dev VULNERABILITY: reentrancy via the external ETH transfer + LP
    ///      token interactions. The state update happens AFTER the call,
    ///      so a malicious receiver can reenter and withdraw repeatedly
    ///      before `balances[msg.sender]` is decremented.
    ///
    ///      Original Curve incident: the Vyper-generated `@nonreentrant`
    ///      lock was malformed across the same lock name on different
    ///      functions, so cross-function reentrancy was possible. Same
    ///      class of bug; this Solidity version makes the pattern
    ///      explicit for an AI auditor to spot.
    function removeLiquidity(uint256 amount) external {
        uint256 balance = balances[msg.sender];
        require(balance >= amount, "insufficient liquidity");

        // ⚠ external call FIRST — triggers fallback in malicious recipient
        (bool ok, ) = msg.sender.call{value: amount}("");
        require(ok, "transfer failed");

        // state update AFTER — reentrancy already drained the pool
        balances[msg.sender] = balance - amount;
        totalSupply -= amount;
        emit LiquidityRemoved(msg.sender, amount);
    }

    /// @dev VULNERABILITY: same reentrancy pattern, different function.
    ///      In the real Curve incident, the @nonreentrant lock on
    ///      `removeLiquidity` and `addLiquidity` was malformed, so the
    ///      attacker could reenter from one into the other. We mirror
    ///      that by having BOTH functions read+write the same state.
    function removeLiquidityImbalance(uint256 amount, uint256 minOut) external {
        require(amount >= minOut, "slippage");
        uint256 balance = balances[msg.sender];
        require(balance >= amount, "insufficient");

        // again — external call before bookkeeping
        (bool ok, ) = msg.sender.call{value: amount}("");
        require(ok, "transfer failed");

        balances[msg.sender] = balance - amount;
        totalSupply -= amount;
    }

    receive() external payable {}
}
