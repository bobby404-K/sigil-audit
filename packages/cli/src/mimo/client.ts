/**
 * MiMo API client — handles requests to Xiaomi MiMo (or any OpenAI-compatible) chat endpoint.
 *
 * Falls back to MOCK MODE when SIGIL_MOCK=1 (or no API key set), useful for:
 *   - local dev without burning tokens
 *   - demo runs before getting Xiaomi credit
 *   - CI tests
 */

import { TokenUsage } from "../types.js";

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface ChatRequest {
  messages: ChatMessage[];
  temperature?: number;
  maxTokens?: number;
  responseFormat?: "text" | "json_object";
}

export interface ChatResponse {
  content: string;
  usage: TokenUsage;
  model: string;
}

export interface MimoClientOptions {
  apiKey?: string;
  baseUrl?: string;
  model?: string;
  mock?: boolean;
}

const DEFAULT_BASE_URL = "https://platform.xiaomimimo.com/v1";
const DEFAULT_MODEL = "mimo-v2.5-pro";

export class MimoClient {
  private apiKey: string | undefined;
  private baseUrl: string;
  private model: string;
  private mock: boolean;

  constructor(options: MimoClientOptions = {}) {
    this.apiKey = options.apiKey ?? process.env.MIMO_API_KEY;
    this.baseUrl = options.baseUrl ?? process.env.MIMO_BASE_URL ?? DEFAULT_BASE_URL;
    this.model = options.model ?? process.env.MIMO_MODEL ?? DEFAULT_MODEL;
    this.mock =
      options.mock ?? (process.env.SIGIL_MOCK === "1" || !this.apiKey);
  }

  isMock(): boolean {
    return this.mock;
  }

  getModel(): string {
    return this.model;
  }

  async chat(req: ChatRequest): Promise<ChatResponse> {
    if (this.mock) {
      return this.mockChat(req);
    }

    const resp = await fetch(`${this.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: this.model,
        messages: req.messages,
        temperature: req.temperature ?? 0.2,
        max_tokens: req.maxTokens ?? 4096,
        ...(req.responseFormat === "json_object" && {
          response_format: { type: "json_object" },
        }),
      }),
    });

    if (!resp.ok) {
      const errText = await resp.text();
      throw new Error(`MiMo API error ${resp.status}: ${errText}`);
    }

    const data = (await resp.json()) as {
      choices: { message: { content: string } }[];
      usage: { prompt_tokens: number; completion_tokens: number; total_tokens: number };
      model: string;
    };

    return {
      content: data.choices[0]?.message?.content ?? "",
      usage: {
        promptTokens: data.usage.prompt_tokens,
        completionTokens: data.usage.completion_tokens,
        totalTokens: data.usage.total_tokens,
      },
      model: data.model,
    };
  }

  /**
   * Mock response for offline / demo mode.
   * Returns a realistic-looking JSON audit response based on the prompt.
   */
  private async mockChat(req: ChatRequest): Promise<ChatResponse> {
    // simulate latency
    await new Promise((r) => setTimeout(r, 300 + Math.random() * 800));

    const userMsg = req.messages.find((m) => m.role === "user")?.content ?? "";

    // Look for clues in the user prompt to emit realistic findings.
    // We hand-craft mock findings for the bundled vulnerable example contracts
    // so that demos look real even without a MiMo API key.
    const findings = inferMockFindings(userMsg);

    const content = JSON.stringify({ findings });
    const promptTokens = Math.ceil(userMsg.length / 4);
    const completionTokens = Math.ceil(content.length / 4);

    return {
      content,
      usage: {
        promptTokens,
        completionTokens,
        totalTokens: promptTokens + completionTokens,
      },
      model: `${this.model} (mock)`,
    };
  }
}

function inferMockFindings(prompt: string): unknown[] {
  // Extract the SOURCE portion (everything after the marker) so we don't
  // false-match on the pass charter, which itself mentions every vuln class.
  const sourcePart = prompt.split(/SOURCE \(line numbers prefixed\):\n/)[1] ?? "";

  // Extract the file name from "FILE: <path>" line.
  const fileLine = prompt.match(/^FILE:\s*(.+)$/m);
  const filePath = fileLine?.[1]?.trim() ?? "";
  const fileName = filePath.split("/").pop() ?? "";

  // Detect which pass we're in from the charter (first instruction line).
  const isVuln = /SECURITY VULNERABILITIES only/i.test(prompt);
  const isGas = /GAS OPTIMIZATION/i.test(prompt);
  const isBest = /CODE QUALITY & BEST-PRACTICES/i.test(prompt);

  const findings: unknown[] = [];

  // ----- Vulnerability pass -----
  if (isVuln) {
    if (fileName === "Reentrancy.sol" && /msg\.sender\.call\{value/.test(sourcePart)) {
      findings.push({
        severity: "critical",
        category: "vulnerability",
        title: "Reentrancy in withdraw()",
        description:
          "External call is made before the state update, letting the recipient re-enter `withdraw` and drain funds. Classic CEI-pattern violation.",
        line: 24,
        endLine: 28,
        suggestedFix:
          "Apply Checks-Effects-Interactions: update `balances[msg.sender]` BEFORE the external call, or wrap with OpenZeppelin's ReentrancyGuard.",
        references: ["https://swcregistry.io/docs/SWC-107"],
      });
    }

    if (fileName === "UncheckedTransfer.sol") {
      findings.push({
        severity: "high",
        category: "vulnerability",
        title: "Unchecked ERC20 transfer return value (lend)",
        description:
          "Tokens like USDT, BNB and OMG return false on failure instead of reverting. The unchecked `transfer()` here could silently fail while state has already moved.",
        line: 27,
        suggestedFix: "Use OpenZeppelin SafeERC20.safeTransfer().",
        references: ["https://swcregistry.io/docs/SWC-104"],
      });
      findings.push({
        severity: "high",
        category: "vulnerability",
        title: "Unchecked ERC20 transferFrom return value (repay)",
        description:
          "transferFrom return value not checked. A malicious or non-standard token can claim repayment was successful while no tokens moved.",
        line: 32,
        suggestedFix: "Use SafeERC20.safeTransferFrom().",
        references: ["https://swcregistry.io/docs/SWC-104"],
      });
      findings.push({
        severity: "medium",
        category: "vulnerability",
        title: "Unbounded loop in batchLend (DoS risk)",
        description:
          "Looping over a user-supplied array without an upper bound makes the function DoS-able if the borrower list is large enough to exhaust gas.",
        line: 39,
        endLine: 42,
        suggestedFix: "Cap the iteration count or move to a pull-based pattern.",
        references: ["https://swcregistry.io/docs/SWC-128"],
      });
    }

    if (fileName === "AccessControl.sol") {
      findings.push({
        severity: "critical",
        category: "vulnerability",
        title: "Missing access control on setOwner — ownership hijack",
        description:
          "setOwner has no `onlyOwner` modifier. Any address can call this and seize the contract.",
        line: 23,
        endLine: 26,
        suggestedFix: "Add `onlyOwner` to setOwner. Consider 2-step ownership (Ownable2Step).",
        references: ["https://swcregistry.io/docs/SWC-105"],
      });
      findings.push({
        severity: "critical",
        category: "vulnerability",
        title: "Missing access control on withdraw — funds drainable",
        description:
          "withdraw moves ETH to an arbitrary address but has no `onlyOwner`. Anyone can drain the treasury.",
        line: 29,
        endLine: 34,
        suggestedFix: "Add `onlyOwner` to withdraw.",
        references: ["https://swcregistry.io/docs/SWC-105"],
      });
    }

    // ----- Famous hacks fixtures -----

    if (fileName === "CurveLikePool.sol") {
      findings.push({
        severity: "critical",
        category: "vulnerability",
        title: "Reentrancy in removeLiquidity — drains pool repeatedly",
        description:
          "External ETH transfer happens before `balances[msg.sender]` is decremented. A malicious receiver re-enters via fallback and drains the pool. Same class as the July 2023 Curve incident (~$73M lost).",
        line: 56,
        endLine: 64,
        suggestedFix:
          "Apply CEI: decrement balance BEFORE the external call. Or wrap with OpenZeppelin ReentrancyGuard. Cross-function reentrancy across `removeLiquidity` and `removeLiquidityImbalance` also needs to share the same guard.",
        references: [
          "https://swcregistry.io/docs/SWC-107",
          "https://hackmd.io/@vyperlang/HJUgNMhs2",
        ],
      });
      findings.push({
        severity: "critical",
        category: "vulnerability",
        title: "Cross-function reentrancy in removeLiquidityImbalance",
        description:
          "Same CEI violation pattern as removeLiquidity. Without a shared reentrancy guard, an attacker can pivot between the two functions to drain liquidity in a single transaction.",
        line: 75,
        endLine: 82,
        suggestedFix:
          "Add a shared `nonReentrant` modifier covering both `removeLiquidity` and `removeLiquidityImbalance`. Update state before any external call.",
        references: ["https://swcregistry.io/docs/SWC-107"],
      });
    }

    if (fileName === "WormholeLikeBridge.sol") {
      findings.push({
        severity: "critical",
        category: "vulnerability",
        title: "Signature verification missing — unlimited mint",
        description:
          "complete() accepts a v/r/s signature triple but never runs ecrecover or compares the recovered signer to the trusted guardian. An attacker submits any forged values and the bridge mints wrapped tokens out of thin air. This is the exact bug class behind the $325M Wormhole exploit (Feb 2022).",
        line: 50,
        endLine: 65,
        suggestedFix:
          "Compute `bytes32 hash = keccak256(abi.encodePacked(recipient, amount, sourceTxHash));`, then `require(ecrecover(hash, v, r, s) == guardian, \"invalid signature\");` BEFORE minting.",
        references: [
          "https://swcregistry.io/docs/SWC-117",
          "https://samczsun.com/the-design-flaw-in-the-wormhole-attack/",
        ],
      });
      findings.push({
        severity: "critical",
        category: "vulnerability",
        title: "Missing access control on setGuardian — total takeover",
        description:
          "setGuardian() has no access modifier. Any address can rotate the trusted guardian to one they control, then forge signatures and mint at will.",
        line: 71,
        endLine: 73,
        suggestedFix:
          "Add `onlyOwner` (or governance multisig) to setGuardian. Better: use a 2-step rotation with timelock.",
        references: ["https://swcregistry.io/docs/SWC-105"],
      });
    }

    if (fileName === "NomadLikeBridge.sol") {
      findings.push({
        severity: "critical",
        category: "vulnerability",
        title: "process() — message proven trivially when confirmedRoot is zero",
        description:
          "When confirmedRoot is set to bytes32(0) by a routine upgrade, the require check passes trivially because `messages[h]` defaults to bytes32(0) for any unseen hash. ANY message becomes proven. This is the exact bug behind the $190M Nomad exploit (Aug 2022).",
        line: 53,
        endLine: 64,
        suggestedFix:
          "Guard the require with `require(messages[messageHash] != bytes32(0), \"message not proven\")`. Reject any state where confirmedRoot equals bytes32(0). Add explicit `initialized` flag and a non-zero invariant.",
        references: [
          "https://medium.com/coinmonks/the-nomad-bridge-hack-a-deeper-dive-deb05761d27",
        ],
      });
      findings.push({
        severity: "critical",
        category: "vulnerability",
        title: "initialize() can be called repeatedly — root reset attack",
        description:
          "initialize() never sets `initialized = true` and has no `require(!initialized)` guard. Anyone can re-initialize the contract with bytes32(0) as confirmedRoot, enabling the message-bypass above.",
        line: 39,
        endLine: 43,
        suggestedFix:
          "Add `require(!initialized, \"already initialized\");` and set `initialized = true;` at the end. Use an initializer modifier (e.g., OpenZeppelin Initializable).",
        references: ["https://swcregistry.io/docs/SWC-118"],
      });
    }
  }

  // ----- Gas pass -----
  if (isGas) {
    if (fileName === "UncheckedTransfer.sol" && /borrowers\.length/.test(sourcePart)) {
      findings.push({
        severity: "medium",
        category: "gas-optimization",
        title: "Loop reads array.length on each iteration",
        description:
          "Reading `borrowers.length` in the for-loop condition costs SLOAD/MLOAD gas every iteration. Cache it once.",
        line: 39,
        suggestedFix:
          "Replace `for (uint i; i < borrowers.length; ++i)` with `uint len = borrowers.length; for (uint i; i < len; ++i)`.",
      });
    }
  }

  // ----- Best-practices pass -----
  if (isBest) {
    if (/pragma solidity \^/.test(sourcePart)) {
      findings.push({
        severity: "low",
        category: "best-practice",
        title: "Floating pragma",
        description:
          "The `^` caret allows minor compiler version drift. For production, lock to one exact version that has been tested.",
        line: 2,
        suggestedFix: "Use `pragma solidity 0.8.24;` (or your exact target).",
        references: ["https://swcregistry.io/docs/SWC-103"],
      });
    }
  }

  return findings;
}
