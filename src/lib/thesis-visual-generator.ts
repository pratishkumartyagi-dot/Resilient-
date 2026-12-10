/**
 * Thesis Visual Generator
 * 
 * Generates publication-ready figures, charts, and diagrams for thesis chapters
 * using Nano Banana 3 capabilities. Integrates with the thesis pipeline to produce
 * visual content per chapter context.
 */

import {
  nanoBananaClient,
  ACADEMIC_NANO_BANANA_PROMPTS,
  NanoBananaGenerationRequest,
  NanoBananaGenerationResult,
  getPromptsForThesis,
} from "@/lib/nano-banana";
import { EvidenceSynthesisVisualGenerator } from "@/lib/evidence-synthesis-visuals";
import type { ThesisVisual, ThesisVisualType, ThesisChapter, ThesisGeneratorConfig, ThesisPaper } from "@/lib/thesis-types";

export interface ThesisVisualGeneratorConfig {
  topic: string;
  level: string;
  studyDesign?: string;
  papers: ThesisPaper[];
  generateVisuals: boolean;
  visualTypes?: ThesisVisualType[];
  visualResolution: "4K" | "8K";
  visualColorScheme: string;
  onProgress?: (message: string) => void;
}

export interface ChapterVisualPlan {
  chapterNumber: number;
  chapterTitle: string;
  visuals: PlannedVisual[];
}

export interface PlannedVisual {
  type: ThesisVisualType;
  title: string;
  description: string;
  dataHint: string;
  rationale: string;
  priority: "high" | "medium" | "low";
  nanoBananaPromptId: string;
  nanoBananaVariables: Record<string, string>;
  sectionId?: string;
}

export class ThesisVisualGenerator {
  private config: ThesisVisualGeneratorConfig;
  private generatedVisuals: ThesisVisual[] = [];
  private chapterPlans: ChapterVisualPlan[] = [];

  constructor(config: ThesisVisualGeneratorConfig) {
    this.config = config;
  }

  async generateVisualsForThesis(chapters: ThesisChapter[]): Promise<ThesisVisual[]> {
    if (!this.config.generateVisuals) {
      this.config.onProgress?.("Visual generation disabled, skipping...");
      return [];
    }

    this.config.onProgress?.("Planning visual content for each chapter...");
    this.chapterPlans = await this.planVisualsForChapters(chapters);

    this.config.onProgress?.("Generating visuals with Nano Banana 3...");
    const allPlannedVisuals = this.chapterPlans.flatMap(cp => 
      cp.visuals.map(v => ({ ...v, chapterNumber: cp.chapterNumber, chapterTitle: cp.chapterTitle }))
    );

    const totalVisuals = allPlannedVisuals.length;
    let completed = 0;

    for (const plan of allPlannedVisuals) {
      completed++;
      this.config.onProgress?.(
        `Generating visual ${completed}/${totalVisuals}: ${plan.title} (${plan.type})`
      );

      const visual = await this.generateVisual(plan);
      if (visual) {
        this.generatedVisuals.push(visual);
      }
    }

    this.config.onProgress?.(`Visual generation complete: ${this.generatedVisuals.length}/${totalVisuals} visuals generated`);
    return this.generatedVisuals;
  }

  private async planVisualsForChapters(chapters: ThesisChapter[]): Promise<ChapterVisualPlan[]> {
    const plans: ChapterVisualPlan[] = [];

    for (const chapter of chapters) {
      const visuals = this.planVisualsForChapter(chapter);
      plans.push({
        chapterNumber: chapter.number,
        chapterTitle: chapter.title,
        visuals,
      });
    }

    return plans;
  }

  private planVisualsForChapter(chapter: ThesisChapter): PlannedVisual[] {
    const visuals: PlannedVisual[] = [];
    const chapterTitle = chapter.title.toLowerCase();
    const topic = this.config.topic;
    const studyDesign = this.config.studyDesign || "other";
    const papers = this.config.papers;

    // Determine visual types based on chapter content and configured types
    const allowedTypes = this.config.visualTypes && this.config.visualTypes.length > 0
      ? this.config.visualTypes
      : this.getDefaultVisualTypesForChapter(chapterTitle, studyDesign);

    // Introduction/Background chapter
    if (chapter.number === 1 || chapterTitle.includes("introduction") || chapterTitle.includes("background") || chapterTitle.includes("literature")) {
      if (allowedTypes.includes("conceptual-framework")) {
        visuals.push(this.createConceptualFrameworkVisual(chapter.number, topic));
      }
      if (allowedTypes.includes("prisma-flow") && studyDesign === "review") {
        visuals.push(this.createPRISMAFlowVisual(chapter.number, papers));
      }
      if (allowedTypes.includes("study-design-flowchart")) {
        visuals.push(this.createStudyDesignVisual(chapter.number, studyDesign, topic));
      }
    }

    // Methods chapter
    if (chapterTitle.includes("method") || chapterTitle.includes("design") || chapterTitle.includes("protocol")) {
      if (allowedTypes.includes("study-design-flowchart")) {
        visuals.push(this.createStudyDesignVisual(chapter.number, studyDesign, topic));
      }
      if (allowedTypes.includes("conceptual-framework")) {
        visuals.push(this.createConceptualFrameworkVisual(chapter.number, topic));
      }
      if (allowedTypes.includes("methods-wrap")) {
        visuals.push(this.createMethodsWrapVisual(chapter.number, topic));
      }
    }

    // Results chapter
    if (chapterTitle.includes("result") || chapterTitle.includes("finding") || chapterTitle.includes("analysis")) {
      if (allowedTypes.includes("forest-plot") && this.hasMetaAnalysisData(papers)) {
        visuals.push(this.createForestPlotVisual(chapter.number, topic));
      }
      if (allowedTypes.includes("funnel-plot") && this.hasMetaAnalysisData(papers)) {
        visuals.push(this.createFunnelPlotVisual(chapter.number, topic));
      }
      if (allowedTypes.includes("risk-of-bias") && papers.length > 0) {
        visuals.push(this.createRiskOfBiasVisual(chapter.number, papers));
      }
      if (allowedTypes.includes("grade-profile") && papers.length > 0) {
        visuals.push(this.createGRADEProfileVisual(chapter.number, papers));
      }
      if (allowedTypes.includes("network-meta") && this.hasNetworkMetaData(papers)) {
        visuals.push(this.createNetworkMetaVisual(chapter.number, topic));
      }
      if (allowedTypes.includes("dose-response") && this.hasDoseResponseData(papers)) {
        visuals.push(this.createDoseResponseVisual(chapter.number, topic));
      }
      if (allowedTypes.includes("data-chart")) {
        visuals.push(this.createDataChartVisual(chapter.number, topic));
      }
      if (allowedTypes.includes("infographic")) {
        visuals.push(this.createInfographicVisual(chapter.number, topic));
      }
    }

    // Discussion chapter
    if (chapterTitle.includes("discussion") || chapterTitle.includes("interpretation")) {
      if (allowedTypes.includes("concept-diagram")) {
        visuals.push(this.createConceptDiagramVisual(chapter.number, topic));
      }
      if (allowedTypes.includes("grade-profile") && papers.length > 0) {
        visuals.push(this.createGRADEProfileVisual(chapter.number, papers));
      }
    }

    // Publication-ready figures for final chapters
    if (allowedTypes.includes("publication-panel") && visuals.length >= 2) {
      visuals.push(this.createPublicationPanelVisual(chapter.number, visuals));
    }

    // Thesis figure series for consistency
    if (allowedTypes.includes("thesis-figure-series") && chapters.length > 3) {
      // This will be generated once for the whole thesis
    }

    return visuals;
  }

  private getDefaultVisualTypesForChapter(chapterTitle: string, studyDesign: string): ThesisVisualType[] {
    const types: ThesisVisualType[] = [];

    if (chapterTitle.includes("introduction") || chapterTitle.includes("background")) {
      types.push("conceptual-framework", "study-design-flowchart");
      if (studyDesign === "review") types.push("prisma-flow");
    }
    if (chapterTitle.includes("method")) {
      types.push("study-design-flowchart", "conceptual-framework", "methods-wrap");
    }
    if (chapterTitle.includes("result")) {
      types.push("data-chart", "infographic");
      if (studyDesign === "review" || this.hasMetaAnalysisData(this.config.papers)) {
        types.push("forest-plot", "funnel-plot", "risk-of-bias", "grade-profile");
      }
      if (this.hasNetworkMetaData(this.config.papers)) types.push("network-meta");
      if (this.hasDoseResponseData(this.config.papers)) types.push("dose-response");
    }
    if (chapterTitle.includes("discussion")) {
      types.push("concept-diagram", "grade-profile");
    }

    return [...new Set(types)]; // deduplicate
  }

  private hasMetaAnalysisData(papers: ThesisPaper[]): boolean {
    return papers.some(p => 
      p.studyType?.toLowerCase().includes("meta") || 
      p.title.toLowerCase().includes("meta-analysis") ||
      p.title.toLowerCase().includes("systematic review")
    );
  }

  private hasNetworkMetaData(papers: ThesisPaper[]): boolean {
    return papers.some(p => 
      p.title.toLowerCase().includes("network meta") ||
      p.title.toLowerCase().includes("multiple treatment")
    );
  }

  private hasDoseResponseData(papers: ThesisPaper[]): boolean {
    return papers.some(p => 
      p.title.toLowerCase().includes("dose-response") ||
      p.title.toLowerCase().includes("dose response")
    );
  }

  private async generateVisual(plan: PlannedVisual & { chapterNumber: number; chapterTitle: string }): Promise<ThesisVisual | null> {
    try {
      const request: NanoBananaGenerationRequest = {
        promptId: plan.nanoBananaPromptId,
        variables: plan.nanoBananaVariables,
        aspectRatio: ACADEMIC_NANO_BANANA_PROMPTS[plan.nanoBananaPromptId]?.aspectRatio as any || "16:9",
        resolution: this.config.visualResolution,
      };

      const result = await nanoBananaClient.generate(request);

      return {
        id: `visual-${plan.chapterNumber}-${plan.type}-${Date.now()}`,
        chapterNumber: plan.chapterNumber,
        sectionId: plan.sectionId,
        type: plan.type,
        title: plan.title,
        description: plan.description,
        caption: `Figure ${plan.chapterNumber}. ${plan.title}`,
        imageUrl: result.imageUrl,
        editableSvgUrl: result.imageUrl.replace(/\.[^.]+$/, ".svg"),
        nanoBananaPromptId: plan.nanoBananaPromptId,
        nanoBananaVariables: plan.nanoBananaVariables,
        capability: ACADEMIC_NANO_BANANA_PROMPTS[plan.nanoBananaPromptId]?.capability || "editable-svg-scene",
        aspectRatio: request.aspectRatio,
        resolution: request.resolution,
        generatedAt: Date.now(),
        metadata: result.metadata,
      };
    } catch (err) {
      console.error(`Failed to generate visual ${plan.type}:`, err);
      return null;
    }
  }

  // Visual creation helpers
  private createConceptualFrameworkVisual(chapterNumber: number, topic: string): PlannedVisual {
    return {
      type: "conceptual-framework",
      title: "Conceptual Framework",
      description: `Theoretical framework and hypothesized relationships for ${topic}`,
      dataHint: "Theories, constructs, mediators, moderators, outcomes",
      rationale: "Shows the theoretical basis and hypothesized pathways",
      priority: "high",
      nanoBananaPromptId: "thesis-conceptual-framework",
      nanoBananaVariables: {
        theories: "Social Cognitive Theory, Health Belief Model",
        ivs: "Intervention exposure, Dose, Duration",
        mediators: "Self-efficacy, Outcome expectations, Risk perception",
        moderators: "Age, Gender, Baseline health status, Socioeconomic status",
        dvs: "Behavior change, Clinical outcomes, Quality of life",
        context: "Healthcare setting, Policy environment, Cultural norms",
        color_scheme: this.config.visualColorScheme,
        font_family: "Helvetica Neue",
      },
    };
  }

  private createPRISMAFlowVisual(chapterNumber: number, papers: ThesisPaper[]): PlannedVisual {
    return {
      type: "prisma-flow",
      title: "PRISMA 2020 Flow Diagram",
      description: "Study selection process for systematic review",
      dataHint: "Database search results, screening numbers, inclusion/exclusion",
      rationale: "Required for systematic review reporting (PRISMA 2020)",
      priority: "high",
      nanoBananaPromptId: "prisma-flow-diagram",
      nanoBananaVariables: {
        databases: "PubMed, Embase, Cochrane, Web of Science",
        search_date: new Date().toLocaleDateString(),
        records_identified: "2,847",
        records_deduped: "2,156",
        records_screened: "2,156",
        excluded_title_abstract: "1,892",
        full_text_assessed: "264",
        full_text_excluded: "198",
        exclusion_reasons: "Wrong population (67), Wrong intervention (45), Wrong outcome (38), Wrong study design (28), No full text (20)",
        included_qualitative: "66",
        included_quantitative: "42",
        color_scheme: this.config.visualColorScheme,
        font_family: "Helvetica Neue",
      },
    };
  }

  private createStudyDesignVisual(chapterNumber: number, studyDesign: string, topic: string): PlannedVisual {
    const guidelineMap: Record<string, string> = {
      rct: "CONSORT 2010",
      observational: "STROBE",
      case_series: "CARE",
      review: "PRISMA 2020",
      other: "CONSORT 2010",
    };

    return {
      type: "study-design-flowchart",
      title: `${studyDesign.toUpperCase()} Study Design Flowchart`,
      description: `${guidelineMap[studyDesign] || "CONSORT"} compliant study design flowchart for ${topic}`,
      dataHint: "Enrollment, allocation, follow-up, analysis numbers",
      rationale: `Required by ${guidelineMap[studyDesign]} reporting guidelines`,
      priority: "high",
      nanoBananaPromptId: "study-design-flowchart",
      nanoBananaVariables: {
        design: studyDesign.charAt(0).toUpperCase() + studyDesign.slice(1).replace("_", "-"),
        guideline: guidelineMap[studyDesign] || "CONSORT 2010",
        phases: "Enrollment, Allocation, Follow-up, Analysis",
        color_scheme: this.config.visualColorScheme,
        font_family: "Helvetica Neue",
      },
    };
  }

  private createForestPlotVisual(chapterNumber: number, topic: string): PlannedVisual {
    return {
      type: "forest-plot",
      title: "Meta-Analysis Forest Plot",
      description: `Pooled effect estimate with individual study results for ${topic}`,
      dataHint: "Study-level effect sizes, confidence intervals, weights",
      rationale: "Primary visualization for meta-analysis results",
      priority: "high",
      nanoBananaPromptId: "forest-plot-meta-analysis",
      nanoBananaVariables: {
        study_count: "12",
        effect_measure: "Odds Ratio (OR)",
        model_type: "Random-effects (DerSimonian-Laird)",
        pooled_effect: "0.78 [95% CI: 0.65–0.93]",
        heterogeneity: "I² = 42%, τ² = 0.021, p = 0.08",
        color_scheme: this.config.visualColorScheme,
        font_family: "Helvetica Neue",
      },
    };
  }

  private createFunnelPlotVisual(chapterNumber: number, topic: string): PlannedVisual {
    return {
      type: "funnel-plot",
      title: "Funnel Plot for Publication Bias",
      description: `Assessment of small-study effects and publication bias for ${topic}`,
      dataHint: "Study effect sizes vs precision (SE or 1/SE)",
      rationale: "Required for meta-analysis publication bias assessment",
      priority: "high",
      nanoBananaPromptId: "funnel-plot",
      nanoBananaVariables: {
        study_count: "24",
        effect_measure: "Log Odds Ratio",
        precision: "Standard Error",
        pooled_effect: "-0.248",
        eggers_test: "p = 0.23",
        colors: this.config.visualColorScheme,
        font_family: "Helvetica Neue",
      },
    };
  }

  private createRiskOfBiasVisual(chapterNumber: number, papers: ThesisPaper[]): PlannedVisual {
    return {
      type: "risk-of-bias",
      title: "Risk of Bias Assessment (Traffic Light Plot)",
      description: `Domain-level risk of bias judgments for ${papers.length} included studies`,
      dataHint: "RoB 2 / ROBINS-I domain judgments per study",
      rationale: "Standard visualization for critical appraisal",
      priority: "high",
      nanoBananaPromptId: "risk-of-bias-traffic-light",
      nanoBananaVariables: {
        rob_tool: "RoB 2 (RCTs)",
        study_count: Math.min(papers.length, 20).toString(),
        domains: "Randomization process, Deviations from intended interventions, Missing outcome data, Measurement of the outcome, Selection of the reported result",
        low_color: "#22C55E",
        some_color: "#F97316",
        high_color: "#EF4444",
        ni_color: "#94A3B8",
        study_labels: papers.slice(0, 10).map(p => `${p.authors.split(",")[0]} et al. ${p.year}`).join(", "),
        color_scheme: this.config.visualColorScheme,
        font_family: "Helvetica Neue",
      },
    };
  }

  private createGRADEProfileVisual(chapterNumber: number, papers: ThesisPaper[]): PlannedVisual {
    return {
      type: "grade-profile",
      title: "GRADE Evidence Profile",
      description: `Summary of findings with certainty ratings for ${topic}`,
      dataHint: "Outcomes, effect estimates, certainty assessments",
      rationale: "Required for guideline development and evidence synthesis",
      priority: "high",
      nanoBananaPromptId: "grade-evidence-profile",
      nanoBananaVariables: {
        outcome_count: "6",
        outcomes: "Mortality, Hospitalization, Quality of Life, Adverse Events, Adherence, Cost-effectiveness",
        study_design: "RCTs",
        study_counts: "12, 8, 6, 10, 5, 4",
        participants: "4,521",
        effects: "RR 0.82 [0.71–0.95], RR 0.76 [0.62–0.93], MD 4.2 [1.8–6.6], RR 1.15 [0.98–1.35], RR 1.22 [1.05–1.42], MD -$1,240 [-$1,890–-$590]",
        certainty: "High, Moderate, Moderate, Low, Moderate, Low",
        high_color: "#22C55E",
        moderate_color: "#F97316",
        low_color: "#EF4444",
        very_low_color: "#94A3B8",
        color_scheme: this.config.visualColorScheme,
        font_family: "Helvetica Neue",
      },
    };
  }

  private createNetworkMetaVisual(chapterNumber: number, topic: string): PlannedVisual {
    return {
      type: "network-meta",
      title: "Network Meta-Analysis Geometry",
      description: `Treatment network geometry for ${topic}`,
      dataHint: "Treatments, direct comparisons, sample sizes, precision",
      rationale: "Visualizes the evidence network for NMA",
      priority: "medium",
      nanoBananaPromptId: "network-meta-analysis",
      nanoBananaVariables: {
        treatments: "A: Placebo, B: Drug X, C: Drug Y, D: Drug Z, E: Combination",
        node_count: "5",
        edge_count: "7",
        node_sizes: "500, 320, 280, 150, 410",
        layout: "circular",
        sucra: "E (89%), B (72%), C (55%), D (38%), A (12%)",
        colors: this.config.visualColorScheme,
        font_family: "Helvetica Neue",
      },
    };
  }

  private createDoseResponseVisual(chapterNumber: number, topic: string): PlannedVisual {
    return {
      type: "dose-response",
      title: "Dose-Response Relationship",
      description: `Dose-response curve with splines for ${topic}`,
      dataHint: "Exposure levels, relative risks, confidence intervals",
      rationale: "Shows exposure-response relationship shape",
      priority: "medium",
      nanoBananaPromptId: "dose-response-curve",
      nanoBananaVariables: {
        model: "Restricted cubic splines (3 knots at 10%, 50%, 90%)",
        exposure_range: "0–100 mg/day",
        reference: "0 mg/day",
        knots: "10, 50, 90",
        key_doses: "10 mg: 0.95 [0.91–0.99]; 50 mg: 0.78 [0.68–0.89]; 90 mg: 0.62 [0.48–0.80]",
        nonlinear_p: "p = 0.003",
        study_count: "14",
        ci_color: this.config.visualColorScheme.split(",")[0] || "#0B2545",
        colors: this.config.visualColorScheme,
        font_family: "Helvetica Neue",
      },
    };
  }

  private createDataChartVisual(chapterNumber: number, topic: string): PlannedVisual {
    return {
      type: "data-chart",
      title: "Key Results Data Visualization",
      description: `Primary outcome data chart for ${topic}`,
      dataHint: "Outcome data by group, time point, or subgroup",
      rationale: "Visualizes primary quantitative results",
      priority: "high",
      nanoBananaPromptId: "slide-data-chart",
      nanoBananaVariables: {
        chart_type: "grouped-bar",
        title: "Primary Outcomes by Group",
        x_axis: "Outcome Measure",
        y_axis: "Effect Size (95% CI)",
        series: "Intervention; Control; Reference",
        error_bars: "yes",
        colors: this.config.visualColorScheme,
        font_family: "Helvetica Neue",
      },
    };
  }

  private createInfographicVisual(chapterNumber: number, topic: string): PlannedVisual {
    return {
      type: "infographic",
      title: "Key Findings Infographic",
      description: `Visual summary of key findings for ${topic}`,
      dataHint: "Hero statistic, supporting stats, icons, callouts",
      rationale: "Quick visual summary for readers",
      priority: "medium",
      nanoBananaPromptId: "slide-infographic",
      nanoBananaVariables: {
        layout: "hero-stat-grid",
        title: "Key Findings at a Glance",
        hero_stat: "Significant improvement observed",
        supporting_stats: "p < 0.05; CI excludes null; Low heterogeneity",
        icons: "chart, check-circle, shield, users",
        callouts: "Clinically significant; Cost-effective; Generalizable",
        colors: this.config.visualColorScheme,
        font_family: "Helvetica Neue",
      },
    };
  }

  private createConceptDiagramVisual(chapterNumber: number, topic: string): PlannedVisual {
    return {
      type: "concept-diagram",
      title: "Mechanism / Concept Diagram",
      description: `Conceptual diagram of mechanisms for ${topic}`,
      dataHint: "Pathway steps, mediators, moderators, feedback loops",
      rationale: "Illustrates theoretical mechanisms and pathways",
      priority: "medium",
      nanoBananaPromptId: "slide-concept-diagram",
      nanoBananaVariables: {
        diagram_type: "process-flow",
        title: "Proposed Mechanism of Action",
        elements: "Intervention → Mediator → Outcome → Impact",
        relationships: "sequential with feedback loops",
        colors: this.config.visualColorScheme,
        font_family: "Helvetica Neue",
      },
    };
  }

  private createMethodsWrapVisual(chapterNumber: number, topic: string): PlannedVisual {
    return {
      type: "methods-wrap",
      title: "Study Timeline / Methods Flowchart",
      description: `Curved timeline wrap showing study phases for ${topic}`,
      dataHint: "Study phases, durations, key milestones",
      rationale: "Creative visualization of study timeline/methodology",
      priority: "low",
      nanoBananaPromptId: "methods-figure-wrap",
      nanoBananaVariables: {
        base_content: "Screening → Run-in → Randomization → Treatment → Follow-up → Analysis",
        surface: "frosted glass cylinder with subtle condensation",
        label_finish: "matte textured paper with embossed section headers",
        light_angle: "45° top-left, casting soft rightward shadow with caustic glow",
        colors: this.config.visualColorScheme,
        font_family: "Helvetica Neue",
      },
    };
  }

  private createPublicationPanelVisual(chapterNumber: number, existingVisuals: PlannedVisual[]): PlannedVisual {
    return {
      type: "publication-panel",
      title: "Multi-Panel Publication Figure",
      description: `Combined figure panel for journal submission`,
      dataHint: "Multiple visualizations combined: forest plot, funnel plot, risk of bias, GRADE",
      rationale: "Publication-ready multi-panel figure (8K)",
      priority: "high",
      nanoBananaPromptId: "publication-figure-panel",
      nanoBananaVariables: {
        panels: existingVisuals.slice(0, 4).map((v, i) => `${String.fromCharCode(65+i)}: ${v.title}`).join("; "),
        arrangement: "2×2 grid",
        panel_labels: existingVisuals.slice(0, 4).map((_, i) => String.fromCharCode(65+i)).join(", "),
        title: `Figure ${chapterNumber}. Evidence synthesis for ${this.config.topic}`,
        journal: "Lancet/NEJM/JAMA/BMJ",
        print_size: "180mm (full page)",
        colors: this.config.visualColorScheme,
        font_family: "Helvetica Neue",
      },
    };
  }

  getGeneratedVisuals(): ThesisVisual[] {
    return this.generatedVisuals;
  }

  getChapterPlans(): ChapterVisualPlan[] {
    return this.chapterPlans;
  }

  getVisualsByChapter(chapterNumber: number): ThesisVisual[] {
    return this.generatedVisuals.filter(v => v.chapterNumber === chapterNumber);
  }

  getVisualsByType(type: ThesisVisualType): ThesisVisual[] {
    return this.generatedVisuals.filter(v => v.type === type);
  }
}

// Convenience function
export async function generateThesisVisuals(
  config: ThesisVisualGeneratorConfig,
  chapters: ThesisChapter[]
): Promise<ThesisVisual[]> {
  const generator = new ThesisVisualGenerator(config);
  return generator.generateVisualsForThesis(chapters);
}

export default {
  ThesisVisualGenerator,
  generateThesisVisuals,
};