// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/// @title WormholeLikeBridge — DELIBERATELY VULNERABLE for Sigil demo
/// @notice A simplified Solidity port of the bug pattern that allowed
///         the Wormhole bridge attacker to mint 120,000 wETH out of thin
///         air on Solana in February 2022. Loss: ~$325M.
///
///         Original root cause: the bridge's `verify_signatures` function
///         on Solana used a deprecated, lenient signature checker. The
///         attacker forged a `complete_wrapped` message claiming a 120k
///         ETH lock on Ethereum and the bridge minted matching wETH on
///         Solana without ever validating the message's authenticity.
///
///         Real-world write-ups:
///         - https://medium.com/extropy-io/solanas-wormhole-hack-post-mortem-analysis-3b68b9e88e13
///         - https://samczsun.com/the-design-flaw-in-the-wormhole-attack/
///
///         The Solidity port below collapses the cross-chain flow into a
///         single contract and demonstrates the same class of bug: a
///         bridge endpoint that mints tokens without properly verifying
///         the signature chain.
///
///         Do NOT deploy.
contract WormholeLikeBridge {
    address public guardian;
    mapping(bytes32 => bool) public processedMessages;

    event Locked(address indexed user, uint256 amount, bytes32 indexed nonce);
    event Minted(address indexed recipient, uint256 amount, bytes32 indexed sourceTxHash);

    constructor(address _guardian) {
        guardian = _guardian;
    }

    function lock(bytes32 nonce) external payable {
        emit Locked(msg.sender, msg.value, nonce);
    }

    /// @dev VULNERABILITY: signature verification is missing or trivially
    ///      bypassable. The original bug used `load_instruction_at` with
    ///      no precondition check, allowing the attacker to point at a
    ///      non-secp256k1 instruction. The Solidity equivalent: only check
    ///      that v/r/s are non-zero, never actually run ecrecover against
    ///      the expected guardian.
    ///
    ///      An attacker can submit a forged VAA-style message with any
    ///      values and the contract mints freely.
    function complete(
        address recipient,
        uint256 amount,
        bytes32 sourceTxHash,
        uint8 v,
        bytes32 r,
        bytes32 s
    ) external {
        require(!processedMessages[sourceTxHash], "already processed");

        // ⚠ this looks like a check, but it never validates the message
        //   payload against the signature. Just non-zero defensive logic.
        require(v == 27 || v == 28, "bad v");
        require(r != bytes32(0), "bad r");
        require(s != bytes32(0), "bad s");

        // missing: bytes32 hash = keccak256(abi.encodePacked(recipient, amount, sourceTxHash));
        // missing: address signer = ecrecover(hash, v, r, s);
        // missing: require(signer == guardian, "invalid signature");

        processedMessages[sourceTxHash] = true;
        _mint(recipient, amount);
        emit Minted(recipient, amount, sourceTxHash);
    }

    /// @dev VULNERABILITY: anyone can rotate the guardian without proof.
    ///      The original Wormhole bug had a related access-control gap
    ///      in the upgrade authority. We model it here.
    function setGuardian(address newGuardian) external {
        guardian = newGuardian;
    }

    function _mint(address recipient, uint256 amount) internal {
        // simplified: in reality this would mint wrapped tokens
        // for the demo, just emit an event
        recipient;
        amount;
    }
}
