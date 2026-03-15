export interface ReviewCodeInput {
  code: string;
  language: string;
  context?: string;
}

export interface Finding {
  severity: "critical" | "high" | "medium" | "low" | "info";
  line: number | null;
  issue: string;
  suggestion: string;
  category: "bug" | "security" | "anti-pattern" | "performance";
}

export interface ReviewCodeOutput {
  findings: Finding[];
  summary: string;
  overall_quality: "good" | "acceptable" | "needs-work" | "critical-issues";
}
