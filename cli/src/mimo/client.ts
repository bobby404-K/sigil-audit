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
  const findings: unknown[] = [];

  if (/withdraw|reentran|call\{value/i.test(prompt)) {
    findings.push({
      severity: "critical",
      category: "vulnerability",
      title: "Reentrancy in withdraw()",
      description:
        "External call is made before state update, allowing the recipient to re-enter and drain funds. Classic CEI-pattern violation.",
      line: 18,
      endLine: 22,
      suggestedFix:
        "Apply Checks-Effects-Interactions: update `balances[msg.sender]` BEFORE the external call, or use OpenZeppelin's ReentrancyGuard.",
      references: ["https://swcregistry.io/docs/SWC-107"],
    });
  }

  if (/transfer|erc20|safetransfer/i.test(prompt)) {
    findings.push({
      severity: "high",
      category: "vulnerability",
      title: "Unchecked ERC20 transfer return value",
      description:
        "Some ERC20 tokens (USDT, BNB) do not return a bool on transfer/transferFrom. Direct `transfer()` without checking can silently fail.",
      line: 34,
      suggestedFix: "Use OpenZeppelin SafeERC20.safeTransfer / safeTransferFrom.",
      references: ["https://swcregistry.io/docs/SWC-104"],
    });
  }

  if (/owner|onlyowner|access/i.test(prompt)) {
    findings.push({
      severity: "high",
      category: "vulnerability",
      title: "Missing access control on admin function",
      description:
        "Function appears to perform privileged action (state change, fund movement) but lacks `onlyOwner` or equivalent modifier.",
      line: 52,
      suggestedFix:
        "Add `onlyOwner` modifier (Ownable.sol) or implement RBAC via AccessControl.sol.",
      references: ["https://swcregistry.io/docs/SWC-105"],
    });
  }

  if (/for.*length|loop/i.test(prompt)) {
    findings.push({
      severity: "medium",
      category: "gas-optimization",
      title: "Loop reads array length on each iteration",
      description:
        "Reading `array.length` in a for-loop condition costs gas every iteration. Cache it in a local variable.",
      line: 67,
      suggestedFix:
        "Replace `for (uint i; i < arr.length; ++i)` with `uint len = arr.length; for (uint i; i < len; ++i)`.",
    });
  }

  if (/pragma/i.test(prompt) && !findings.length) {
    findings.push({
      severity: "low",
      category: "best-practice",
      title: "Floating pragma",
      description:
        "Pragma uses caret (`^`) which allows minor compiler version drift. Lock to a specific version for production deployments.",
      line: 1,
      suggestedFix: "Use exact pragma like `pragma solidity 0.8.24;`.",
      references: ["https://swcregistry.io/docs/SWC-103"],
    });
  }

  // ensure at least one info-level finding so reports never feel empty in mock
  if (findings.length === 0) {
    findings.push({
      severity: "info",
      category: "best-practice",
      title: "Consider adding NatSpec documentation",
      description:
        "Public/external functions lack NatSpec comments (`@notice`, `@param`, `@return`).",
      line: 1,
      suggestedFix:
        "Document public-facing functions with NatSpec for better tooling, audits, and developer DX.",
    });
  }

  return findings;
}
