/**
 * Evidence Synthesis Visual Generator
 * 
 * Generates publication-ready charts, figures, and diagrams for systematic reviews,
 * meta-analyses, and evidence synthesis reports using Nano Banana 3 capabilities.
 * 
 * Integrates with the evidence synthesis pipeline to produce:
 * - Forest plots (meta-analysis)
 * - Funnel plots (publication bias)
 * - Risk of bias traffic light plots
 * - GRADE evidence profiles
 * - PRISMA flow diagrams
 * - Network meta-analysis geometry plots
 * - Dose-response curves
 * - Publication-ready multi-panel figures (8K)
 * - Consistent thesis figure series (14-ref lock)
 */

import {
  ACADEMIC_NANO_BANANA_PROMPTS,
  NanoBananaGenerationRequest,
  NanoBananaGenerationResult,
  nanoBananaClient,
  getPromptsForEvidenceSynthesis,
  getPromptsForMetaAnalysis,
  buildPromptFromTemplate,
} from "@/lib/nano-banana";

export interface EvidenceSynthesisVisualConfig {
  // Meta-analysis data
  forestPlot?: ForestPlotData;
  funnelPlot?: FunnelPlotData;
  riskOfBias?: RiskOfBiasData;
  gradeProfile?: GRADEProfileData;
  prismaFlow?: PRISMAFlowData;
  networkMetaAnalysis?: NetworkMetaAnalysisData;
  doseResponse?: DoseResponseData;
  
  // Output settings
  outputFormat: "png" | "svg" | "tiff" | "all";
  resolution: "4K" | "8K";
  colorScheme?: string;
  fontFamily?: string;
  
  // Batch settings
  generateAll?: boolean;
  seriesConsistency?: boolean; // Use 14-ref lock for consistent series
}

export interface ForestPlotData {
  studyCount: number;
  effectMeasure: string; // "OR", "RR", "HR", "MD", "SMD"
  modelType: string; // "Fixed-effect", "Random-effects (DerSimonian-Laird)", "Random-effects (REML)"
  pooledEffect: string; // e.g., "0.78 [95% CI: 0.65–0.93]"
  heterogeneity: string; // e.g., "I² = 42%, τ² = 0.021, p = 0.08"
  studies: ForestPlotStudy[];
  favoursLeft?: string;
  favoursRight?: string;
}

export interface ForestPlotStudy {
  label: string; // "Author et al. 2024"
  weight: number; // percentage
  effectSize: number;
  ciLower: number;
  ciUpper: number;
  n1?: number; // treatment events
  n2?: number; // control events
  total1?: number;
  total2?: number;
}

export interface FunnelPlotData {
  studyCount: number;
  effectMeasure: string; // "Log OR", "Log RR", "MD", "SMD"
  precisionMeasure: string; // "SE", "1/SE", "Sample size"
  pooledEffect: number;
  eggersTest: string; // e.g., "p = 0.23"
  trimFill?: string; // e.g., "3 studies imputed, adjusted effect = -0.212"
  studies: FunnelPlotStudy[];
}

export interface FunnelPlotStudy {
  effect: number;
  precision: number;
  weight: number;
  label: string;
  isImputed?: boolean;
}

export interface RiskOfBiasData {
  tool: "RoB 2" | "ROBINS-I" | "QUADAS-2" | "MMAT" | "JBI" | "GRADE";
  studies: RiskOfBiasStudy[];
  domains: string[];
}

export interface RiskOfBiasStudy {
  label: string;
  judgments: ("Low" | "Some concerns" | "High" | "No information")[];
  overall: "Low" | "Some concerns" | "High" | "No information";
}

export interface GRADEProfileData {
  outcomes: GRADEOutcome[];
  studyDesign: string;
  footnotes?: string[];
}

export interface GRADEOutcome {
  name: string;
  studies: number;
  participants: number;
  effect: string;
  certainty: "High" | "Moderate" | "Low" | "Very low";
  importance: "Critical" | "Important" | "Not important";
  explanation?: string;
}

export interface PRISMAFlowData {
  databases: string[];
  searchDate: string;
  recordsIdentified: number;
  recordsDeduped: number;
  recordsScreened: number;
  excludedTitleAbstract: number;
  fullTextAssessed: number;
  fullTextExcluded: number;
  exclusionReasons: Record<string, number>;
  includedQualitative: number;
  includedQuantitative: number;
}

export interface NetworkMetaAnalysisData {
  treatments: NetworkTreatment[];
  edges: NetworkEdge[];
  layout: "circular" | "force-directed" | "fruchterman-reingold";
  sucra: Record<string, number>; // treatment -> SUCRA %
}

export interface NetworkTreatment {
  id: string;
  label: string;
  sampleSize: number;
  class?: string;
}

export interface NetworkEdge {
  from: string;
  to: string;
  studies: number;
  sampleSize: number;
  precision: number;
}

export interface DoseResponseData {
  model: string;
  exposureRange: string;
  reference: string;
  knots: number[];
  keyDoses: Record<string, string>; // dose -> "RR [CI]"
  nonlinearP: string;
  studyCount: number;
}

export interface GeneratedVisual {
  id: string;
  type: string;
  title: string;
  imageUrl: string;
  promptId: string;
  variables: Record<string, string>;
  metadata: {
    aspectRatio: string;
    resolution: string;
    generationTimeMs: number;
  };
  editableSvgUrl?: string;
  layersManifest?: LayerManifest;
}

export interface LayerManifest {
  layers: LayerInfo[];
  canvasWidth: number;
  canvasHeight: number;
}

export interface LayerInfo {
  name: string;
  type: "background" | "shapes" | "text" | "data" | "annotations" | "legend" | "axes";
  visible: boolean;
  locked: boolean;
  opacity: number;
}

export class EvidenceSynthesisVisualGenerator {
  private config: EvidenceSynthesisVisualConfig;
  private generatedVisuals: GeneratedVisual[] = [];

  constructor(config: EvidenceSynthesisVisualConfig) {
    this.config = {
      outputFormat: "png",
      resolution: "4K",
      colorScheme: "#0B2545, #E63946, #22C55E, #F97316, #7C3AED, #64748B, #F8F9FA",
      fontFamily: "Helvetica Neue",
      generateAll: false,
      seriesConsistency: true,
      ...config,
    };
  }

  async generateAll(): Promise<GeneratedVisual[]> {
    const visuals: GeneratedVisual[] = [];

    if (this.config.forestPlot || this.config.generateAll) {
      const forest = await this.generateForestPlot();
      if (forest) visuals.push(forest);
    }

    if (this.config.funnelPlot || this.config.generateAll) {
      const funnel = await this.generateFunnelPlot();
      if (funnel) visuals.push(funnel);
    }

    if (this.config.riskOfBias || this.config.generateAll) {
      const rob = await this.generateRiskOfBiasPlot();
      if (rob) visuals.push(rob);
    }

    if (this.config.gradeProfile || this.config.generateAll) {
      const grade = await this.generateGRADEProfile();
      if (grade) visuals.push(grade);
    }

    if (this.config.prismaFlow || this.config.generateAll) {
      const prisma = await this.generatePRISMAFlow();
      if (prisma) visuals.push(prisma);
    }

    if (this.config.networkMetaAnalysis || this.config.generateAll) {
      const nma = await this.generateNetworkMetaAnalysis();
      if (nma) visuals.push(nma);
    }

    if (this.config.doseResponse || this.config.generateAll) {
      const dr = await this.generateDoseResponseCurve();
      if (dr) visuals.push(dr);
    }

    this.generatedVisuals = visuals;
    return visuals;
  }

  async generateForestPlot(): Promise<GeneratedVisual | null> {
    if (!this.config.forestPlot) return null;

    const data = this.config.forestPlot;
    const variables: Record<string, string> = {
      study_count: data.studyCount.toString(),
      effect_measure: data.effectMeasure,
      model_type: data.modelType,
      pooled_effect: data.pooledEffect,
      heterogeneity: data.heterogeneity,
      color_scheme: this.config.colorScheme || "#0B2545, #E63946, #F8F9FA",
      font_family: this.config.fontFamily || "Helvetica Neue",
    };

    const request: NanoBananaGenerationRequest = {
      promptId: "forest-plot-meta-analysis",
      variables,
      aspectRatio: "16:9",
      resolution: this.config.resolution as "4K" | "8K",
    };

    const result = await nanoBananaClient.generate(request);
    
    return {
      id: `forest-plot-${Date.now()}`,
      type: "forest-plot",
      title: `Forest Plot: ${data.effectMeasure} (${data.modelType})`,
      imageUrl: result.imageUrl,
      promptId: "forest-plot-meta-analysis",
      variables,
      metadata: result.metadata,
      editableSvgUrl: result.imageUrl.replace(".png", ".svg"),
    };
  }

  async generateFunnelPlot(): Promise<GeneratedVisual | null> {
    if (!this.config.funnelPlot) return null;

    const data = this.config.funnelPlot;
    const variables: Record<string, string> = {
      study_count: data.studyCount.toString(),
      effect_measure: data.effectMeasure,
      precision: data.precisionMeasure,
      pooled_effect: data.pooledEffect.toString(),
      ci_contours: "yes",
      eggers_test: data.eggersTest,
      trim_fill: data.trimFill || "none",
      colors: this.config.colorScheme || "#0B2545, #94A3B8, #E2E8F0, #F8F9FA",
      font_family: this.config.fontFamily || "Helvetica Neue",
    };

    const request: NanoBananaGenerationRequest = {
      promptId: "funnel-plot",
      variables,
      aspectRatio: "16:9",
      resolution: this.config.resolution as "4K" | "8K",
    };

    const result = await nanoBananaClient.generate(request);

    return {
      id: `funnel-plot-${Date.now()}`,
      type: "funnel-plot",
      title: `Funnel Plot: ${data.effectMeasure} (Egger's ${data.eggersTest})`,
      imageUrl: result.imageUrl,
      promptId: "funnel-plot",
      variables,
      metadata: result.metadata,
      editableSvgUrl: result.imageUrl.replace(".png", ".svg"),
    };
  }

  async generateRiskOfBiasPlot(): Promise<GeneratedVisual | null> {
    if (!this.config.riskOfBias) return null;

    const data = this.config.riskOfBias;
    const variables: Record<string, string> = {
      rob_tool: data.tool,
      study_count: data.studies.length.toString(),
      domains: data.domains.join(", "),
      low_color: "#22C55E",
      some_color: "#F97316",
      high_color: "#EF4444",
      ni_color: "#94A3B8",
      study_labels: data.studies.map(s => s.label).join(", "),
      color_scheme: this.config.colorScheme || "#0B2545, #F8F9FA, #E2E8F0",
      font_family: this.config.fontFamily || "Helvetica Neue",
    };

    const request: NanoBananaGenerationRequest = {
      promptId: "risk-of-bias-traffic-light",
      variables,
      aspectRatio: "16:9",
      resolution: this.config.resolution as "4K" | "8K",
    };

    const result = await nanoBananaClient.generate(request);

    return {
      id: `rob-plot-${Date.now()}`,
      type: "risk-of-bias",
      title: `Risk of Bias: ${data.tool} (${data.studies.length} studies)`,
      imageUrl: result.imageUrl,
      promptId: "risk-of-bias-traffic-light",
      variables,
      metadata: result.metadata,
      editableSvgUrl: result.imageUrl.replace(".png", ".svg"),
    };
  }

  async generateGRADEProfile(): Promise<GeneratedVisual | null> {
    if (!this.config.gradeProfile) return null;

    const data = this.config.gradeProfile;
    const variables: Record<string, string> = {
      outcome_count: data.outcomes.length.toString(),
      outcomes: data.outcomes.map(o => o.name).join(", "),
      study_design: data.studyDesign,
      study_counts: data.outcomes.map(o => o.studies.toString()).join(", "),
      participants: data.outcomes.reduce((sum, o) => sum + o.participants, 0).toString(),
      effects: data.outcomes.map(o => o.effect).join(", "),
      certainty: data.outcomes.map(o => o.certainty).join(", "),
      high_color: "#22C55E",
      moderate_color: "#F97316",
      low_color: "#EF4444",
      very_low_color: "#94A3B8",
      color_scheme: this.config.colorScheme || "#0B2545, #F8F9FA, #E2E8F0",
      font_family: this.config.fontFamily || "Helvetica Neue",
    };

    const request: NanoBananaGenerationRequest = {
      promptId: "grade-evidence-profile",
      variables,
      aspectRatio: "16:9",
      resolution: this.config.resolution as "4K" | "8K",
    };

    const result = await nanoBananaClient.generate(request);

    return {
      id: `grade-profile-${Date.now()}`,
      type: "grade-profile",
      title: `GRADE Evidence Profile (${data.outcomes.length} outcomes)`,
      imageUrl: result.imageUrl,
      promptId: "grade-evidence-profile",
      variables,
      metadata: result.metadata,
      editableSvgUrl: result.imageUrl.replace(".png", ".svg"),
    };
  }

  async generatePRISMAFlow(): Promise<GeneratedVisual | null> {
    if (!this.config.prismaFlow) return null;

    const data = this.config.prismaFlow;
    const variables: Record<string, string> = {
      databases: data.databases.join(", "),
      search_date: data.searchDate,
      records_identified: data.recordsIdentified.toString(),
      records_deduped: data.recordsDeduped.toString(),
      records_screened: data.recordsScreened.toString(),
      excluded_title_abstract: data.excludedTitleAbstract.toString(),
      full_text_assessed: data.fullTextAssessed.toString(),
      full_text_excluded: data.fullTextExcluded.toString(),
      exclusion_reasons: Object.entries(data.exclusionReasons)
        .map(([reason, count]) => `${reason} (${count})`)
        .join(", "),
      included_qualitative: data.includedQualitative.toString(),
      included_quantitative: data.includedQuantitative.toString(),
      color_scheme: this.config.colorScheme || "#0B2545, #E63946, #22C55E, #F8F9FA",
      font_family: this.config.fontFamily || "Helvetica Neue",
    };

    const request: NanoBananaGenerationRequest = {
      promptId: "prisma-flow-diagram",
      variables,
      aspectRatio: "16:9",
      resolution: this.config.resolution as "4K" | "8K",
    };

    const result = await nanoBananaClient.generate(request);

    return {
      id: `prisma-flow-${Date.now()}`,
      type: "prisma-flow",
      title: `PRISMA 2020 Flow Diagram (${data.includedQuantitative} studies in meta-analysis)`,
      imageUrl: result.imageUrl,
      promptId: "prisma-flow-diagram",
      variables,
      metadata: result.metadata,
      editableSvgUrl: result.imageUrl.replace(".png", ".svg"),
    };
  }

  async generateNetworkMetaAnalysis(): Promise<GeneratedVisual | null> {
    if (!this.config.networkMetaAnalysis) return null;

    const data = this.config.networkMetaAnalysis;
    const variables: Record<string, string> = {
      treatments: data.treatments.map(t => `${t.id}: ${t.label}`).join(", "),
      node_count: data.treatments.length.toString(),
      edge_count: data.edges.length.toString(),
      node_sizes: data.treatments.map(t => t.sampleSize.toString()).join(", "),
      edge_thickness: "proportional to precision (inverse variance)",
      layout: data.layout,
      sucra: Object.entries(data.sucra)
        .map(([t, v]) => `${t} (${v}%)`)
        .join(", "),
      node_colors: this.config.colorScheme?.split(",")[0] || "#0B2545",
      colors: this.config.colorScheme || "#0B2545, #374151, #F8F9FA",
      font_family: this.config.fontFamily || "Helvetica Neue",
    };

    const request: NanoBananaGenerationRequest = {
      promptId: "network-meta-analysis",
      variables,
      aspectRatio: "16:9",
      resolution: this.config.resolution as "4K" | "8K",
    };

    const result = await nanoBananaClient.generate(request);

    return {
      id: `nma-plot-${Date.now()}`,
      type: "network-meta-analysis",
      title: `Network Meta-Analysis Geometry (${data.treatments.length} treatments)`,
      imageUrl: result.imageUrl,
      promptId: "network-meta-analysis",
      variables,
      metadata: result.metadata,
      editableSvgUrl: result.imageUrl.replace(".png", ".svg"),
    };
  }

  async generateDoseResponseCurve(): Promise<GeneratedVisual | null> {
    if (!this.config.doseResponse) return null;

    const data = this.config.doseResponse;
    const variables: Record<string, string> = {
      model: data.model,
      exposure_range: data.exposureRange,
      reference: data.reference,
      knots: data.knots.join(", "),
      key_doses: Object.entries(data.keyDoses)
        .map(([dose, est]) => `${dose}: ${est}`)
        .join("; "),
      nonlinear_p: data.nonlinearP,
      study_count: data.studyCount.toString(),
      ci_color: this.config.colorScheme?.split(",")[0] || "#0B2545",
      point_style: "solid circles",
      colors: this.config.colorScheme || "#0B2545, #E2E8F0, #94A3B8, #F8F9FA",
      font_family: this.config.fontFamily || "Helvetica Neue",
    };

    const request: NanoBananaGenerationRequest = {
      promptId: "dose-response-curve",
      variables,
      aspectRatio: "16:9",
      resolution: this.config.resolution as "4K" | "8K",
    };

    const result = await nanoBananaClient.generate(request);

    return {
      id: `dose-response-${Date.now()}`,
      type: "dose-response",
      title: `Dose-Response Curve (${data.model})`,
      imageUrl: result.imageUrl,
      promptId: "dose-response-curve",
      variables,
      metadata: result.metadata,
      editableSvgUrl: result.imageUrl.replace(".png", ".svg"),
    };
  }

  async generatePublicationFigurePanel(
    panels: Array<{ id: string; title: string; type: string }>,
    arrangement: string = "2×2 grid",
    journal: string = "Lancet/NEJM/JAMA/BMJ"
  ): Promise<GeneratedVisual | null> {
    const variables: Record<string, string> = {
      panels: panels.map(p => `${p.id}: ${p.title}`).join("; "),
      arrangement,
      panel_labels: panels.map(p => p.id).join(", "),
      title: `Figure 1. ${panels.map(p => p.title).join("; ")}`,
      journal,
      print_size: "180mm (full page)",
      colors: this.config.colorScheme || "#0B2545, #E63946, #22C55E, #F97316, #7C3AED, #374151",
      font_family: this.config.fontFamily || "Helvetica Neue",
    };

    const request: NanoBananaGenerationRequest = {
      promptId: "publication-figure-panel",
      variables,
      aspectRatio: "16:9",
      resolution: "8K",
    };

    const result = await nanoBananaClient.generate(request);

    return {
      id: `pub-figure-${Date.now()}`,
      type: "publication-figure-panel",
      title: `Publication Figure Panel (${arrangement})`,
      imageUrl: result.imageUrl,
      promptId: "publication-figure-panel",
      variables,
      metadata: result.metadata,
      editableSvgUrl: result.imageUrl.replace(".png", ".svg"),
    };
  }

  async generateThesisFigureSeries(
    figureTypes: string[],
    theme: string,
    palette?: string
  ): Promise<GeneratedVisual[]> {
    const variables: Record<string, string> = {
      figure_count: figureTypes.length.toString(),
      figure_types: figureTypes.join(", "),
      theme,
      palette: palette || this.config.colorScheme || "Primary: #0B2545; Secondary: #1E40AF; Accent: #E63946; Success: #22C55E; Warning: #F97316; Neutral: #64748B; Background: #F8F9FA",
      typography: "Titles: Helvetica Neue Bold 14pt; Axis: Helvetica Neue 10pt; Ticks: Helvetica Neue 8pt; Legends: Helvetica Neue 9pt; Footnotes: Helvetica Neue 7pt",
      grid: "8pt baseline grid, 16pt margins, consistent panel spacing",
    };

    const request: NanoBananaGenerationRequest = {
      promptId: "thesis-figure-series",
      variables,
      aspectRatio: "16:9",
      resolution: "4K",
    };

    const result = await nanoBananaClient.generate(request);

    // Returns a single result representing the series
    return [{
      id: `thesis-series-${Date.now()}`,
      type: "thesis-figure-series",
      title: `Thesis Figure Series: ${theme} (${figureTypes.length} figures)`,
      imageUrl: result.imageUrl,
      promptId: "thesis-figure-series",
      variables,
      metadata: result.metadata,
    }];
  }

  getGeneratedVisuals(): GeneratedVisual[] {
    return this.generatedVisuals;
  }

  getVisualByType(type: string): GeneratedVisual | undefined {
    return this.generatedVisuals.find(v => v.type === type);
  }

  exportManifest(): string {
    return JSON.stringify({
      generatedAt: new Date().toISOString(),
      config: this.config,
      visuals: this.generatedVisuals.map(v => ({
        id: v.id,
        type: v.type,
        title: v.title,
        imageUrl: v.imageUrl,
        editableSvgUrl: v.editableSvgUrl,
        promptId: v.promptId,
        variables: v.variables,
        metadata: v.metadata,
      })),
    }, null, 2);
  }
}

// ============================================================
// CONVENIENCE FUNCTIONS
// ============================================================

export async function generateForestPlot(
  data: ForestPlotData,
  options?: Partial<EvidenceSynthesisVisualConfig>
): Promise<GeneratedVisual | null> {
  const generator = new EvidenceSynthesisVisualGenerator({
    forestPlot: data,
    ...options,
  });
  return generator.generateForestPlot();
}

export async function generateFunnelPlot(
  data: FunnelPlotData,
  options?: Partial<EvidenceSynthesisVisualConfig>
): Promise<GeneratedVisual | null> {
  const generator = new EvidenceSynthesisVisualGenerator({
    funnelPlot: data,
    ...options,
  });
  return generator.generateFunnelPlot();
}

export async function generateRiskOfBiasPlot(
  data: RiskOfBiasData,
  options?: Partial<EvidenceSynthesisVisualConfig>
): Promise<GeneratedVisual | null> {
  const generator = new EvidenceSynthesisVisualGenerator({
    riskOfBias: data,
    ...options,
  });
  return generator.generateRiskOfBiasPlot();
}

export async function generateGRADEProfile(
  data: GRADEProfileData,
  options?: Partial<EvidenceSynthesisVisualConfig>
): Promise<GeneratedVisual | null> {
  const generator = new EvidenceSynthesisVisualGenerator({
    gradeProfile: data,
    ...options,
  });
  return generator.generateGRADEProfile();
}

export async function generatePRISMAFlow(
  data: PRISMAFlowData,
  options?: Partial<EvidenceSynthesisVisualConfig>
): Promise<GeneratedVisual | null> {
  const generator = new EvidenceSynthesisVisualGenerator({
    prismaFlow: data,
    ...options,
  });
  return generator.generatePRISMAFlow();
}

export async function generateNetworkMetaAnalysis(
  data: NetworkMetaAnalysisData,
  options?: Partial<EvidenceSynthesisVisualConfig>
): Promise<GeneratedVisual | null> {
  const generator = new EvidenceSynthesisVisualGenerator({
    networkMetaAnalysis: data,
    ...options,
  });
  return generator.generateNetworkMetaAnalysis();
}

export async function generateDoseResponseCurve(
  data: DoseResponseData,
  options?: Partial<EvidenceSynthesisVisualConfig>
): Promise<GeneratedVisual | null> {
  const generator = new EvidenceSynthesisVisualGenerator({
    doseResponse: data,
    ...options,
  });
  return generator.generateDoseResponseCurve();
}

export async function generateFullEvidenceSynthesisSuite(
  config: EvidenceSynthesisVisualConfig
): Promise<GeneratedVisual[]> {
  const generator = new EvidenceSynthesisVisualGenerator(config);
  return generator.generateAll();
}

export function getAvailableVisualTypes() {
  return [
    { id: "forest-plot-meta-analysis", name: "Forest Plot (Meta-Analysis)", capability: "editable-svg-scene" },
    { id: "funnel-plot", name: "Funnel Plot (Publication Bias)", capability: "editable-svg-scene" },
    { id: "risk-of-bias-traffic-light", name: "Risk of Bias Traffic Light", capability: "precision-mask" },
    { id: "grade-evidence-profile", name: "GRADE Evidence Profile", capability: "editable-svg-scene" },
    { id: "prisma-flow-diagram", name: "PRISMA 2020 Flow Diagram", capability: "layer-decomposition" },
    { id: "network-meta-analysis", name: "Network Meta-Analysis Geometry", capability: "editable-svg-scene" },
    { id: "dose-response-curve", name: "Dose-Response Curve", capability: "editable-svg-scene" },
    { id: "publication-figure-panel", name: "Multi-Panel Publication Figure (8K)", capability: "native-8k-upscale" },
    { id: "thesis-figure-series", name: "Consistent Thesis Figure Series", capability: "multi-ref-consistency" },
  ];
}

export default {
  EvidenceSynthesisVisualGenerator,
  generateForestPlot,
  generateFunnelPlot,
  generateRiskOfBiasPlot,
  generateGRADEProfile,
  generatePRISMAFlow,
  generateNetworkMetaAnalysis,
  generateDoseResponseCurve,
  generateFullEvidenceSynthesisSuite,
  generatePublicationFigurePanel: EvidenceSynthesisVisualGenerator.prototype.generatePublicationFigurePanel,
  generateThesisFigureSeries: EvidenceSynthesisVisualGenerator.prototype.generateThesisFigureSeries,
  getAvailableVisualTypes,
};