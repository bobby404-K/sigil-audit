// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

interface IERC20 {
    function transfer(address to, uint256 amount) external returns (bool);
    function transferFrom(address from, address to, uint256 amount) external returns (bool);
}

/// @title LoanPool — DELIBERATELY VULNERABLE for Sigil demo
/// @notice Multiple unchecked ERC20 return values. Tokens like USDT, BNB,
///         and OMG return false on failure instead of reverting — silent failures.
contract LoanPool {
    IERC20 public token;
    address public owner;

    mapping(address => uint256) public loans;

    constructor(address _token) {
        token = IERC20(_token);
        owner = msg.sender;
    }

    /// @dev VULNERABILITY: token.transfer return value not checked
    function lend(address borrower, uint256 amount) external {
        require(msg.sender == owner, "not owner");
        loans[borrower] += amount;
        token.transfer(borrower, amount); // ⚠ unchecked
    }

    /// @dev VULNERABILITY: token.transferFrom return value not checked
    function repay(uint256 amount) external {
        token.transferFrom(msg.sender, address(this), amount); // ⚠ unchecked
        loans[msg.sender] -= amount;
    }

    /// @dev VULNERABILITY: loop reads array.length each iteration (gas inefficiency)
    function batchLend(address[] calldata borrowers, uint256 amount) external {
        require(msg.sender == owner, "not owner");
        for (uint256 i = 0; i < borrowers.length; i++) {
            loans[borrowers[i]] += amount;
            token.transfer(borrowers[i], amount); // ⚠ unchecked + unbounded loop DoS
        }
    }
}
