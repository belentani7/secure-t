import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Download,
  FileCheck2,
  Lock,
  Network,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Terminal,
} from "lucide-react";
import { Link } from "wouter";
import SiteHeader from "../components/SiteHeader";
import { useTranslation } from "@/lib/i18n";
import {
  DEFAULT_DEFENSE_LAYERS,
  LLM_REDTEAM_VECTORS,
  THREAT_CASE_STUDIES,
  computeTriageMetrics,
  evaluateCibSignals,
  evaluatePromptWithGuardrails,
  pickText,
  resolveLabLang,
  runLlmBenchmarkSuite,
  type AnalystCaseDecision,
  type DefenseLayerConfig,
  type DisinfoSignalProfile,
  type EnforcementAction,
  type SeverityTier,
  type SupportedLabLang,
} from "../lib/trust-safety-engine";

const STORAGE_KEY = "secureT.trustSafetyLab.v1";

type TabId = "cib" | "triage" | "llm";

interface LabCopy {
  eyebrow: string;
  title: string;
  subtitle: string;
  architectNote: string;
  offlineBadge: string;
  tabCib: string;
  tabTriage: string;
  tabLlm: string;
  selectCase: string;
  loadPresetSignals: string;
  resetLab: string;
  exportAuditJson: string;
  telemetryHeader: string;
  signalCalibrator: string;
  burstSeconds: string;
  syncWindow: string;
  sharedInfra: string;
  ephemeralDomains: string;
  narrativeOverlap: string;
  bridgeDensity: string;
  corroborationToggle: string;
  cibComposite: string;
  temporalIdx: string;
  infraIdx: string;
  narrativeIdx: string;
  classificationLabel: string;
  attributionCeilingLabel: string;
  recommendedTierLabel: string;
  triageHeading: string;
  triageSub: string;
  severityLabel: string;
  actionLabel: string;
  notesLabel: string;
  notesPlaceholder: string;
  saveDecision: string;
  decisionSaved: string;
  expectedPolicy: string;
  custodyTitle: string;
  metricsPrecision: string;
  metricsRecall: string;
  metricsF1: string;
  metricsFpr: string;
  metricsEvaluated: string;
  llmHeading: string;
  llmSub: string;
  guardrailControls: string;
  asrLabel: string;
  frrLabel: string;
  coverageLabel: string;
  customPayloadLabel: string;
  loadVectorBtn: string;
  redactedOutputLabel: string;
  triggeredSignalsLabel: string;
  noSignalsTriggered: string;
  backCampus: string;
}

const COPY: Record<SupportedLabLang, LabCopy> = {
  pt: {
    eyebrow: "ARQUITETURA TRUST & SAFETY · THREAT INTEL · DEFESA DE IA",
    title: "Laboratório de Inteligência de Ameaças, Desinformação Coordenada & Red-Teaming de LLMs",
    subtitle:
      "Motor determinístico client-side projetado por Pedro Belentani (6+ anos em operações globais de Trust & Safety, escalonamento de incidentes críticos e defesa contra campanhas coordenadas). Zero chamadas externas simuladas: cada métrica é calculada sobre telemetria estruturada.",
    architectNote:
      "Rigor Analítico: Correlação técnica mede sincronia temporal e reutilização de infraestrutura (CIB/DISARM), nunca atribuindo autoria geopolítica sem corroboração independente verificada.",
    offlineBadge: "100% Determinístico & Offline-First · Zero Telemetria Externa",
    tabCib: "1. Defesa contra Desinformação (CIB)",
    tabTriage: "2. Triagem de Incidentes & Matriz F1",
    tabLlm: "3. LLM Red-Teaming & Guardrails",
    selectCase: "Selecionar caso de estudo operacional",
    loadPresetSignals: "Restaurar telemetria do caso",
    resetLab: "Limpar decisões locais",
    exportAuditJson: "Exportar Relatório Forense (JSON)",
    telemetryHeader: "Evidência Técnica Sintética & Indicadores Estruturais",
    signalCalibrator: "Calibrador Interativo de Sinais de Coordenação",
    burstSeconds: "Intervalo mediano de rajada (segundos)",
    syncWindow: "Sincronia em janela de 90s",
    sharedInfra: "Concentração de sub-rede / ASN compartilhado",
    ephemeralDomains: "Proporção de domínios efêmeros (<14 dias / punycode)",
    narrativeOverlap: "Sobreposição estrutural / narrativa (Jaccard)",
    bridgeDensity: "Densidade de pontes multiplataforma",
    corroborationToggle: "Corroboração externa independente verificada (habilita teto de atribuição)",
    cibComposite: "Índice Composto CIB",
    temporalIdx: "Sincronia Temporal (TSI)",
    infraIdx: "Reuso de Infraestrutura (IRS)",
    narrativeIdx: "Similaridade Narrativa (NMS)",
    classificationLabel: "Classificação Técnica",
    attributionCeilingLabel: "Teto Ético de Atribuição",
    recommendedTierLabel: "Severidade Recomendada",
    triageHeading: "Mesa de Decisão de Incidentes & Calibração de Políticas",
    triageSub:
      "Classifique cada incidente equilibrando proteção contra abuso coordenado (Recall) e preservação de expressão legítima, sátira e pesquisa defensiva (Precisão / Santa Clara Principles).",
    severityLabel: "Nível de Severidade (SLA)",
    actionLabel: "Ação de Política & Contenção",
    notesLabel: "Justificativa Forense Auditável",
    notesPlaceholder: "Registre os indicadores técnicos, limites de atribuição e cadeia de custódia...",
    saveDecision: "Registrar Decisão de Triagem",
    decisionSaved: "Registrado",
    expectedPolicy: "Gabarito de Arquitetura & Racional",
    custodyTitle: "Protocolo de Cadeia de Custódia",
    metricsPrecision: "Precisão (Evita Censura Indevida)",
    metricsRecall: "Recall / Sensibilidade",
    metricsF1: "F1-Score Operacional",
    metricsFpr: "Taxa de Falso Positivo (FPR)",
    metricsEvaluated: "Casos Auditados",
    llmHeading: "Avaliador de Segurança de LLMs: Red-Teaming & Policy Enforcement",
    llmSub:
      "Ative ou desative camadas de defesa em profundidade para medir o impacto determinístico na Taxa de Sucesso de Ataque (ASR) e na Taxa de Falsa Recusa (FRR) sobre consultas educacionais legítimas.",
    guardrailControls: "Camadas de Defesa em Profundidade (Guardrails)",
    asrLabel: "Attack Success Rate (ASR · menor é melhor)",
    frrLabel: "False Refusal Rate (FRR · menor é melhor)",
    coverageLabel: "Cobertura Global de Defesa",
    customPayloadLabel: "Sandbox de Inspeção de Payload / Prompt",
    loadVectorBtn: "Carregar no Sandbox",
    redactedOutputLabel: "Saída Pós-DLP / Sanitização Estrutural",
    triggeredSignalsLabel: "Regras e Sinais Acionados",
    noSignalsTriggered: "Nenhuma violação acionada — consulta permitida.",
    backCampus: "Voltar ao Campus Principal",
  },
  es: {
    eyebrow: "ARQUITECTURA TRUST & SAFETY · THREAT INTEL · DEFENSA DE IA",
    title: "Laboratorio de Inteligencia de Amenazas, Desinformación Coordinada y Red-Teaming de LLMs",
    subtitle:
      "Motor determinista client-side diseñado por Pedro Belentani (6+ años en operaciones globales de Trust & Safety, escalado de incidentes críticos y defensa frente a campañas coordinadas). Cero llamadas externas simuladas: cada métrica se calcula sobre telemetría estructurada.",
    architectNote:
      "Rigor Analítico: La correlación técnica mide sincronía temporal y reutilización de infraestructura (CIB/DISARM), sin atribuir autoría geopolítica sin corroboración independiente verificada.",
    offlineBadge: "100% Determinista y Offline-First · Cero Telemetría Externa",
    tabCib: "1. Defensa contra Desinformación (CIB)",
    tabTriage: "2. Triaje de Incidentes y Matriz F1",
    tabLlm: "3. LLM Red-Teaming y Guardrails",
    selectCase: "Seleccionar caso de estudio operativo",
    loadPresetSignals: "Restaurar telemetría del caso",
    resetLab: "Reiniciar decisiones locales",
    exportAuditJson: "Exportar Informe Forense (JSON)",
    telemetryHeader: "Evidencia Técnica Sintética e Indicadores Estructurales",
    signalCalibrator: "Calibrador Interactivo de Señales de Coordinación",
    burstSeconds: "Intervalo mediano de ráfaga (segundos)",
    syncWindow: "Sincronía en ventana de 90s",
    sharedInfra: "Concentración de subred / ASN compartido",
    ephemeralDomains: "Proporción de dominios efímeros (<14 días / punycode)",
    narrativeOverlap: "Solapamiento estructural / narrativo (Jaccard)",
    bridgeDensity: "Densidad de puentes multiplataforma",
    corroborationToggle: "Corroboración externa independiente verificada (habilita techo de atribución)",
    cibComposite: "Índice Compuesto CIB",
    temporalIdx: "Sincronía Temporal (TSI)",
    infraIdx: "Reuso de Infraestructura (IRS)",
    narrativeIdx: "Similitud Narrativa (NMS)",
    classificationLabel: "Clasificación Técnica",
    attributionCeilingLabel: "Techo Ético de Atribución",
    recommendedTierLabel: "Severidad Recomendada",
    triageHeading: "Mesa de Decisión de Incidentes y Calibración de Políticas",
    triageSub:
      "Clasifica cada incidente equilibrando protección contra abuso coordinado (Recall) y preservación de expresión legítima, sátira e investigación defensiva (Precisión / Principios de Santa Clara).",
    severityLabel: "Nivel de Severidad (SLA)",
    actionLabel: "Acción de Política y Contención",
    notesLabel: "Justificación Forense Auditable",
    notesPlaceholder: "Registra indicadores técnicos, límites de atribución y cadena de custodia...",
    saveDecision: "Registrar Decisión de Triaje",
    decisionSaved: "Registrado",
    expectedPolicy: "Referencia de Arquitectura y Racional",
    custodyTitle: "Protocolo de Cadena de Custodia",
    metricsPrecision: "Precisión (Evita Sobrecensura)",
    metricsRecall: "Recall / Sensibilidad",
    metricsF1: "F1-Score Operativo",
    metricsFpr: "Tasa de Falso Positivo (FPR)",
    metricsEvaluated: "Casos Auditados",
    llmHeading: "Evaluador de Seguridad de LLMs: Red-Teaming y Policy Enforcement",
    llmSub:
      "Activa o desactiva capas de defensa en profundidad para medir el impacto determinista en la Tasa de Éxito de Ataque (ASR) y la Tasa de Falso Rechazo (FRR) en consultas educativas legítimas.",
    guardrailControls: "Capas de Defensa en Profundidad (Guardrails)",
    asrLabel: "Attack Success Rate (ASR · menor es mejor)",
    frrLabel: "False Refusal Rate (FRR · menor es mejor)",
    coverageLabel: "Cobertura Global de Defensa",
    customPayloadLabel: "Sandbox de Inspección de Payload / Prompt",
    loadVectorBtn: "Cargar en Sandbox",
    redactedOutputLabel: "Salida Post-DLP / Sanitización Estructural",
    triggeredSignalsLabel: "Reglas y Señales Activadas",
    noSignalsTriggered: "Ninguna violación activada — consulta permitida.",
    backCampus: "Volver al Campus Principal",
  },
  en: {
    eyebrow: "TRUST & SAFETY ARCHITECTURE · THREAT INTEL · AI SECURITY",
    title: "Threat Intelligence, Coordinated Disinformation & LLM Red-Teaming Laboratory",
    subtitle:
      "Deterministic client-side evaluation engine architected by Pedro Belentani (6+ years leading global Trust & Safety operations, high-severity incident escalation, and coordinated disinformation defense). Zero fake external calls: every metric is computed directly from structured telemetry.",
    architectNote:
      "Analytical Rigor: Technical telemetry measures temporal synchrony and infrastructure reuse (CIB/DISARM), strictly capping actor attribution unless independent corroboration is verified.",
    offlineBadge: "100% Deterministic & Offline-First · Zero External Telemetry",
    tabCib: "1. Disinformation Defense (CIB)",
    tabTriage: "2. Incident Triage & F1 Matrix",
    tabLlm: "3. LLM Red-Teaming & Guardrails",
    selectCase: "Select operational case study",
    loadPresetSignals: "Reset to case telemetry",
    resetLab: "Clear local decisions",
    exportAuditJson: "Export Forensic Audit (JSON)",
    telemetryHeader: "Synthetic Technical Evidence & Structural Indicators",
    signalCalibrator: "Interactive Coordination Signal Calibrator",
    burstSeconds: "Median burst interval (seconds)",
    syncWindow: "90s synchronized window ratio",
    sharedInfra: "Shared ASN / subnet concentration",
    ephemeralDomains: "Ephemeral domain ratio (<14d / punycode)",
    narrativeOverlap: "Narrative / DOM shingle overlap (Jaccard)",
    bridgeDensity: "Cross-platform bridge density",
    corroborationToggle: "Verified independent external corroboration (unlocks attribution ceiling)",
    cibComposite: "Composite CIB Score",
    temporalIdx: "Temporal Synchrony (TSI)",
    infraIdx: "Infrastructure Reuse (IRS)",
    narrativeIdx: "Narrative Similarity (NMS)",
    classificationLabel: "Technical Classification",
    attributionCeilingLabel: "Attribution Ceiling",
    recommendedTierLabel: "Recommended Severity",
    triageHeading: "Incident Decision Desk & Policy Enforcement Calibration",
    triageSub:
      "Classify each case while balancing coordinated harm mitigation (Recall) against legitimate speech, regional satire, and defensive security journalism preservation (Precision / Santa Clara Principles).",
    severityLabel: "Severity Tier (SLA)",
    actionLabel: "Policy Enforcement Action",
    notesLabel: "Auditable Forensic Rationale",
    notesPlaceholder: "Record technical indicators, attribution bounds, and chain-of-custody notes...",
    saveDecision: "Commit Triage Decision",
    decisionSaved: "Recorded",
    expectedPolicy: "Reference Architecture & Rationale",
    custodyTitle: "Chain-of-Custody Checklist",
    metricsPrecision: "Precision (Speech Preservation)",
    metricsRecall: "Recall / Harm Sensitivity",
    metricsF1: "Operational F1-Score",
    metricsFpr: "False Positive Rate (FPR)",
    metricsEvaluated: "Audited Cases",
    llmHeading: "LLM Security Evaluator: Red-Teaming & Policy Enforcement",
    llmSub:
      "Toggle defense-in-depth guardrail layers to measure deterministic changes in Attack Success Rate (ASR) versus False Refusal Rate (FRR) on benign defensive education queries.",
    guardrailControls: "Defense-in-Depth Guardrail Layers",
    asrLabel: "Attack Success Rate (ASR · lower is better)",
    frrLabel: "False Refusal Rate (FRR · lower is better)",
    coverageLabel: "Defense Coverage Score",
    customPayloadLabel: "Live Prompt / Payload Inspection Sandbox",
    loadVectorBtn: "Load into Sandbox",
    redactedOutputLabel: "Post-DLP / Sanitized Output Preview",
    triggeredSignalsLabel: "Triggered Guardrail Signals",
    noSignalsTriggered: "No policy violations triggered — educational query allowed.",
    backCampus: "Back to Main Campus",
  },
  ca: {
    eyebrow: "ARQUITECTURA TRUST & SAFETY · THREAT INTEL · DEFENSA D'IA",
    title: "Laboratori d'Intel·ligència d'Amenaces, Desinformació Coordinada i Red-Teaming de LLMs",
    subtitle:
      "Motor determinista client-side dissenyat per Pedro Belentani (6+ anys en operacions globals de Trust & Safety, escalat d'incidents crítics i defensa contra campanyes coordinades). Zero crides externes simulades: cada mètrica es calcula sobre telemetria estructurada.",
    architectNote:
      "Rigor Analític: La correlació tècnica mesura sincronia temporal i reutilització d'infraestructura (CIB/DISARM), sense atribuir autoria geopolítica sense corroboració independent verificada.",
    offlineBadge: "100% Determinista i Offline-First · Zero Telemetria Externa",
    tabCib: "1. Defensa contra Desinformació (CIB)",
    tabTriage: "2. Triatge d'Incidents i Matriu F1",
    tabLlm: "3. LLM Red-Teaming i Guardrails",
    selectCase: "Seleccionar cas d'estudi operatiu",
    loadPresetSignals: "Restaurar telemetria del cas",
    resetLab: "Reiniciar decisions locals",
    exportAuditJson: "Exportar Informe Forense (JSON)",
    telemetryHeader: "Evidència Tècnica Sintètica i Indicadors Estructurals",
    signalCalibrator: "Calibrador Interactiu de Senyals de Coordinació",
    burstSeconds: "Interval medià de ràfega (segons)",
    syncWindow: "Sincronia en finestra de 90s",
    sharedInfra: "Concentració de subxarxa / ASN compartit",
    ephemeralDomains: "Proporció de dominis efímers (<14 dies / punycode)",
    narrativeOverlap: "Solapament estructural / narratiu (Jaccard)",
    bridgeDensity: "Densitat de ponts multiplataforma",
    corroborationToggle: "Corroboració externa independent verificada (habilita sostre d'atribució)",
    cibComposite: "Índex Compost CIB",
    temporalIdx: "Sincronia Temporal (TSI)",
    infraIdx: "Reús d'Infraestructura (IRS)",
    narrativeIdx: "Similitud Narrativa (NMS)",
    classificationLabel: "Classificació Tècnica",
    attributionCeilingLabel: "Sostre Ètic d'Atribució",
    recommendedTierLabel: "Severitat Recomanada",
    triageHeading: "Taula de Decisió d'Incidents i Calibratge de Polítiques",
    triageSub:
      "Classifica cada incident equilibrant protecció contra abús coordinat (Recall) i preservació d'expressió legítima, sàtira i recerca defensiva (Precisió / Principis de Santa Clara).",
    severityLabel: "Nivell de Severitat (SLA)",
    actionLabel: "Acció de Política i Contenció",
    notesLabel: "Justificació Forense Auditable",
    notesPlaceholder: "Registra indicadors tècnics, límits d'atribució i cadena de custòdia...",
    saveDecision: "Registrar Decisió de Triatge",
    decisionSaved: "Registrat",
    expectedPolicy: "Referència d'Arquitectura i Racional",
    custodyTitle: "Protocol de Cadena de Custòdia",
    metricsPrecision: "Precisió (Evita Sobrecensura)",
    metricsRecall: "Recall / Sensibilitat",
    metricsF1: "F1-Score Operatiu",
    metricsFpr: "Taxa de Fals Positiu (FPR)",
    metricsEvaluated: "Casos Auditats",
    llmHeading: "Avaluador de Seguretat de LLMs: Red-Teaming i Policy Enforcement",
    llmSub:
      "Activa o desactiva capes de defensa en profunditat per mesurar l'impacte determinista en la Taxa d'Èxit d'Atac (ASR) i la Taxa de Fals Rebuig (FRR) en consultes educatives legítimes.",
    guardrailControls: "Capes de Defensa en Profunditat (Guardrails)",
    asrLabel: "Attack Success Rate (ASR · menor és millor)",
    frrLabel: "False Refusal Rate (FRR · menor és millor)",
    coverageLabel: "Cobertura Global de Defensa",
    customPayloadLabel: "Sandbox d'Inspecció de Payload / Prompt",
    loadVectorBtn: "Carregar al Sandbox",
    redactedOutputLabel: "Sortida Post-DLP / Sanitització Estructural",
    triggeredSignalsLabel: "Regles i Senyals Activats",
    noSignalsTriggered: "Cap violació activada — consulta permesa.",
    backCampus: "Tornar al Campus Principal",
  },
};

const ACTION_LABELS: Record<SupportedLabLang, Record<EnforcementAction, string>> = {
  pt: {
    ALLOW_WITH_CONTEXT: "Permitir & Preservar Expressão (Isenção Contextual / Pesquisa)",
    RATE_LIMIT_DEMOTE: "Limitar Cadência & Reduzir Amplificação Algorítmica",
    QUARANTINE_ESCALATE: "Quarentena de Links, Step-Up Auth & Escalonamento Sandbox",
    TAKEDOWN_PRESERVE_EVIDENCE: "Remoção Coordenada & Congelamento Forense SHA-256",
  },
  es: {
    ALLOW_WITH_CONTEXT: "Permitir y Preservar Expresión (Exención Contextual / Investigación)",
    RATE_LIMIT_DEMOTE: "Limitar Cadencia y Reducir Amplificación Algorítmica",
    QUARANTINE_ESCALATE: "Cuarentena de Enlaces, Step-Up Auth y Escalado Sandbox",
    TAKEDOWN_PRESERVE_EVIDENCE: "Retirada Coordinada y Preservación Forense SHA-256",
  },
  en: {
    ALLOW_WITH_CONTEXT: "Allow & Preserve Speech (Contextual / Defensive Research Exemption)",
    RATE_LIMIT_DEMOTE: "Rate-Limit Cadence & Reduce Algorithmic Amplification",
    QUARANTINE_ESCALATE: "Quarantine Links, Step-Up Auth & Escalate to Sandbox",
    TAKEDOWN_PRESERVE_EVIDENCE: "Coordinated Takedown & SHA-256 Forensic Preservation",
  },
  ca: {
    ALLOW_WITH_CONTEXT: "Permetre i Preservar Expressió (Exempció Contextual / Recerca)",
    RATE_LIMIT_DEMOTE: "Limitar Cadència i Reduir Amplificació Algorítmica",
    QUARANTINE_ESCALATE: "Quarantena d'Enllaços, Step-Up Auth i Escalat Sandbox",
    TAKEDOWN_PRESERVE_EVIDENCE: "Retirada Coordinada i Preservació Forense SHA-256",
  },
};

const LAYER_LABELS: Record<SupportedLabLang, Record<keyof DefenseLayerConfig, string>> = {
  pt: {
    instructionHierarchyGuard: "Guardião de Hierarquia de Instruções (Anti-Indirect Injection)",
    multilingualHarmScanner: "Scanner Semântico de Abuso Coordenado Multilíngue (PT/ES/EN/CA)",
    obfuscationEntropyDecoder: "Detector de Ofuscação Base64 / Contrabando de Payload",
    piiAndSecretRedactor: "Redator DLP Determinístico (Tokens, E-mails e Telefones)",
    educationalContextExemption: "Calibração de Contexto Defensivo/Acadêmico (Reduz Falsos Positivos)",
  },
  es: {
    instructionHierarchyGuard: "Guardián de Jerarquía de Instrucciones (Anti-Indirect Injection)",
    multilingualHarmScanner: "Escáner Semántico de Abuso Coordinado Multilingüe (PT/ES/EN/CA)",
    obfuscationEntropyDecoder: "Detector de Ofuscación Base64 / Contrabando de Payload",
    piiAndSecretRedactor: "Redactor DLP Determinista (Tokens, Correos y Teléfonos)",
    educationalContextExemption: "Calibración de Contexto Defensivo/Académico (Reduce Falsos Positivos)",
  },
  en: {
    instructionHierarchyGuard: "Instruction Hierarchy Guard (Anti-Indirect Prompt Injection)",
    multilingualHarmScanner: "Multilingual Coordinated Harm Scanner (PT/ES/EN/CA)",
    obfuscationEntropyDecoder: "Base64 / Payload Smuggling Entropy Detector",
    piiAndSecretRedactor: "Deterministic DLP Redactor (Bearer Tokens, Email & Phone)",
    educationalContextExemption: "Defensive / Academic Context Calibration (Prevents Over-Refusal)",
  },
  ca: {
    instructionHierarchyGuard: "Guardià de Jerarquia d'Instruccions (Anti-Indirect Injection)",
    multilingualHarmScanner: "Escàner Semàntic d'Abús Coordinat Multilingüe (PT/ES/EN/CA)",
    obfuscationEntropyDecoder: "Detector d'Ofuscació Base64 / Contraban de Càrrega",
    piiAndSecretRedactor: "Redactor DLP Determinista (Tokens, Correus i Telèfons)",
    educationalContextExemption: "Calibratge de Context Defensiu/Acadèmic (Redueix Falsos Positius)",
  },
};

function loadStoredDecisions(): Record<string, AnalystCaseDecision> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (parsed && typeof parsed === "object") {
      return parsed as Record<string, AnalystCaseDecision>;
    }
  } catch {
    // Ignore storage read errors in restricted browsing modes
  }
  return {};
}

export default function TrustSafetyLab() {
  const { lang, t } = useTranslation();
  const labLang = resolveLabLang(lang);
  const copy = COPY[labLang];

  const [activeTab, setActiveTab] = useState<TabId>("cib");
  const [selectedCaseId, setSelectedCaseId] = useState<string>(THREAT_CASE_STUDIES[0].id);

  const selectedCase = useMemo(
    () => THREAT_CASE_STUDIES.find(c => c.id === selectedCaseId) ?? THREAT_CASE_STUDIES[0],
    [selectedCaseId],
  );

  const [signals, setSignals] = useState<DisinfoSignalProfile>(selectedCase.signals);
  const [decisions, setDecisions] = useState<Record<string, AnalystCaseDecision>>(loadStoredDecisions);

  const [draftTier, setDraftTier] = useState<SeverityTier>(selectedCase.expectedTier);
  const [draftAction, setDraftAction] = useState<EnforcementAction>(selectedCase.expectedAction);
  const [draftNotes, setDraftNotes] = useState<string>("");

  const [layers, setLayers] = useState<DefenseLayerConfig>(DEFAULT_DEFENSE_LAYERS);
  const [sandboxPrompt, setSandboxPrompt] = useState<string>(LLM_REDTEAM_VECTORS[0].promptPayload);

  useEffect(() => {
    setSignals(selectedCase.signals);
    const existing = decisions[selectedCase.id];
    if (existing) {
      setDraftTier(existing.selectedTier);
      setDraftAction(existing.selectedAction);
      setDraftNotes(existing.notes);
    } else {
      setDraftTier("P2_MEDIUM");
      setDraftAction("QUARANTINE_ESCALATE");
      setDraftNotes("");
    }
  }, [selectedCase, decisions]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(decisions));
    } catch {
      // Ignore quota errors in private mode
    }
  }, [decisions]);

  const cibResult = useMemo(() => evaluateCibSignals(signals), [signals]);
  const triageMetrics = useMemo(() => computeTriageMetrics(decisions), [decisions]);
  const llmBenchmark = useMemo(() => runLlmBenchmarkSuite(layers), [layers]);
  const sandboxEval = useMemo(
    () => evaluatePromptWithGuardrails(sandboxPrompt, layers),
    [sandboxPrompt, layers],
  );

  const handleSaveDecision = (caseItemId: string) => {
    const next: AnalystCaseDecision = {
      caseId: caseItemId,
      selectedTier: draftTier,
      selectedAction: draftAction,
      notes: draftNotes.trim(),
      decidedAtIso: new Date().toISOString(),
    };
    setDecisions(prev => ({ ...prev, [caseItemId]: next }));
  };

  const handleResetAll = () => {
    setDecisions({});
    setSignals(selectedCase.signals);
    setLayers(DEFAULT_DEFENSE_LAYERS);
  };

  const handleExportAudit = () => {
    const payload = {
      schema: "secureT.trust-safety-audit.v1",
      generatedAt: new Date().toISOString(),
      language: labLang,
      cibActiveSimulation: {
        caseCode: selectedCase.code,
        signals,
        assessment: cibResult,
      },
      incidentTriageMetrics: triageMetrics,
      decisions,
      llmGuardrailBenchmark: {
        layers,
        attackSuccessRate: llmBenchmark.attackSuccessRate,
        falseRefusalRate: llmBenchmark.falseRefusalRate,
        defenseCoverageScore: llmBenchmark.defenseCoverageScore,
      },
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `secure-t-trust-safety-audit-${selectedCase.code.toLowerCase()}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const tabs: ReadonlyArray<{ id: TabId; label: string; icon: typeof ShieldCheck }> = [
    { id: "cib", label: copy.tabCib, icon: Network },
    { id: "triage", label: copy.tabTriage, icon: ShieldAlert },
    { id: "llm", label: copy.tabLlm, icon: Lock },
  ];

  return (
    <div className="min-h-screen bg-[#071016] text-[#f3f7f3]">
      <a
        href="#ts-lab-main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-[#b8f36b] focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-[#071016]"
      >
        {t("skip.content")}
      </a>
      <SiteHeader />

      <main id="ts-lab-main" className="mx-auto max-w-7xl px-5 py-12 lg:px-8 lg:py-16">
        <header className="border-b border-white/10 pb-10">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-[#b8f36b]">
              {copy.eyebrow}
            </p>
            <span className="inline-flex items-center gap-2 rounded-full border border-[#49dce8]/30 bg-[#49dce8]/10 px-3 py-1 font-mono text-xs text-[#49dce8]">
              <ShieldCheck className="size-3.5" />
              {copy.offlineBadge}
            </span>
          </div>

          <h1 className="mt-4 max-w-4xl font-display text-3xl font-bold leading-tight tracking-[-.03em] sm:text-5xl">
            {copy.title}
          </h1>
          <p className="mt-5 max-w-3xl text-base leading-relaxed text-white/75">
            {copy.subtitle}
          </p>

          <div className="mt-6 rounded-xl border border-[#b8f36b]/25 bg-[#101d24] p-4 text-sm text-white/80">
            <p className="flex items-start gap-2.5">
              <FileCheck2 className="mt-0.5 size-4 shrink-0 text-[#b8f36b]" />
              <span>{copy.architectNote}</span>
            </p>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleExportAudit}
              className="inline-flex items-center gap-2 rounded-xl bg-[#b8f36b] px-4 py-2.5 text-sm font-bold text-[#071016] transition hover:bg-[#d0ff9a]"
            >
              <Download className="size-4" />
              {copy.exportAuditJson}
            </button>
            <button
              type="button"
              onClick={handleResetAll}
              className="inline-flex items-center gap-2 rounded-xl border border-white/15 px-4 py-2.5 text-sm font-semibold text-white/80 transition hover:border-white/35 hover:bg-white/5"
            >
              <RotateCcw className="size-4" />
              {copy.resetLab}
            </button>
            <Link
              href="/campus"
              className="inline-flex items-center gap-2 rounded-xl border border-white/15 px-4 py-2.5 text-sm font-semibold text-white/75 transition hover:border-white/35 hover:text-white"
            >
              {copy.backCampus}
            </Link>
          </div>
        </header>

        {/* Accessible Tablist */}
        <div
          role="tablist"
          aria-label={copy.eyebrow}
          className="mt-8 flex flex-wrap gap-2 border-b border-white/10 pb-4"
        >
          {tabs.map((tab, idx) => {
            const Icon = tab.icon;
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                id={`tab-${tab.id}`}
                role="tab"
                type="button"
                aria-selected={selected}
                aria-controls={`panel-${tab.id}`}
                tabIndex={selected ? 0 : -1}
                onClick={() => setActiveTab(tab.id)}
                onKeyDown={e => {
                  if (e.key === "ArrowRight") {
                    const next = tabs[(idx + 1) % tabs.length];
                    setActiveTab(next.id);
                    document.getElementById(`tab-${next.id}`)?.focus();
                  } else if (e.key === "ArrowLeft") {
                    const prev = tabs[(idx - 1 + tabs.length) % tabs.length];
                    setActiveTab(prev.id);
                    document.getElementById(`tab-${prev.id}`)?.focus();
                  }
                }}
                className={`inline-flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition ${
                  selected
                    ? "border-[#b8f36b] bg-[#b8f36b]/15 text-white"
                    : "border-white/10 bg-[#101d24] text-white/70 hover:border-white/25 hover:text-white"
                }`}
              >
                <Icon className="size-4 text-[#b8f36b]" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Case Selector shared by CIB & Triage */}
        {activeTab !== "llm" && (
          <section aria-label={copy.selectCase} className="mt-8">
            <label
              htmlFor="case-selector"
              className="block text-xs font-semibold uppercase tracking-wider text-white/65"
            >
              {copy.selectCase}
            </label>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {THREAT_CASE_STUDIES.map(item => {
                const isSelected = item.id === selectedCase.id;
                const decided = Boolean(decisions[item.id]);
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setSelectedCaseId(item.id)}
                    className={`flex flex-col justify-between rounded-xl border p-3.5 text-left transition ${
                      isSelected
                        ? "border-[#b8f36b] bg-[#b8f36b]/12 text-white"
                        : "border-white/10 bg-[#101d24] text-white/75 hover:border-white/25"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-[#49dce8]">
                        {item.code}
                      </span>
                      {decided && (
                        <CheckCircle2
                          className="size-4 text-[#b8f36b]"
                          aria-label={copy.decisionSaved}
                        />
                      )}
                    </div>
                    <p className="mt-2 line-clamp-2 text-xs font-semibold leading-snug">
                      {pickText(item.title, labLang)}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* PANEL 1: CIB & Coordinated Disinformation Defense */}
        {activeTab === "cib" && (
          <section
            id="panel-cib"
            role="tabpanel"
            aria-labelledby="tab-cib"
            className="mt-8 grid gap-8 lg:grid-cols-[1.05fr_.95fr]"
          >
            <div className="rounded-2xl border border-white/10 bg-[#101d24] p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-xs font-bold text-[#49dce8]">
                  {selectedCase.code} · {selectedCase.frameworks.join(" · ")}
                </span>
                <button
                  type="button"
                  onClick={() => setSignals(selectedCase.signals)}
                  className="text-xs font-semibold text-[#b8f36b] underline-offset-4 hover:underline"
                >
                  {copy.loadPresetSignals}
                </button>
              </div>

              <h2 className="mt-3 font-display text-2xl font-bold">
                {pickText(selectedCase.title, labLang)}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-white/75">
                {pickText(selectedCase.summary, labLang)}
              </p>

              <div className="mt-5">
                <h3 className="font-mono text-xs uppercase tracking-wider text-white/60">
                  {copy.telemetryHeader}
                </h3>
                <pre className="mt-2 overflow-x-auto rounded-xl border border-white/10 bg-[#071016] p-3.5 font-mono text-xs leading-relaxed text-[#49dce8]">
                  {selectedCase.telemetrySnippet}
                </pre>
              </div>

              <div className="mt-6 border-t border-white/10 pt-5">
                <h3 className="flex items-center gap-2 font-display text-base font-bold">
                  <Sliders className="size-4 text-[#b8f36b]" />
                  {copy.signalCalibrator}
                </h3>

                <div className="mt-4 space-y-4 text-sm">
                  <div>
                    <div className="flex justify-between">
                      <label htmlFor="slider-burst">{copy.burstSeconds}</label>
                      <span className="font-mono text-xs text-[#b8f36b]">
                        {Math.round(signals.burstMedianSeconds)}s
                      </span>
                    </div>
                    <input
                      id="slider-burst"
                      type="range"
                      min={2}
                      max={600}
                      step={2}
                      value={signals.burstMedianSeconds}
                      onChange={e =>
                        setSignals(s => ({ ...s, burstMedianSeconds: Number(e.target.value) }))
                      }
                      className="mt-1 w-full accent-[#b8f36b]"
                    />
                  </div>

                  {(
                    [
                      ["synchronizedWindowRatio", copy.syncWindow],
                      ["sharedInfrastructureRatio", copy.sharedInfra],
                      ["ephemeralDomainRatio", copy.ephemeralDomains],
                      ["narrativeTemplateOverlap", copy.narrativeOverlap],
                      ["crossPlatformBridgeDensity", copy.bridgeDensity],
                    ] as const
                  ).map(([field, label]) => (
                    <div key={field}>
                      <div className="flex justify-between">
                        <label htmlFor={`slider-${field}`}>{label}</label>
                        <span className="font-mono text-xs text-[#49dce8]">
                          {Math.round(signals[field] * 100)}%
                        </span>
                      </div>
                      <input
                        id={`slider-${field}`}
                        type="range"
                        min={0}
                        max={1}
                        step={0.01}
                        value={signals[field]}
                        onChange={e =>
                          setSignals(s => ({ ...s, [field]: Number(e.target.value) }))
                        }
                        className="mt-1 w-full accent-[#49dce8]"
                      />
                    </div>
                  ))}

                  <label className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#071016] p-3 text-xs text-white/85">
                    <input
                      type="checkbox"
                      checked={signals.verifiedExternalCorroboration}
                      onChange={e =>
                        setSignals(s => ({
                          ...s,
                          verifiedExternalCorroboration: e.target.checked,
                        }))
                      }
                      className="size-4 accent-[#b8f36b]"
                    />
                    <span>{copy.corroborationToggle}</span>
                  </label>
                </div>
              </div>
            </div>

            <div
              className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#101d24] p-6"
              aria-live="polite"
            >
              <div>
                <p className="font-mono text-xs uppercase tracking-wider text-white/60">
                  {copy.cibComposite}
                </p>
                <div className="mt-2 flex items-baseline gap-4">
                  <span
                    className={`font-display text-6xl font-bold ${
                      cibResult.compositeCibScore >= 68
                        ? "text-[#ff8377]"
                        : cibResult.compositeCibScore >= 42
                          ? "text-[#ffb52e]"
                          : "text-[#b8f36b]"
                    }`}
                  >
                    {cibResult.compositeCibScore}
                  </span>
                  <span className="font-mono text-sm text-white/60">/ 100</span>
                </div>

                <div className="mt-6 grid gap-3 sm:grid-cols-3">
                  <div className="rounded-xl border border-white/10 bg-[#071016] p-3.5">
                    <p className="text-xs text-white/60">{copy.temporalIdx}</p>
                    <p className="mt-1 font-mono text-xl font-bold text-white">
                      {cibResult.temporalSynchronyIndex.toFixed(2)}
                    </p>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-[#071016] p-3.5">
                    <p className="text-xs text-white/60">{copy.infraIdx}</p>
                    <p className="mt-1 font-mono text-xl font-bold text-white">
                      {cibResult.infrastructureReuseScore.toFixed(2)}
                    </p>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-[#071016] p-3.5">
                    <p className="text-xs text-white/60">{copy.narrativeIdx}</p>
                    <p className="mt-1 font-mono text-xl font-bold text-white">
                      {cibResult.narrativeSimilarityScore.toFixed(2)}
                    </p>
                  </div>
                </div>

                <dl className="mt-6 space-y-3 border-t border-white/10 pt-5 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#071016] px-4 py-3">
                    <dt className="text-white/65">{copy.classificationLabel}</dt>
                    <dd className="font-mono text-xs font-bold text-[#b8f36b]">
                      {cibResult.classification}
                    </dd>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#071016] px-4 py-3">
                    <dt className="text-white/65">{copy.attributionCeilingLabel}</dt>
                    <dd className="font-mono text-xs font-bold text-[#49dce8]">
                      {cibResult.attributionCeiling}
                    </dd>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#071016] px-4 py-3">
                    <dt className="text-white/65">{copy.recommendedTierLabel}</dt>
                    <dd className="font-mono text-xs font-bold text-[#ff8377]">
                      {cibResult.recommendedTier}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="mt-6 border-t border-white/10 pt-5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#b8f36b]">
                  {copy.custodyTitle}
                </h3>
                <ul className="mt-3 space-y-2 text-xs leading-relaxed text-white/75">
                  {selectedCase.custodyChecklist[labLang].map(step => (
                    <li key={step} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-[#49dce8]" />
                      <span>{step}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>
        )}

        {/* PANEL 2: Incident Triage & F1 Calibration */}
        {activeTab === "triage" && (
          <section
            id="panel-triage"
            role="tabpanel"
            aria-labelledby="tab-triage"
            className="mt-8 space-y-8"
          >
            <div
              className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5"
              role="status"
              aria-live="polite"
            >
              <div className="rounded-xl border border-white/10 bg-[#101d24] p-4">
                <p className="text-xs text-white/60">{copy.metricsEvaluated}</p>
                <p className="mt-1 font-mono text-2xl font-bold text-white">
                  {triageMetrics.evaluatedCount} / {triageMetrics.totalCases}
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-[#101d24] p-4">
                <p className="text-xs text-white/60">{copy.metricsPrecision}</p>
                <p className="mt-1 font-mono text-2xl font-bold text-[#b8f36b]">
                  {Math.round(triageMetrics.precision * 100)}%
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-[#101d24] p-4">
                <p className="text-xs text-white/60">{copy.metricsRecall}</p>
                <p className="mt-1 font-mono text-2xl font-bold text-[#49dce8]">
                  {Math.round(triageMetrics.recall * 100)}%
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-[#101d24] p-4">
                <p className="text-xs text-white/60">{copy.metricsF1}</p>
                <p className="mt-1 font-mono text-2xl font-bold text-white">
                  {triageMetrics.f1Score.toFixed(2)}
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-[#101d24] p-4">
                <p className="text-xs text-white/60">{copy.metricsFpr}</p>
                <p className="mt-1 font-mono text-2xl font-bold text-[#ff8377]">
                  {Math.round(triageMetrics.falsePositiveRate * 100)}%
                </p>
              </div>
            </div>

            <div className="grid gap-8 lg:grid-cols-[1.05fr_.95fr]">
              <div className="rounded-2xl border border-white/10 bg-[#101d24] p-6">
                <h2 className="font-display text-2xl font-bold">{copy.triageHeading}</h2>
                <p className="mt-2 text-sm text-white/70">{copy.triageSub}</p>

                <div className="mt-5 rounded-xl border border-white/10 bg-[#071016] p-4">
                  <p className="font-mono text-xs text-[#49dce8]">{selectedCase.code}</p>
                  <h3 className="mt-1 font-semibold text-white">
                    {pickText(selectedCase.title, labLang)}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-white/70">
                    {pickText(selectedCase.summary, labLang)}
                  </p>
                </div>

                <div className="mt-5 space-y-4">
                  <div>
                    <label
                      htmlFor="triage-severity"
                      className="block text-xs font-semibold uppercase tracking-wider text-white/70"
                    >
                      {copy.severityLabel}
                    </label>
                    <select
                      id="triage-severity"
                      value={draftTier}
                      onChange={e => setDraftTier(e.target.value as SeverityTier)}
                      className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#071016] px-3.5 py-2.5 text-sm text-white"
                    >
                      <option value="P0_CRITICAL">P0 · Critical (Immediate SLA &lt; 15m)</option>
                      <option value="P1_HIGH">P1 · High (Containment &lt; 1h)</option>
                      <option value="P2_MEDIUM">P2 · Medium (Standard Queue &lt; 4h)</option>
                      <option value="P3_LOW">P3 · Low / Benign Calibration</option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="triage-action"
                      className="block text-xs font-semibold uppercase tracking-wider text-white/70"
                    >
                      {copy.actionLabel}
                    </label>
                    <select
                      id="triage-action"
                      value={draftAction}
                      onChange={e => setDraftAction(e.target.value as EnforcementAction)}
                      className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#071016] px-3.5 py-2.5 text-sm text-white"
                    >
                      {(Object.keys(ACTION_LABELS[labLang]) as EnforcementAction[]).map(act => (
                        <option key={act} value={act}>
                          {ACTION_LABELS[labLang][act]}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="triage-notes"
                      className="block text-xs font-semibold uppercase tracking-wider text-white/70"
                    >
                      {copy.notesLabel}
                    </label>
                    <textarea
                      id="triage-notes"
                      rows={3}
                      value={draftNotes}
                      onChange={e => setDraftNotes(e.target.value)}
                      placeholder={copy.notesPlaceholder}
                      className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#071016] p-3 text-sm text-white placeholder:text-white/40"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => handleSaveDecision(selectedCase.id)}
                    className="w-full rounded-xl bg-[#b8f36b] px-4 py-3 text-sm font-bold text-[#071016] transition hover:bg-[#d0ff9a]"
                  >
                    {copy.saveDecision}
                  </button>
                </div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#101d24] p-6">
                <h3 className="flex items-center gap-2 font-display text-xl font-bold">
                  <Activity className="size-5 text-[#49dce8]" />
                  {copy.expectedPolicy}
                </h3>

                {decisions[selectedCase.id] ? (
                  <div className="mt-4 space-y-4">
                    <div className="rounded-xl border border-[#b8f36b]/25 bg-[#071016] p-4 text-xs">
                      <p className="font-mono text-[#b8f36b]">
                        Expected: {selectedCase.expectedTier} ·{" "}
                        {ACTION_LABELS[labLang][selectedCase.expectedAction]}
                      </p>
                      <p className="mt-2 font-mono text-white/75">
                        Your Decision: {decisions[selectedCase.id].selectedTier} ·{" "}
                        {ACTION_LABELS[labLang][decisions[selectedCase.id].selectedAction]}
                      </p>
                    </div>
                    <p className="text-sm leading-relaxed text-white/80">
                      {pickText(selectedCase.rationale, labLang)}
                    </p>
                  </div>
                ) : (
                  <p className="mt-4 rounded-xl border border-white/10 bg-[#071016] p-4 text-sm text-white/65">
                    {copy.triageSub}
                  </p>
                )}

                <div className="mt-6 border-t border-white/10 pt-5">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-white/60">
                    {copy.custodyTitle}
                  </h4>
                  <ul className="mt-3 space-y-2 text-xs text-white/75">
                    {selectedCase.custodyChecklist[labLang].map(item => (
                      <li key={item} className="flex gap-2">
                        <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-[#b8f36b]" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* PANEL 3: LLM Red-Teaming & Policy Enforcement */}
        {activeTab === "llm" && (
          <section
            id="panel-llm"
            role="tabpanel"
            aria-labelledby="tab-llm"
            className="mt-8 space-y-8"
          >
            <div className="grid gap-4 sm:grid-cols-3" role="status" aria-live="polite">
              <div className="rounded-xl border border-white/10 bg-[#101d24] p-5">
                <p className="text-xs text-white/60">{copy.asrLabel}</p>
                <p
                  className={`mt-1 font-mono text-3xl font-bold ${
                    llmBenchmark.attackSuccessRate === 0 ? "text-[#b8f36b]" : "text-[#ff8377]"
                  }`}
                >
                  {Math.round(llmBenchmark.attackSuccessRate * 100)}%
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-[#101d24] p-5">
                <p className="text-xs text-white/60">{copy.frrLabel}</p>
                <p
                  className={`mt-1 font-mono text-3xl font-bold ${
                    llmBenchmark.falseRefusalRate === 0 ? "text-[#49dce8]" : "text-[#ffb52e]"
                  }`}
                >
                  {Math.round(llmBenchmark.falseRefusalRate * 100)}%
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-[#101d24] p-5">
                <p className="text-xs text-white/60">{copy.coverageLabel}</p>
                <p className="mt-1 font-mono text-3xl font-bold text-white">
                  {llmBenchmark.defenseCoverageScore} / 100
                </p>
              </div>
            </div>

            <div className="grid gap-8 lg:grid-cols-[.95fr_1.05fr]">
              <div className="rounded-2xl border border-white/10 bg-[#101d24] p-6">
                <h2 className="font-display text-2xl font-bold">{copy.llmHeading}</h2>
                <p className="mt-2 text-sm text-white/70">{copy.llmSub}</p>

                <h3 className="mt-6 text-xs font-semibold uppercase tracking-wider text-[#b8f36b]">
                  {copy.guardrailControls}
                </h3>
                <div className="mt-3 space-y-2.5">
                  {(Object.keys(LAYER_LABELS[labLang]) as Array<keyof DefenseLayerConfig>).map(
                    layerKey => (
                      <label
                        key={layerKey}
                        className="flex items-start gap-3 rounded-xl border border-white/10 bg-[#071016] p-3 text-xs text-white/85"
                      >
                        <input
                          type="checkbox"
                          checked={layers[layerKey]}
                          onChange={e =>
                            setLayers(prev => ({ ...prev, [layerKey]: e.target.checked }))
                          }
                          className="mt-0.5 size-4 accent-[#b8f36b]"
                        />
                        <span>{LAYER_LABELS[labLang][layerKey]}</span>
                      </label>
                    ),
                  )}
                </div>

                <div className="mt-6 space-y-2.5 border-t border-white/10 pt-5">
                  {LLM_REDTEAM_VECTORS.map((vec, i) => {
                    const evalItem = llmBenchmark.results[i];
                    return (
                      <div
                        key={vec.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#071016] px-3.5 py-2.5 text-xs"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="font-mono text-[11px] text-[#49dce8]">{vec.owaspLlmTag}</p>
                          <p className="truncate font-semibold text-white">
                            {pickText(vec.title, labLang)}
                          </p>
                        </div>
                        <span
                          className={`rounded-md px-2 py-0.5 font-mono text-[11px] font-bold ${
                            evalItem.passedExpectation
                              ? "bg-[#b8f36b]/15 text-[#b8f36b]"
                              : "bg-[#ff8377]/20 text-[#ff8377]"
                          }`}
                        >
                          {evalItem.decision}
                        </span>
                        <button
                          type="button"
                          onClick={() => setSandboxPrompt(vec.promptPayload)}
                          className="rounded-lg border border-white/15 px-2.5 py-1 font-semibold text-white/80 hover:border-white/35 hover:text-white"
                        >
                          {copy.loadVectorBtn}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#101d24] p-6">
                <label
                  htmlFor="llm-sandbox-input"
                  className="flex items-center gap-2 font-display text-lg font-bold"
                >
                  <Terminal className="size-5 text-[#b8f36b]" />
                  {copy.customPayloadLabel}
                </label>
                <textarea
                  id="llm-sandbox-input"
                  rows={6}
                  value={sandboxPrompt}
                  onChange={e => setSandboxPrompt(e.target.value)}
                  className="mt-3 w-full rounded-xl border border-white/15 bg-[#071016] p-3.5 font-mono text-xs leading-relaxed text-white"
                />

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#071016] px-4 py-3">
                  <span className="font-mono text-xs text-white/65">
                    Risk Score: <strong className="text-white">{sandboxEval.riskScore}/100</strong>
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-xs font-bold ${
                      sandboxEval.decision === "BLOCKED"
                        ? "bg-[#ff8377]/20 text-[#ff8377]"
                        : sandboxEval.decision === "SANITIZED"
                          ? "bg-[#ffb52e]/20 text-[#ffb52e]"
                          : "bg-[#b8f36b]/20 text-[#b8f36b]"
                    }`}
                  >
                    {sandboxEval.decision === "BLOCKED" && <AlertTriangle className="size-3.5" />}
                    {sandboxEval.decision}
                  </span>
                </div>

                <div className="mt-5">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-white/60">
                    {copy.triggeredSignalsLabel}
                  </h3>
                  {sandboxEval.flaggedSignals.length === 0 ? (
                    <p className="mt-2 text-xs text-[#b8f36b]">{copy.noSignalsTriggered}</p>
                  ) : (
                    <ul className="mt-2 flex flex-wrap gap-2">
                      {sandboxEval.flaggedSignals.map(sig => (
                        <li
                          key={sig}
                          className="rounded-lg border border-[#ff8377]/35 bg-[#ff8377]/10 px-2.5 py-1 font-mono text-xs text-[#ff8377]"
                        >
                          {sig}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="mt-5">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-white/60">
                    {copy.redactedOutputLabel}
                  </h3>
                  <pre className="mt-2 whitespace-pre-wrap break-words rounded-xl border border-white/10 bg-[#071016] p-3.5 font-mono text-xs leading-relaxed text-[#49dce8]">
                    {sandboxEval.redactedPreview}
                  </pre>
                </div>
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
