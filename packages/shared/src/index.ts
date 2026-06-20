import { z } from "zod";

export const SeveritySchema = z.enum(["HIGH", "MED", "LOW"]);
export type Severity = z.infer<typeof SeveritySchema>;

export const CategorySchema = z.enum(["style", "security", "logic", "secret", "dependency"]);
export type Category = z.infer<typeof CategorySchema>;

export const CardStatusSchema = z.enum(["PENDING", "RESOLVED", "DEFERRED"]);

export const DecisionCardSchema = z.object({
  id: z.string(),
  kind: z.literal("DECISION"),
  whatInPlain: z.string(),
  whyItMatters: z.string(),
  options: z.array(z.string()),
  recommendation: z.string(),
  status: CardStatusSchema,
  chosen: z.string().nullable(),
  createdAt: z.string()
});
export type DecisionCard = z.infer<typeof DecisionCardSchema>;

export const AssumptionCardSchema = z.object({
  id: z.string(),
  kind: z.literal("ASSUMPTION"),
  whatInPlain: z.string(),
  ifWrongThen: z.string(),
  needsUserConfirm: z.literal(true),
  status: z.enum(["UNCONFIRMED", "CONFIRMED", "CORRECTED"]),
  correction: z.string().nullable(),
  createdAt: z.string()
});
export type AssumptionCard = z.infer<typeof AssumptionCardSchema>;

export const RiskCardSchema = z.object({
  id: z.string(),
  kind: z.literal("RISK"),
  source: z.enum(["lint", "sast", "adversarial_review", "manual"]),
  rule: z.string().optional(),
  findingPlain: z.string(),
  consequencePlain: z.string(),
  severity: SeveritySchema,
  autoFixable: z.boolean(),
  resolution: z.enum(["OPEN", "FIXED", "ACCEPTED_WITH_NOTE"]),
  note: z.string().nullable(),
  createdAt: z.string()
});
export type RiskCard = z.infer<typeof RiskCardSchema>;

export const CardSchema = z.union([DecisionCardSchema, AssumptionCardSchema, RiskCardSchema]);
export type Card = z.infer<typeof CardSchema>;

export const RawFindingSchema = z.object({
  tool: z.string(),
  ruleId: z.string(),
  severityRaw: z.string(),
  severity: SeveritySchema,
  message: z.string(),
  file: z.string(),
  line: z.number().int().min(0),
  category: CategorySchema
});
export type RawFinding = z.infer<typeof RawFindingSchema>;

export const SetupWarningSchema = z.object({
  scanner: z.string(),
  layer: z.enum(["L1", "L2", "L3"]),
  message: z.string()
});
export type SetupWarning = z.infer<typeof SetupWarningSchema>;

export const GateSchema = z.object({
  phase: z.enum(["COMPILE", "UNIT_VERIFY", "GO_LIVE"]),
  checks: z.object({
    l1Style: z.enum(["PASS", "FAIL", "NA"]),
    l2Sast: z.enum(["PASS", "FAIL", "NA"]),
    l3Review: z.enum(["PASS", "FAIL", "NA"]),
    adversarialReview: z.enum(["PASS", "FAIL", "DEFERRED", "NA"]),
    behavioralCheckDone: z.enum(["YES", "NO", "NA"])
  }),
  verdict: z.enum(["PASS", "BLOCK", "DEFER"]),
  blockedReason: z.string().nullable()
});
export type Gate = z.infer<typeof GateSchema>;

export const SessionSchema = z.object({
  id: z.string(),
  projectPath: z.string(),
  cards: z.array(CardSchema),
  gates: z.array(GateSchema),
  closureLevel: z.enum(["IN_PROGRESS", "REVIEW_READY", "DEFERRED", "REJECTED"]),
  highStakes: z.boolean()
});
export type Session = z.infer<typeof SessionSchema>;

export const GovernanceArtifactSchema = z.object({
  phase: z.enum(["CONSTITUTION", "SPECIFY", "PLAN", "TASKS", "IMPLEMENT"]),
  path: z.string(),
  exists: z.boolean(),
  summary: z.string()
});
export type GovernanceArtifact = z.infer<typeof GovernanceArtifactSchema>;

export const GovernanceStatusSchema = z.object({
  root: z.string(),
  artifacts: z.array(GovernanceArtifactSchema),
  ready: z.boolean(),
  missing: z.array(z.string())
});
export type GovernanceStatus = z.infer<typeof GovernanceStatusSchema>;
