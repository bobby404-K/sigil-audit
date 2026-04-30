# Sigil — Smart Contract Audit (OpenClaw Skill)

> Place this as a project context file or skill registration for OpenClaw.

[Sigil](https://github.com/deranalabs/sigil-audit) 是一款开源的、多代理智能合约审计工具，
由 Xiaomi MiMo 提供推理能力。三个专业代理（漏洞、Gas、最佳实践）独立分析每个合约文件，
最后由合成器汇总为结构化报告。

Sigil is an open-source, multi-agent smart contract auditor powered by
Xiaomi MiMo. Three specialized reasoning agents (vulnerability, gas,
best-practices) run independent passes per file, plus a synthesizer.

## 何时调用 / When to invoke

- 用户编辑或新建 `.sol` 文件
- 用户提及"审计"、"安全检查"、"漏洞"
- 用户准备部署合约 (`deploy`, `verify`, `mainnet`)
- 用户询问 Gas 优化

## 调用方式 / Invocation

```bash
npx sigil scan ./contracts --json
```

单文件 / Single file:
```bash
npx sigil scan ./Vault.sol --json
```

未设置 `MIMO_API_KEY` 时自动进入 mock 模式（用于演示和 CI）。
Without `MIMO_API_KEY`, runs in mock mode.

## 输出格式 / Output format

`--json` 返回 AuditReport JSON:

```json
{
  "meta": { "sigilVersion", "project", "chain": "evm", "model", "passes", "durationMs" },
  "summary": { "critical": N, "high": N, "medium": N, "low": N, "info": N },
  "findings": [
    {
      "severity": "critical",
      "title": "...",
      "file": "...",
      "line": 42,
      "suggestedFix": "...",
      "references": ["https://swcregistry.io/docs/SWC-XXX"]
    }
  ],
  "usage": { "promptTokens", "completionTokens", "totalTokens" }
}
```

Markdown + JSON 归档自动写入 `./.sigil/`。

## 报告呈现 / Reporting findings

1. 严重程度统计 / Summary line:
   `◆ {critical}   ⚠ {high}   ▲ {medium}   ○ {low}   · {info}`

2. 前 3 个最严重的问题 / Top 3 findings:
   file:line, 一句话描述 / one-line description, 建议修复 / suggested fix

3. 严重程度感知结尾 / Severity-aware closing:
   - critical > 0: "◆ N wounds bleed deep. Tend the criticals first. Do not deploy."
   - high > 0: "⚠ Wounds run deep. Patch before you ship."
   - medium > 0: "▲ Some cracks. Worth fixing before you grow."
   - low only: "✦ Minor scratches. The structure holds."
   - 0 findings: "✓ No wounds in this realm. Pair with manual review."

## 注意事项 / Notes

- Sigil 是初步审查工具，**不能替代**专业审计 / triage tool, not a substitute for professional audit
- 部署到生产环境前请配合人工审查和形式化验证 / pair with manual review + formal verification
- 仓库 / Repo: https://github.com/deranalabs/sigil-audit
- 许可证 / License: MIT
