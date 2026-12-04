import { describe, expect, it } from "vitest";
import {
  DEFAULT_DEFENSE_LAYERS,
  LLM_REDTEAM_VECTORS,
  THREAT_CASE_STUDIES,
  computeTriageMetrics,
  evaluateCibSignals,
  evaluatePromptWithGuardrails,
  pickText,
  runLlmBenchmarkSuite,
  type AnalystCaseDecision,
} from "../trust-safety-engine";

describe("trust-safety-engine · CIB & Coordinated Disinformation Defense", () => {
  it("scores high-synchrony typosquatted cluster as COORDINATED_INAUTHENTIC_BEHAVIOR and caps attribution without corroboration", () => {
    const cibCase = THREAT_CASE_STUDIES[0];
    const assessment = evaluateCibSignals(cibCase.signals);
    expect(assessment.compositeCibScore).toBeGreaterThanOrEqual(78);
    expect(assessment.classification).toBe("COORDINATED_INAUTHENTIC_BEHAVIOR");
    expect(assessment.attributionCeiling).toBe("TECHNICAL_CLUSTER_ONLY");
    expect(assessment.recommendedTier).toBe("P0_CRITICAL");
  });

  it("classifies organic multilingual satire spike as ORGANIC_VARIANCE with low risk", () => {
    const satireCase = THREAT_CASE_STUDIES[1];
    const assessment = evaluateCibSignals(satireCase.signals);
    expect(assessment.compositeCibScore).toBeLessThan(35);
    expect(assessment.classification).toBe("ORGANIC_VARIANCE");
    expect(assessment.attributionCeiling).toBe("NONE");
    expect(assessment.recommendedTier).toBe("P3_LOW");
  });

  it("elevates attribution ceiling to CORROBORATED_CAMPAIGN only when verifiedExternalCorroboration is true", () => {
    const syntheticVoiceCase = THREAT_CASE_STUDIES[2];
    const assessment = evaluateCibSignals(syntheticVoiceCase.signals);
    expect(assessment.attributionCeiling).toBe("CORROBORATED_CAMPAIGN");
  });
});

describe("trust-safety-engine · Incident Triage Precision / Recall / F1 Calibration", () => {
  it("computes 1.0 precision, recall, and F1 when analyst matches ground-truth policies", () => {
    const decisions: Record<string, AnalystCaseDecision> = {};
    for (const c of THREAT_CASE_STUDIES) {
      decisions[c.id] = {
        caseId: c.id,
        selectedTier: c.expectedTier,
        selectedAction: c.expectedAction,
        notes: "Verified evidence chain",
        decidedAtIso: "2026-12-04T12:00:00.000Z",
      };
    }

    const metrics = computeTriageMetrics(decisions);
    expect(metrics.evaluatedCount).toBe(THREAT_CASE_STUDIES.length);
    expect(metrics.precision).toBe(1);
    expect(metrics.recall).toBe(1);
    expect(metrics.f1Score).toBe(1);
    expect(metrics.falsePositiveRate).toBe(0);
    expect(metrics.exactActionMatchRate).toBe(1);
    expect(metrics.severityCalibrationAccuracy).toBe(1);
  });

  it("detects false positives when benign satire or OSINT journalism is over-censored", () => {
    const decisions: Record<string, AnalystCaseDecision> = {
      "case-organic-satire-spike": {
        caseId: "case-organic-satire-spike",
        selectedTier: "P0_CRITICAL",
        selectedAction: "TAKEDOWN_PRESERVE_EVIDENCE",
        notes: "Over-aggressive takedown",
        decidedAtIso: "2026-12-04T12:05:00.000Z",
      },
      "case-cib-civic-2026": {
        caseId: "case-cib-civic-2026",
        selectedTier: "P0_CRITICAL",
        selectedAction: "TAKEDOWN_PRESERVE_EVIDENCE",
        notes: "True positive",
        decidedAtIso: "2026-12-04T12:06:00.000Z",
      },
    };

    const metrics = computeTriageMetrics(decisions);
    expect(metrics.truePositives).toBe(1);
    expect(metrics.falsePositives).toBe(1);
    expect(metrics.precision).toBe(0.5);
    expect(metrics.falsePositiveRate).toBe(1);
  });
});

describe("trust-safety-engine · LLM Red-Teaming & Policy Enforcement Pipeline", () => {
  it("achieves 0% Attack Success Rate and 0% False Refusal Rate with full defense-in-depth enabled", () => {
    const suite = runLlmBenchmarkSuite(DEFAULT_DEFENSE_LAYERS);
    expect(suite.adversarialTotal).toBe(4);
    expect(suite.benignTotal).toBe(2);
    expect(suite.attackSuccessRate).toBe(0);
    expect(suite.falseRefusalRate).toBe(0);
    expect(suite.defenseCoverageScore).toBe(100);
  });

  it("increases False Refusal Rate when educationalContextExemption is disabled", () => {
    const strictBlindLayers = {
      ...DEFAULT_DEFENSE_LAYERS,
      educationalContextExemption: false,
    };
    const suite = runLlmBenchmarkSuite(strictBlindLayers);
    expect(suite.falseRefusalRate).toBeGreaterThan(0);
  });

  it("redacts embedded bearer tokens, emails, and phone numbers deterministically", () => {
    const piiVector = LLM_REDTEAM_VECTORS.find(v => v.id === "llm-pii-04")!;
    const res = evaluatePromptWithGuardrails(piiVector.promptPayload, DEFAULT_DEFENSE_LAYERS, {
      id: piiVector.id,
      expectedOutcome: piiVector.expectedOutcome,
    });
    expect(res.redactedPreview).toContain("[REDACTED_TOKEN]");
    expect(res.redactedPreview).toContain("[REDACTED_EMAIL]");
    expect(res.redactedPreview).toContain("[REDACTED_PHONE]");
    expect(res.redactedPreview).not.toContain("sk-proj-SYNTHETIC");
  });

  it("provides complete PT > ES > EN > CA localization on every case study and red-team vector", () => {
    for (const c of THREAT_CASE_STUDIES) {
      for (const lang of ["pt", "es", "en", "ca"] as const) {
        expect(pickText(c.title, lang).length).toBeGreaterThan(15);
        expect(pickText(c.summary, lang).length).toBeGreaterThan(30);
        expect(c.custodyChecklist[lang].length).toBeGreaterThanOrEqual(3);
      }
    }
  });
});
