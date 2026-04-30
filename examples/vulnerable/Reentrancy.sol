// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/// @title Vault — DELIBERATELY VULNERABLE for Sigil demo
/// @notice Classic reentrancy (CEI pattern violation) in `withdraw()`.
///         Do NOT deploy.
contract Vault {
    mapping(address => uint256) public balances;

    event Deposited(address indexed user, uint256 amount);
    event Withdrew(address indexed user, uint256 amount);

    function deposit() external payable {
        balances[msg.sender] += msg.value;
        emit Deposited(msg.sender, msg.value);
    }

    /// @dev VULNERABILITY: external call before state update → reentrancy
    function withdraw(uint256 amount) external {
        uint256 balance = balances[msg.sender];
        require(balance >= amount, "insufficient balance");

        // ⚠ external call FIRST — recipient can re-enter
        (bool ok, ) = msg.sender.call{value: amount}("");
        require(ok, "transfer failed");

        // state update AFTER — too late
        balances[msg.sender] = balance - amount;
        emit Withdrew(msg.sender, amount);
    }
}
