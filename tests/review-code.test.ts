import { describe, it, expect, vi, beforeEach } from "vitest";
import { readFileSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname2 = dirname(fileURLToPath(import.meta.url));

const { createMock } = vi.hoisted(() => {
  const createMock = vi.fn();
  return { createMock };
});

vi.mock("@anthropic-ai/sdk", () => {
  return {
    default: class Anthropic {
      messages = { create: createMock };
    },
  };
});

import { handleReviewCode } from "../src/tools/review-code.js";
import type { ReviewCodeOutput } from "../src/types/index.js";

function loadFixture(name: string): string {
  return readFileSync(join(__dirname2, "fixtures", name), "utf-8");
}

function mockResponse(output: ReviewCodeOutput) {
  createMock.mockResolvedValueOnce({
    content: [{ type: "text", text: JSON.stringify(output) }],
  });
}

describe("review_code", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns no findings for clean code", async () => {
    const fixture = loadFixture("clean_api_route.ts");
    const expected: ReviewCodeOutput = {
      findings: [],
      summary: "Clean, well-structured API route with proper input validation and error handling.",
      overall_quality: "good",
    };
    mockResponse(expected);

    const result = await handleReviewCode({
      code: fixture,
      language: "typescript",
      context: "Express API route for creating users",
    });

    expect(result.findings).toHaveLength(0);
    expect(result.overall_quality).toBe("good");
  });

  it("detects SQL injection in Python code", async () => {
    const fixture = loadFixture("sql_injection.py");
    const expected: ReviewCodeOutput = {
      findings: [
        {
          severity: "critical",
          line: 6,
          issue: "SQL injection via string concatenation in query construction",
          suggestion: 'Use parameterized queries: cursor.execute("SELECT * FROM users WHERE username = ?", (username,))',
          category: "security",
        },
        {
          severity: "critical",
          line: 14,
          issue: "SQL injection via f-string in query construction",
          suggestion: 'Use parameterized queries: cursor.execute("SELECT * FROM products WHERE name LIKE ?", (f"%{search_term}%",))',
          category: "security",
        },
      ],
      summary: "Critical SQL injection vulnerabilities found in both functions.",
      overall_quality: "critical-issues",
    };
    mockResponse(expected);

    const result = await handleReviewCode({
      code: fixture,
      language: "python",
    });

    expect(result.findings.length).toBeGreaterThanOrEqual(1);
    expect(result.findings.some((f) => f.severity === "critical")).toBe(true);
    expect(result.findings.some((f) => f.category === "security")).toBe(true);
    expect(result.overall_quality).toBe("critical-issues");
  });

  it("detects missing auth in TypeScript routes", async () => {
    const fixture = loadFixture("missing_auth.ts");
    const expected: ReviewCodeOutput = {
      findings: [
        {
          severity: "high",
          line: 6,
          issue: "DELETE endpoint has no authentication or authorization middleware",
          suggestion: "Add authentication middleware before the handler",
          category: "security",
        },
        {
          severity: "high",
          line: 13,
          issue: "Billing data endpoint lacks authorization check",
          suggestion: "Verify req.user.id === req.params.id before returning billing data",
          category: "security",
        },
        {
          severity: "high",
          line: 20,
          issue: "Role update endpoint has no admin check",
          suggestion: "Add requireAdmin middleware to prevent privilege escalation",
          category: "security",
        },
      ],
      summary: "Multiple endpoints missing authentication and authorization checks.",
      overall_quality: "critical-issues",
    };
    mockResponse(expected);

    const result = await handleReviewCode({
      code: fixture,
      language: "typescript",
    });

    expect(result.findings.length).toBeGreaterThanOrEqual(1);
    expect(result.findings.some((f) => f.severity === "high" || f.severity === "critical")).toBe(true);
    expect(result.findings.some((f) => f.category === "security")).toBe(true);
  });

  it("detects N+1 query pattern in Python code", async () => {
    const fixture = loadFixture("n_plus_one.py");
    const expected: ReviewCodeOutput = {
      findings: [
        {
          severity: "medium",
          line: 7,
          issue: "N+1 query pattern: fetching books in a loop for each author",
          suggestion: "Use prefetch_related: Author.objects.prefetch_related('book_set').all()",
          category: "performance",
        },
        {
          severity: "medium",
          line: 17,
          issue: "N+1 query pattern: fetching order items in a loop for each order",
          suggestion: "Use prefetch_related or annotate with aggregation",
          category: "performance",
        },
      ],
      summary: "Two N+1 query patterns found that will cause performance degradation at scale.",
      overall_quality: "needs-work",
    };
    mockResponse(expected);

    const result = await handleReviewCode({
      code: fixture,
      language: "python",
    });

    expect(result.findings.length).toBeGreaterThanOrEqual(1);
    expect(result.findings.some((f) => f.category === "performance")).toBe(true);
  });

  it("detects eval usage in TypeScript code", async () => {
    const fixture = loadFixture("eval_usage.ts");
    const expected: ReviewCodeOutput = {
      findings: [
        {
          severity: "critical",
          line: 9,
          issue: "eval() with user-controlled input enables arbitrary code execution",
          suggestion: "Use a safe math expression parser like mathjs",
          category: "security",
        },
        {
          severity: "critical",
          line: 16,
          issue: "new Function() with user-controlled template enables code injection",
          suggestion: "Use a sandboxed template engine like handlebars",
          category: "security",
        },
      ],
      summary: "Critical code execution vulnerabilities via eval() and new Function().",
      overall_quality: "critical-issues",
    };
    mockResponse(expected);

    const result = await handleReviewCode({
      code: fixture,
      language: "typescript",
    });

    expect(result.findings.length).toBeGreaterThanOrEqual(1);
    expect(result.findings.some((f) => f.severity === "critical")).toBe(true);
    expect(result.findings.some((f) => f.category === "security")).toBe(true);
    expect(result.overall_quality).toBe("critical-issues");
  });

  it("validates output schema structure", async () => {
    const expected: ReviewCodeOutput = {
      findings: [
        {
          severity: "low",
          line: 1,
          issue: "Consider using const instead of let",
          suggestion: "Change let to const for variables that are never reassigned",
          category: "anti-pattern",
        },
      ],
      summary: "Minor style issues found.",
      overall_quality: "acceptable",
    };
    mockResponse(expected);

    const result = await handleReviewCode({
      code: "let x = 1;",
      language: "typescript",
    });

    expect(result).toHaveProperty("findings");
    expect(result).toHaveProperty("summary");
    expect(result).toHaveProperty("overall_quality");
    expect(Array.isArray(result.findings)).toBe(true);

    for (const finding of result.findings) {
      expect(finding).toHaveProperty("severity");
      expect(finding).toHaveProperty("line");
      expect(finding).toHaveProperty("issue");
      expect(finding).toHaveProperty("suggestion");
      expect(finding).toHaveProperty("category");
      expect(["critical", "high", "medium", "low", "info"]).toContain(finding.severity);
      expect(["bug", "security", "anti-pattern", "performance"]).toContain(finding.category);
    }

    expect(["good", "acceptable", "needs-work", "critical-issues"]).toContain(result.overall_quality);
  });
});
