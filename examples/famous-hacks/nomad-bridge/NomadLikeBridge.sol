// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/// @title NomadLikeBridge — DELIBERATELY VULNERABLE for Sigil demo
/// @notice A simplified Solidity port of the bug that drained the Nomad
///         bridge in August 2022. Loss: ~$190M, in a chaotic free-for-all
///         where any user could copy-paste an exploit transaction with
///         only the recipient address swapped.
///
///         Root cause: a routine upgrade initialized the trusted root
///         hash to bytes32(0). Combined with the message-validation
///         function pre-marking messages as "proven" by setting the
///         entry to a non-zero value, the result was that ANY message
///         hash became proven by default — because every entry in the
///         `messages` mapping defaulted to bytes32(0) and was then
///         compared to the trusted root which was ALSO bytes32(0).
///
///         The exploit was just: submit a message with arbitrary recipient
///         and amount, the require check passes trivially, funds released.
///
///         Real-world write-up:
///         - https://medium.com/coinmonks/the-nomad-bridge-hack-a-deeper-dive-deb05761d27
///         - https://twitter.com/samczsun/status/1554252024723546112
///
///         Do NOT deploy.
contract NomadLikeBridge {
    bytes32 public confirmedRoot;
    mapping(bytes32 => bytes32) public messages;
    bool public initialized;

    event Sent(bytes32 indexed messageHash, address indexed recipient, uint256 amount);
    event Processed(bytes32 indexed messageHash, address indexed recipient, uint256 amount);

    /// @dev VULNERABILITY 1: initialize() can be called multiple times
    ///      because there's no `require(!initialized, ...)` and `initialized`
    ///      is never flipped to true. Combined with the bug below, this
    ///      lets anyone reset confirmedRoot to bytes32(0).
    function initialize(bytes32 _confirmedRoot) external {
        confirmedRoot = _confirmedRoot;
        // ⚠ missing: require(!initialized, "already initialized");
        // ⚠ missing: initialized = true;
    }

    function send(address recipient, uint256 amount) external payable {
        bytes32 messageHash = keccak256(abi.encode(recipient, amount, block.number));
        emit Sent(messageHash, recipient, amount);
    }

    /// @dev VULNERABILITY 2: the actual Nomad bug.
    ///
    ///      `messages[h]` defaults to bytes32(0) for any hash that has
    ///      never been seen. After a routine upgrade set `confirmedRoot`
    ///      to bytes32(0), the require(...) check below passes trivially
    ///      for ANY hash because both sides equal bytes32(0).
    ///
    ///      The fix would be:
    ///        - explicit `require(messages[h] != bytes32(0))` to ensure
    ///          the message has been previously proven, OR
    ///        - never let confirmedRoot be initialized to zero
    function process(bytes32 messageHash, address recipient, uint256 amount) external {
        require(
            keccak256(abi.encode(messageHash)) == confirmedRoot ||
                messages[messageHash] == confirmedRoot,
            "message not proven"
        );

        // ⚠ both sides become bytes32(0) when confirmedRoot is zeroed → always passes
        // attacker calls with arbitrary recipient + amount → funds released

        messages[messageHash] = confirmedRoot;
        _release(recipient, amount);
        emit Processed(messageHash, recipient, amount);
    }

    function _release(address recipient, uint256 amount) internal {
        (bool ok, ) = recipient.call{value: amount}("");
        require(ok, "release failed");
    }

    receive() external payable {}
}
