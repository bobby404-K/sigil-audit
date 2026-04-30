// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/// @title Treasury — DELIBERATELY VULNERABLE for Sigil demo
/// @notice Missing access control on critical admin functions.
///         Anyone can drain the contract or hijack ownership.
contract Treasury {
    address public owner;

    event OwnershipTransferred(address indexed prev, address indexed next);
    event Withdrawn(address indexed to, uint256 amount);

    constructor() {
        owner = msg.sender;
    }

    modifier onlyOwner() {
        require(msg.sender == owner, "not owner");
        _;
    }

    /// @dev VULNERABILITY: no onlyOwner — anyone can take ownership
    function setOwner(address newOwner) external {
        emit OwnershipTransferred(owner, newOwner);
        owner = newOwner;
    }

    /// @dev VULNERABILITY: no onlyOwner — anyone can drain ETH
    function withdraw(address payable to, uint256 amount) external {
        require(amount <= address(this).balance, "insufficient balance");
        (bool ok, ) = to.call{value: amount}("");
        require(ok, "withdraw failed");
        emit Withdrawn(to, amount);
    }

    /// @dev OK: this one DOES have onlyOwner — for contrast
    function pauseProtocol() external onlyOwner {
        // intentionally empty
    }

    receive() external payable {}
}
