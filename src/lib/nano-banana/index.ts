/**
 * Nano Banana 3 (GEMPIX 3) Integration Module
 * 
 * Provides 10 core capabilities for pixel-locked editing, native 8K output,
 * transparent layers, editable SVG surfaces, and 14-reference brand consistency.
 * 
 * Based on: https://github.com/nexu-io/awesome-nano-banana-3-prompts
 * Live studio: https://banana3.live (100 free generations)
 * MCP/API: https://banana3.live/api
 */

export type NanoBananaCapability =
  | "precision-mask"
  | "local-selection"
  | "layer-decomposition"
  | "hex-font-control"
  | "transparent-cutout"
  | "editable-svg-scene"
  | "depth-relighting"
  | "native-8k-upscale"
  | "multi-ref-consistency"
  | "batch-gcs-pipeline";

export type NanoBananaScene =
  | "ecommerce-product"
  | "brand-poster"
  | "video-keyframe"
  | "ui-design-canvas"
  | "explainer-ppt"
  | "game-assets"
  | "social-media"
  | "youtube-thumbnail"
  | "comic-storyboard"
  | "profile-avatar";

export type AspectRatio = "1:1" | "3:4" | "4:5" | "9:16" | "16:9";
export type Resolution = "4K" | "8K";

export interface NanoBananaPromptVariable {
  name: string;
  labelEn: string;
  labelZh: string;
  defaultValue: string;
}

export interface NanoBananaPrompt {
  id: string;
  slug: string;
  featured: boolean;
  capability: NanoBananaCapability;
  scenes: NanoBananaScene[];
  tags: string[];
  modelBadge: string;
  aspectRatio: AspectRatio;
  resolution: Resolution;
  requiresReferenceImage: boolean;
  referenceCount: number;
  author: {
    name: string;
    handle: string;
    url: string;
  };
  createdAt: string;
  image: string;
  variables: NanoBananaPromptVariable[];
  en: {
    title: string;
    summary: string;
    prompt: string;
    workflowTip: string;
  };
  zh: {
    title: string;
    summary: string;
    prompt: string;
    workflowTip: string;
  };
}

export interface NanoBananaGenerationRequest {
  promptId: string;
  variables: Record<string, string>;
  referenceImages?: string[]; // base64 or URLs
  aspectRatio?: AspectRatio;
  resolution?: Resolution;
  seed?: number;
}

export interface NanoBananaGenerationResult {
  imageUrl: string;
  imageBase64?: string;
  metadata: {
    promptId: string;
    variables: Record<string, string>;
    aspectRatio: AspectRatio;
    resolution: Resolution;
    seed: number;
    generationTimeMs: number;
  };
}

// ============================================================
// CAPABILITY DEFINITIONS
// ============================================================

export const NANO_BANANA_CAPABILITIES: Record<NanoBananaCapability, {
  badge: string;
  name: string;
  description: string;
  useCases: string[];
  promptCount: number;
}> = {
  "precision-mask": {
    badge: "PIXEL LOCK",
    name: "Precision Mask Editing",
    description: "Edit inside the mask while locking 100% of surrounding pixels.",
    useCases: ["Product dial/bezel swaps", "Photo retouch & crop polish", "ID portrait attire swap", "Beauty critique overlays", "Cityscape composite inserts", "Facial scan infographics", "Double-exposure portraits"],
    promptCount: 11,
  },
  "local-selection": {
    badge: "CLICK SELECT",
    name: "Local Object Selection",
    description: "Isolate a jacket, logo, or component by prompt, sketch, or click.",
    useCases: ["Apparel fabric swaps", "Lookbook generation", "Product material changes"],
    promptCount: 11,
  },
  "layer-decomposition": {
    badge: "PSD LAYERS",
    name: "Smart Layer Decomposition",
    description: "Split flat artwork into background, subject, and text layers with auto-inpainting.",
    useCases: ["Poster layer splitting", "Background inpainting", "Multi-format adaptation", "Animation-ready layers"],
    promptCount: 11,
  },
  "hex-font-control": {
    badge: "HEX + FONT",
    name: "HEX Color & Font Control",
    description: "Lock exact brand HEX codes and named font families without global redraws.",
    useCases: ["SKU colorway generation", "Brand poster typography", "Exact color matching", "Spec callout rendering"],
    promptCount: 11,
  },
  "transparent-cutout": {
    badge: "ALPHA PNG",
    name: "Transparent PNG & Cutouts",
    description: "Generate razor-clean alpha-channel stickers, game icons, and UI assets.",
    useCases: ["Game inventory icons", "UI transparent assets", "Product cutouts", "Sticker sheets"],
    promptCount: 11,
  },
  "editable-svg-scene": {
    badge: "SVG + WRAP",
    name: "Editable SVG & Surface Wrap",
    description: "Editable vector layers, dynamic cast shadows, curved wraps, and water reflections.",
    useCases: ["Packaging label wrap", "Bottle/cylinder wrapping", "Dynamic shadows", "Surface text wrapping"],
    promptCount: 12,
  },
  "depth-relighting": {
    badge: "3D RELIGHT",
    name: "Depth Map & Relighting",
    description: "Surface-normal aware relighting and physically grounded object insertion.",
    useCases: ["Studio-to-lifestyle relighting", "Golden hour rim lighting", "Contact shadows", "Subsurface scattering"],
    promptCount: 12,
  },
  "native-8k-upscale": {
    badge: "NATIVE 8K",
    name: "Native 8K & Upscaling",
    description: "Native 8K generation and 2K/4K→8K lossless upscaling without hallucinations.",
    useCases: ["Billboard print upscale", "Micro-text preservation", "Large format printing", "Zero-hallucination upscale"],
    promptCount: 11,
  },
  "multi-ref-consistency": {
    badge: "14-REF LOCK",
    name: "14-Ref Brand Consistency",
    description: "Bind 6–14 reference images to lock brand palette, mascots, and campaign suites.",
    useCases: ["Omnichannel campaigns", "Brand-locked hero visuals", "Packaging consistency", "Multi-SKU displays"],
    promptCount: 12,
  },
  "batch-gcs-pipeline": {
    badge: "GCS BATCH",
    name: "Batch GCS Pipeline",
    description: "Structured batch templates writing directly to Cloud Storage (gs://) URIs.",
    useCases: ["SKU colorway matrices", "Multi-angle catalogs", "Automated DAM publishing", "Seasonal batch generation"],
    promptCount: 11,
  },
};

// ============================================================
// ACADEMIC/RESEARCH PROMPT TEMPLATES
// ============================================================

/**
 * Specialized prompt templates for thesis, evidence synthesis, and academic presentations.
 * These leverage Nano Banana 3 capabilities for research visualizations.
 */
export const ACADEMIC_NANO_BANANA_PROMPTS: Record<string, {
  capability: NanoBananaCapability;
  aspectRatio: AspectRatio;
  resolution: Resolution;
  template: string;
  variables: NanoBananaPromptVariable[];
  description: string;
  useCase: string;
}> = {
  // Evidence Synthesis & Meta-Analysis Visualizations
  "forest-plot-meta-analysis": {
    capability: "editable-svg-scene",
    aspectRatio: "16:9",
    resolution: "4K",
    description: "Generate a publication-ready forest plot for meta-analysis with editable SVG layers",
    useCase: "Evidence synthesis reports, meta-analysis results, systematic review figures",
    template: `Create a publication-ready forest plot for meta-analysis as an editable SVG with layered structure.

META-ANALYSIS DATA:
- Study count: {argument name="study_count" default="12"}
- Effect measure: {argument name="effect_measure" default="Odds Ratio (OR)"}
- Model: {argument name="model_type" default="Random-effects (DerSimonian-Laird)"}
- Pooled effect: {argument name="pooled_effect" default="0.78 [95% CI: 0.65–0.93]"}
- Heterogeneity: I² = {argument name="heterogeneity" default="42%"}, τ² = {argument name="tau_squared" default="0.021"}, p = {argument name="p_value" default="0.08"}

VISUAL SPECIFICATION:
- Aspect ratio: 16:9 for slide/manuscript figure
- Output as layered SVG with: background grid, study rows, diamond summary, CI whiskers, text labels
- Each study row: study label (Author Year), weight %, effect size with 95% CI horizontal line, square marker proportional to weight
- Summary diamond at bottom: centered on pooled effect, width = 95% CI
- Vertical null line at 1.0 (OR) or 0.0 (MD/SMD)
- Color scheme: {argument name="color_scheme" default="#0B2545 (primary), #E63946 (accent), #F8F9FA (background)"}
- Font: {argument name="font_family" default="Helvetica Neue"} for all text, editable as SVG text elements
- Include: study weights, p-values, favours left/right annotations

LAYERS (for Figma/Illustrator editing):
1. Background grid & axes
2. Study row backgrounds (alternating)
3. CI whiskers & square markers
4. Summary diamond
5. Text labels (study names, weights, effect sizes, annotations)
6. Legend & footnotes

TECHNICAL: Native transparent background, vector text, crisp at any scale.`,
    variables: [
      { name: "study_count", labelEn: "Number of Studies", labelZh: "研究数量", defaultValue: "12" },
      { name: "effect_measure", labelEn: "Effect Measure", labelZh: "效应量指标", defaultValue: "Odds Ratio (OR)" },
      { name: "model_type", labelEn: "Meta-Analysis Model", labelZh: "荟萃分析模型", defaultValue: "Random-effects (DerSimonian-Laird)" },
      { name: "pooled_effect", labelEn: "Pooled Effect Estimate", labelZh: "合并效应估计", defaultValue: "0.78 [95% CI: 0.65–0.93]" },
      { name: "heterogeneity", labelEn: "I² Heterogeneity", labelZh: "I² 异质性", defaultValue: "42%" },
      { name: "tau_squared", labelEn: "τ² (Tau-squared)", labelZh: "τ²", defaultValue: "0.021" },
      { name: "p_value", labelEn: "Heterogeneity p-value", labelZh: "异质性 p 值", defaultValue: "0.08" },
      { name: "color_scheme", labelEn: "Color Scheme (HEX)", labelZh: "配色方案", defaultValue: "#0B2545, #E63946, #F8F9FA" },
      { name: "font_family", labelEn: "Font Family", labelZh: "字体族", defaultValue: "Helvetica Neue" },
    ],
  },

  "prisma-flow-diagram": {
    capability: "layer-decomposition",
    aspectRatio: "16:9",
    resolution: "4K",
    description: "PRISMA 2020 flow diagram with decomposed layers for editing",
    useCase: "Systematic review manuscripts, thesis methodology chapters, evidence synthesis reports",
    template: `Generate a PRISMA 2020 compliant flow diagram as decomposed PNG layers with alpha mattes.

REVIEW PARAMETERS:
- Database searched: {argument name="databases" default="PubMed, Embase, Cochrane, Web of Science"}
- Search date: {argument name="search_date" default="December 2026"}
- Records identified: {argument name="records_identified" default="2,847"}
- Records after duplicates removed: {argument name="records_deduped" default="2,156"}
- Records screened: {argument name="records_screened" default="2,156"}
- Records excluded (title/abstract): {argument name="excluded_title_abstract" default="1,892"}
- Full-text articles assessed: {argument name="full_text_assessed" default="264"}
- Full-text excluded: {argument name="full_text_excluded" default="198"} (reasons: {argument name="exclusion_reasons" default="Wrong population (67), Wrong intervention (45), Wrong outcome (38), Wrong study design (28), No full text (20)"})
- Studies included in qualitative synthesis: {argument name="included_qualitative" default="66"}
- Studies included in quantitative synthesis: {argument name="included_quantitative" default="42"}

VISUAL SPECIFICATION:
- Standard PRISMA 2020 four-phase flow: Identification → Screening → Eligibility → Included
- Boxes with rounded corners, arrows with consistent styling
- Color coding: {argument name="color_scheme" default="#0B2545 (boxes), #E63946 (exclusion arrows), #22C55E (inclusion arrows), #F8F9FA (background)"}
- Font: {argument name="font_family" default="Helvetica Neue"}, 11pt for box text, 9pt for exclusion reasons
- All exclusion reasons listed in eligibility phase with counts

LAYER DECOMPOSITION (aligned RGBA PNG stack):
1. Background canvas
2. Phase header boxes (Identification, Screening, Eligibility, Included)
3. Process boxes (records, screening, full-text, included)
4. Connector arrows (vertical flow, exclusion branches)
5. Text content (all numbers and labels as separate layer)
6. Exclusion reason detail boxes
7. Footnote area (registration, funding, etc.)

OUTPUT: Aligned PNG layers + JSON manifest with coordinates for reassembly in Figma/After Effects.`,
    variables: [
      { name: "databases", labelEn: "Databases Searched", labelZh: "检索数据库", defaultValue: "PubMed, Embase, Cochrane, Web of Science" },
      { name: "search_date", labelEn: "Search Date", labelZh: "检索日期", defaultValue: "December 2026" },
      { name: "records_identified", labelEn: "Records Identified", labelZh: "检索到的记录数", defaultValue: "2,847" },
      { name: "records_deduped", labelEn: "Records After Dedup", labelZh: "去重后记录数", defaultValue: "2,156" },
      { name: "records_screened", labelEn: "Records Screened", labelZh: "筛选记录数", defaultValue: "2,156" },
      { name: "excluded_title_abstract", labelEn: "Excluded (Title/Abstract)", labelZh: "题录筛除数", defaultValue: "1,892" },
      { name: "full_text_assessed", labelEn: "Full-Text Assessed", labelZh: "全文评估数", defaultValue: "264" },
      { name: "full_text_excluded", labelEn: "Full-Text Excluded", labelZh: "全文排除数", defaultValue: "198" },
      { name: "exclusion_reasons", labelEn: "Exclusion Reasons", labelZh: "排除原因", defaultValue: "Wrong population (67), Wrong intervention (45), Wrong outcome (38), Wrong study design (28), No full text (20)" },
      { name: "included_qualitative", labelEn: "Included (Qualitative)", labelZh: "定性综合纳入数", defaultValue: "66" },
      { name: "included_quantitative", labelEn: "Included (Quantitative)", labelZh: "定量综合纳入数", defaultValue: "42" },
      { name: "color_scheme", labelEn: "Color Scheme", labelZh: "配色方案", defaultValue: "#0B2545, #E63946, #22C55E, #F8F9FA" },
      { name: "font_family", labelEn: "Font Family", labelZh: "字体族", defaultValue: "Helvetica Neue" },
    ],
  },

  "risk-of-bias-traffic-light": {
    capability: "precision-mask",
    aspectRatio: "16:9",
    resolution: "4K",
    description: "Risk of bias traffic light plot (RoB 2, ROBINS-I, QUADAS-2) with pixel-locked domains",
    useCase: "Critical appraisal figures, systematic review risk of bias assessment, thesis appraisal chapters",
    template: `Generate a risk-of-bias traffic light plot with precision mask locking for each domain.

TOOL & DOMAINS:
- Tool: {argument name="rob_tool" default="RoB 2 (RCTs)"} | ROBINS-I | QUADAS-2 | MMAT | JBI | GRADE
- Studies: {argument name="study_count" default="15"}
- Domains for RoB 2: {argument name="domains" default="Randomization process, Deviations from intended interventions, Missing outcome data, Measurement of the outcome, Selection of the reported result"}

VISUAL SPECIFICATION:
- Matrix layout: Studies (rows) × Domains (columns) + Overall judgment column
- Traffic light circles: {argument name="low_color" default="#22C55E"} (Low), {argument name="some_color" default="#F97316"} (Some concerns), {argument name="high_color" default="#EF4444"} (High), {argument name="ni_color" default="#94A3B8"} (No information)
- Each circle is a precision-masked region: can be recolored without affecting adjacent cells, grid lines, or text
- Study labels on left: {argument name="study_labels" default="Author et al. 2024, Author et al. 2023, ..."}
- Domain headers on top with tool-specific domain names
- Overall judgment column on right (larger circle)
- Footer legend with domain definitions
- Color scheme: {argument name="color_scheme" default="#0B2545 (text), #F8F9FA (background), #E2E8F0 (grid)"}
- Font: {argument name="font_family" default="Helvetica Neue"}

PRECISION MASK REQUIREMENTS:
- Each traffic light circle = independent binary mask
- Domain header backgrounds = independent masks
- Overall judgment circles = independent masks
- Grid lines and text remain locked when any mask is edited
- Enables post-generation recoloring of individual judgments

OUTPUT: Base image + 1 binary mask per circle (PNG) + mask manifest JSON.`,
    variables: [
      { name: "rob_tool", labelEn: "Risk of Bias Tool", labelZh: "偏倚风险工具", defaultValue: "RoB 2 (RCTs)" },
      { name: "study_count", labelEn: "Number of Studies", labelZh: "研究数量", defaultValue: "15" },
      { name: "domains", labelEn: "Domain Names (comma-separated)", labelZh: "领域名称", defaultValue: "Randomization process, Deviations from intended interventions, Missing outcome data, Measurement of the outcome, Selection of the reported result" },
      { name: "low_color", labelEn: "Low Risk Color (HEX)", labelZh: "低风险颜色", defaultValue: "#22C55E" },
      { name: "some_color", labelEn: "Some Concerns Color (HEX)", labelZh: "一些担忧颜色", defaultValue: "#F97316" },
      { name: "high_color", labelEn: "High Risk Color (HEX)", labelZh: "高风险颜色", defaultValue: "#EF4444" },
      { name: "ni_color", labelEn: "No Information Color (HEX)", labelZh: "无信息颜色", defaultValue: "#94A3B8" },
      { name: "study_labels", labelEn: "Study Labels", labelZh: "研究标签", defaultValue: "Smith et al. 2024, Jones et al. 2023, Chen et al. 2023, ..." },
      { name: "color_scheme", labelEn: "Color Scheme", labelZh: "配色方案", defaultValue: "#0B2545, #F8F9FA, #E2E8F0" },
      { name: "font_family", labelEn: "Font Family", labelZh: "字体族", defaultValue: "Helvetica Neue" },
    ],
  },

  "grade-evidence-profile": {
    capability: "editable-svg-scene",
    aspectRatio: "16:9",
    resolution: "4K",
    description: "GRADE evidence profile table with editable SVG layers for evidence synthesis",
    useCase: "GRADE evidence profiles, summary of findings tables, guideline development",
    template: `Create a GRADE evidence profile table as an editable SVG with layered structure.

EVIDENCE PROFILE DATA:
- Outcomes: {argument name="outcome_count" default="6"}
- Outcome names: {argument name="outcomes" default="Mortality, Hospitalization, Quality of Life, Adverse Events, Adherence, Cost-effectiveness"}
- Study design: {argument name="study_design" default="RCTs"}
- Number of studies per outcome: {argument name="study_counts" default="12, 8, 6, 10, 5, 4"}
- Total participants: {argument name="participants" default="4,521"}
- Effect estimates: {argument name="effects" default="RR 0.82 [0.71–0.95], RR 0.76 [0.62–0.93], MD 4.2 [1.8–6.6], RR 1.15 [0.98–1.35], RR 1.22 [1.05–1.42], MD -$1,240 [-$1,890–-$590]"}
- Certainty ratings: {argument name="certainty" default="High, Moderate, Moderate, Low, Moderate, Low"}

VISUAL SPECIFICATION:
- Standard GRADE table format with columns: Outcome, Studies, Participants, Effect, Certainty, Importance
- Color-coded certainty: {argument name="high_color" default="#22C55E"} (High), {argument name="moderate_color" default="#F97316"} (Moderate), {argument name="low_color" default="#EF4444"} (Low), {argument name="very_low_color" default="#94A3B8"} (Very low)
- Footnotes for: risk of bias, inconsistency, indirectness, imprecision, publication bias
- Explanations column for downgrading reasons
- Color scheme: {argument name="color_scheme" default="#0B2545 (headers), #F8F9FA (background), #E2E8F0 (grid)"}
- Font: {argument name="font_family" default="Helvetica Neue"}, editable text layers

LAYERS (for Figma/Illustrator):
1. Table structure (grid, headers, alternating row backgrounds)
2. Certainty rating circles (each as independent editable element)
3. All text content (outcome names, numbers, effects, footnotes)
4. Explanations/downgrading reason cells
5. Importance rating icons
6. Footer legend and citations

OUTPUT: Layered SVG with editable text, vector certainty circles, transparent background.`,
    variables: [
      { name: "outcome_count", labelEn: "Number of Outcomes", labelZh: "结局指标数", defaultValue: "6" },
      { name: "outcomes", labelEn: "Outcome Names", labelZh: "结局名称", defaultValue: "Mortality, Hospitalization, Quality of Life, Adverse Events, Adherence, Cost-effectiveness" },
      { name: "study_design", labelEn: "Study Design", labelZh: "研究设计", defaultValue: "RCTs" },
      { name: "study_counts", labelEn: "Studies per Outcome", labelZh: "各结局研究数", defaultValue: "12, 8, 6, 10, 5, 4" },
      { name: "participants", labelEn: "Total Participants", labelZh: "总样本量", defaultValue: "4,521" },
      { name: "effects", labelEn: "Effect Estimates", labelZh: "效应估计", defaultValue: "RR 0.82 [0.71–0.95], RR 0.76 [0.62–0.93], MD 4.2 [1.8–6.6], RR 1.15 [0.98–1.35], RR 1.22 [1.05–1.42], MD -$1,240 [-$1,890–-$590]" },
      { name: "certainty", labelEn: "Certainty Ratings", labelZh: "证据确定性等级", defaultValue: "High, Moderate, Moderate, Low, Moderate, Low" },
      { name: "high_color", labelEn: "High Certainty Color", labelZh: "高确定性颜色", defaultValue: "#22C55E" },
      { name: "moderate_color", labelEn: "Moderate Certainty Color", labelZh: "中等确定性颜色", defaultValue: "#F97316" },
      { name: "low_color", labelEn: "Low Certainty Color", labelZh: "低确定性颜色", defaultValue: "#EF4444" },
      { name: "very_low_color", labelEn: "Very Low Certainty Color", labelZh: "极低确定性颜色", defaultValue: "#94A3B8" },
      { name: "color_scheme", labelEn: "Color Scheme", labelZh: "配色方案", defaultValue: "#0B2545, #F8F9FA, #E2E8F0" },
      { name: "font_family", labelEn: "Font Family", labelZh: "字体族", defaultValue: "Helvetica Neue" },
    ],
  },

  // Thesis & Academic Presentation Visualizations
  "thesis-conceptual-framework": {
    capability: "editable-svg-scene",
    aspectRatio: "16:9",
    resolution: "4K",
    description: "Thesis conceptual framework diagram with editable SVG layers",
    useCase: "Thesis introduction/methodology chapters, research proposals, conference presentations",
    template: `Generate a thesis conceptual framework diagram as an editable SVG with layered structure.

FRAMEWORK ELEMENTS:
- Theory/Theories: {argument name="theories" default="Social Cognitive Theory, Health Belief Model"}
- Independent Variables: {argument name="ivs" default="Intervention exposure, Dose, Duration"}
- Mediators: {argument name="mediators" default="Self-efficacy, Outcome expectations, Risk perception"}
- Moderators: {argument name="moderators" default="Age, Gender, Baseline health status, Socioeconomic status"}
- Dependent Variables: {argument name="dvs" default="Behavior change, Clinical outcomes, Quality of life"}
- Contextual factors: {argument name="context" default="Healthcare setting, Policy environment, Cultural norms"}

VISUAL SPECIFICATION:
- Box-and-arrow diagram with clear causal pathways
- Theory boxes (top): {argument name="theory_color" default="#0B2545"} background, white text
- IV boxes (left): {argument name="iv_color" default="#1E40AF"} background, white text
- Mediator boxes (center): {argument name="mediator_color" default="#059669"} background, white text
- Moderator boxes (dashed, above/below paths): {argument name="moderator_color" default="#7C3AED"} background, white text
- DV boxes (right): {argument name="dv_color" default="#B91C1C"} background, white text
- Context box (background): {argument name="context_color" default="#F8F9FA"} with {argument name="context_border" default="#94A3B8"} dashed border
- Arrows: solid for direct effects, dashed for moderation, dotted for mediation paths
- Arrow color: {argument name="arrow_color" default="#374151"} with {argument name="arrow_width" default="2px"}
- Font: {argument name="font_family" default="Helvetica Neue"}, 11pt for constructs, 9pt for labels
- Include: path coefficients (β), correlation coefficients (r), significance stars

LAYERS:
1. Background canvas
2. Theory/Context background shapes
3. Construct boxes (grouped by type)
4. Arrow pathways (direct, mediated, moderated)
5. Text labels (construct names, coefficients, significance)
6. Legend (box types, arrow types, significance)
7. Title and caption area

OUTPUT: Editable SVG with vector shapes, editable text, transparent background.`,
    variables: [
      { name: "theories", labelEn: "Theories/Frameworks", labelZh: "理论框架", defaultValue: "Social Cognitive Theory, Health Belief Model" },
      { name: "ivs", labelEn: "Independent Variables", labelZh: "自变量", defaultValue: "Intervention exposure, Dose, Duration" },
      { name: "mediators", labelEn: "Mediators", labelZh: "中介变量", defaultValue: "Self-efficacy, Outcome expectations, Risk perception" },
      { name: "moderators", labelEn: "Moderators", labelZh: "调节变量", defaultValue: "Age, Gender, Baseline health status, Socioeconomic status" },
      { name: "dvs", labelEn: "Dependent Variables", labelZh: "因变量", defaultValue: "Behavior change, Clinical outcomes, Quality of life" },
      { name: "context", labelEn: "Contextual Factors", labelZh: "情境因素", defaultValue: "Healthcare setting, Policy environment, Cultural norms" },
      { name: "theory_color", labelEn: "Theory Box Color", labelZh: "理论框颜色", defaultValue: "#0B2545" },
      { name: "iv_color", labelEn: "IV Box Color", labelZh: "自变量框颜色", defaultValue: "#1E40AF" },
      { name: "mediator_color", labelEn: "Mediator Box Color", labelZh: "中介变量框颜色", defaultValue: "#059669" },
      { name: "moderator_color", labelEn: "Moderator Box Color", labelZh: "调节变量框颜色", defaultValue: "#7C3AED" },
      { name: "dv_color", labelEn: "DV Box Color", labelZh: "因变量框颜色", defaultValue: "#B91C1C" },
      { name: "context_color", labelEn: "Context Box Color", labelZh: "情境框颜色", defaultValue: "#F8F9FA" },
      { name: "context_border", labelEn: "Context Border Color", labelZh: "情境边框颜色", defaultValue: "#94A3B8" },
      { name: "arrow_color", labelEn: "Arrow Color", labelZh: "箭头颜色", defaultValue: "#374151" },
      { name: "arrow_width", labelEn: "Arrow Width", labelZh: "箭头宽度", defaultValue: "2px" },
      { name: "font_family", labelEn: "Font Family", labelZh: "字体族", defaultValue: "Helvetica Neue" },
    ],
  },

  "study-design-flowchart": {
    capability: "layer-decomposition",
    aspectRatio: "16:9",
    resolution: "4K",
    description: "Study design flowchart (CONSORT, STROBE, CARE, PRISMA) with decomposed layers",
    useCase: "Thesis methodology chapters, protocol manuscripts, conference presentations",
    template: `Generate a study design flowchart compliant with reporting guidelines as decomposed layers.

DESIGN & GUIDELINE:
- Study design: {argument name="design" default="Parallel-group RCT"} | Cluster RCT | Crossover | Cohort | Case-control | Case series | Systematic review
- Reporting guideline: {argument name="guideline" default="CONSORT 2010"} | STROBE | CARE | PRISMA 2020 | ROSES
- Key phases: {argument name="phases" default="Enrollment, Allocation, Follow-up, Analysis"}

FLOWCHART ELEMENTS:
- Boxes for each phase with participant numbers
- Arrows showing flow between phases
- Exclusion boxes with reasons and counts (for CONSORT/STROBE)
- Randomization/allocation detail box
- Blinding/masking indicators
- Analysis population boxes (ITT, Per-protocol, Safety)

VISUAL SPECIFICATION:
- Standard guideline-compliant layout
- Color scheme: {argument name="color_scheme" default="#0B2545 (main), #E63946 (exclusions), #22C55E (inclusions), #F8F9FA (background)"}
- Font: {argument name="font_family" default="Helvetica Neue"}
- Rounded boxes, consistent spacing, aligned arrows

LAYER DECOMPOSITION:
1. Background
2. Phase boxes (enrollment, allocation, follow-up, analysis)
3. Participant number labels
4. Flow arrows (main flow)
5. Exclusion branches (side arrows + boxes)
6. Exclusion reason text
7. Detail boxes (randomization, blinding, analysis sets)
8. Title, footnotes, registration info

OUTPUT: Aligned RGBA PNG layers + JSON manifest for reassembly.`,
    variables: [
      { name: "design", labelEn: "Study Design", labelZh: "研究设计", defaultValue: "Parallel-group RCT" },
      { name: "guideline", labelEn: "Reporting Guideline", labelZh: "报告指南", defaultValue: "CONSORT 2010" },
      { name: "phases", labelEn: "Key Phases", labelZh: "关键阶段", defaultValue: "Enrollment, Allocation, Follow-up, Analysis" },
      { name: "color_scheme", labelEn: "Color Scheme", labelZh: "配色方案", defaultValue: "#0B2545, #E63946, #22C55E, #F8F9FA" },
      { name: "font_family", labelEn: "Font Family", labelZh: "字体族", defaultValue: "Helvetica Neue" },
    ],
  },

  // PPT/Slide-Specific Visualizations
  "slide-data-chart": {
    capability: "editable-svg-scene",
    aspectRatio: "16:9",
    resolution: "4K",
    description: "Publication-ready data chart for slides (bar, line, scatter, area) with editable SVG",
    useCase: "PPT presentations, thesis defense slides, conference talks, lecture slides",
    template: `Create a publication-ready data chart for academic presentation slides as an editable SVG.

CHART SPECIFICATION:
- Chart type: {argument name="chart_type" default="grouped-bar"} | stacked-bar | line | scatter | area | horizontal-bar | combination
- Title: {argument name="title" default="Treatment Effect by Subgroup"}
- X-axis: {argument name="x_axis" default="Subgroup (Age, Sex, Comorbidity, Baseline Severity)"}
- Y-axis: {argument name="y_axis" default="Odds Ratio (95% CI)"}
- Data series: {argument name="series" default="Series 1: Intervention A; Series 2: Intervention B; Series 3: Control"}
- Data values: {argument name="values" default="See attached CSV/JSON"}
- Error bars: {argument name="error_bars" default="yes"} (95% CI)
- Reference line: {argument name="ref_line" default="1.0 (null effect for OR)"}
- Annotations: {argument name="annotations" default="* p<0.05, ** p<0.01, *** p<0.001"}

VISUAL SPECIFICATION:
- Aspect ratio 16:9 optimized for slides
- Color palette: {argument name="colors" default="#0B2545, #E63946, #22C55E, #F97316, #7C3AED, #EC4899"}
- Font: {argument name="font_family" default="Helvetica Neue"}, 14pt title, 12pt axis labels, 10pt tick labels, 9pt legend
- Grid: subtle {argument name="grid_color" default="#E2E8F0"} horizontal lines only
- Legend: {argument name="legend_position" default="bottom"} | top | right | inside
- Error bars: capped, {argument name="error_bar_color" default="#64748B"}
- Transparent background, vector text, crisp at any scale

LAYERS:
1. Background (transparent)
2. Grid lines & axes
3. Data elements (bars/lines/points) - grouped by series
4. Error bars
5. Reference line
6. Axis labels, tick labels, title
7. Legend
8. Annotations/significance markers

OUTPUT: Layered SVG with editable data elements, text, and colors.`,
    variables: [
      { name: "chart_type", labelEn: "Chart Type", labelZh: "图表类型", defaultValue: "grouped-bar" },
      { name: "title", labelEn: "Chart Title", labelZh: "图表标题", defaultValue: "Treatment Effect by Subgroup" },
      { name: "x_axis", labelEn: "X-Axis Label", labelZh: "X轴标签", defaultValue: "Subgroup (Age, Sex, Comorbidity, Baseline Severity)" },
      { name: "y_axis", labelEn: "Y-Axis Label", labelZh: "Y轴标签", defaultValue: "Odds Ratio (95% CI)" },
      { name: "series", labelEn: "Data Series", labelZh: "数据系列", defaultValue: "Series 1: Intervention A; Series 2: Intervention B; Series 3: Control" },
      { name: "values", labelEn: "Data Values (CSV/JSON)", labelZh: "数据值", defaultValue: "[[0.72,0.68,0.75,0.81],[0.78,0.71,0.82,0.88],[1.0,1.0,1.0,1.0]]" },
      { name: "error_bars", labelEn: "Error Bars", labelZh: "误差线", defaultValue: "yes" },
      { name: "ref_line", labelEn: "Reference Line", labelZh: "参考线", defaultValue: "1.0 (null effect for OR)" },
      { name: "annotations", labelEn: "Annotations", labelZh: "标注", defaultValue: "* p<0.05, ** p<0.01, *** p<0.001" },
      { name: "colors", labelEn: "Color Palette (HEX)", labelZh: "调色板", defaultValue: "#0B2545, #E63946, #22C55E, #F97316, #7C3AED, #EC4899" },
      { name: "font_family", labelEn: "Font Family", labelZh: "字体族", defaultValue: "Helvetica Neue" },
      { name: "grid_color", labelEn: "Grid Color", labelZh: "网格色", defaultValue: "#E2E8F0" },
      { name: "legend_position", labelEn: "Legend Position", labelZh: "图例位置", defaultValue: "bottom" },
      { name: "error_bar_color", labelEn: "Error Bar Color", labelZh: "误差线颜色", defaultValue: "#64748B" },
    ],
  },

  "slide-concept-diagram": {
    capability: "editable-svg-scene",
    aspectRatio: "16:9",
    resolution: "4K",
    description: "Concept diagram for slides (process, hierarchy, cycle, relationship) with editable SVG",
    useCase: "PPT presentations, thesis defense, teaching slides, concept explanation",
    template: `Create a concept diagram for academic presentation slides as an editable SVG.

DIAGRAM SPECIFICATION:
- Diagram type: {argument name="diagram_type" default="process-flow"} | hierarchy | cycle | venn | funnel | timeline | radar | matrix
- Title: {argument name="title" default="Intervention Mechanism Pathway"}
- Steps/Elements: {argument name="elements" default="Input → Process → Output → Outcome → Impact"}
- Relationships: {argument name="relationships" default="sequential with feedback loops"}
- Color coding: {argument name="color_coding" default="by phase: Input(blue), Process(green), Output(orange), Outcome(red), Impact(purple)"}
- Annotations: {argument name="annotations" default="Key mediators: self-efficacy, social support"}

VISUAL SPECIFICATION:
- 16:9 slide-optimized layout
- Clean, uncluttered design with clear visual hierarchy
- Color palette: {argument name="colors" default="#0B2545, #1E40AF, #059669, #F97316, #B91C1C, #7C3AED"}
- Font: {argument name="font_family" default="Helvetica Neue"}, 16pt title, 12pt element labels, 10pt annotations
- Shapes: rounded rectangles for processes, diamonds for decisions, ovals for start/end, parallelograms for data
- Connectors: curved arrows with {argument name="arrow_style" default="solid"} | dashed | dotted
- Transparent background, vector text, fully editable

LAYERS:
1. Background (transparent)
2. Shape containers (grouped by type/phase)
3. Connector arrows
4. Element text labels
5. Annotations/callouts
6. Title
7. Legend/key

OUTPUT: Layered SVG with editable shapes, text, colors, and connectors.`,
    variables: [
      { name: "diagram_type", labelEn: "Diagram Type", labelZh: "图解类型", defaultValue: "process-flow" },
      { name: "title", labelEn: "Diagram Title", labelZh: "图解标题", defaultValue: "Intervention Mechanism Pathway" },
      { name: "elements", labelEn: "Elements/Steps", labelZh: "元素/步骤", defaultValue: "Input → Process → Output → Outcome → Impact" },
      { name: "relationships", labelEn: "Relationships", labelZh: "关系", defaultValue: "sequential with feedback loops" },
      { name: "color_coding", labelEn: "Color Coding Scheme", labelZh: "配色编码", defaultValue: "by phase: Input(blue), Process(green), Output(orange), Outcome(red), Impact(purple)" },
      { name: "annotations", labelEn: "Annotations", labelZh: "注释", defaultValue: "Key mediators: self-efficacy, social support" },
      { name: "colors", labelEn: "Color Palette (HEX)", labelZh: "调色板", defaultValue: "#0B2545, #1E40AF, #059669, #F97316, #B91C1C, #7C3AED" },
      { name: "font_family", labelEn: "Font Family", labelZh: "字体族", defaultValue: "Helvetica Neue" },
      { name: "arrow_style", labelEn: "Arrow Style", labelZh: "箭头样式", defaultValue: "solid" },
    ],
  },

  "slide-infographic": {
    capability: "editable-svg-scene",
    aspectRatio: "16:9",
    resolution: "4K",
    description: "Academic infographic for slides with key statistics, icons, and visual hierarchy",
    useCase: "PPT key findings slides, thesis defense summary, conference poster sessions, executive summaries",
    template: `Create an academic infographic for presentation slides as an editable SVG.

INFOGRAPHIC SPECIFICATION:
- Layout: {argument name="layout" default="hero-stat-grid"} | timeline-steps | comparison-table | process-with-metrics | geographic-map | dashboard
- Title: {argument name="title" default="Key Findings at a Glance"}
- Hero statistic: {argument name="hero_stat" default="37% reduction in hospitalizations (95% CI: 28–45%)"}
- Supporting stats (3-5): {argument name="supporting_stats" default="NNT = 8; RRR = 37%; ARR = 4.6%; p<0.001; I² = 12%"}
- Icons: {argument name="icons" default="hospital, shield, chart, check-circle, users"}
- Callout boxes: {argument name="callouts" default="Clinically significant; Cost-effective at $50K/QALY; Generalizable to primary care"}
- Visual style: {argument name="style" default="clean-minimal"} | data-dense | editorial | poster

VISUAL SPECIFICATION:
- 16:9 slide format with clear visual hierarchy
- Hero stat prominent (large, {argument name="hero_color" default="#0B2545"})
- Supporting stats in grid/cards with icons
- Color palette: {argument name="colors" default="#0B2545, #1E40AF, #059669, #F97316, #B91C1C, #F8F9FA"}
- Font: {argument name="font_family" default="Helvetica Neue"}, 28pt hero, 14pt supporting, 12pt callouts
- Icons as editable SVG paths (not raster)
- Transparent background, vector everything

LAYERS:
1. Background (transparent)
2. Layout grid/card containers
3. Hero stat (number + label)
4. Supporting stat cards (icon + number + label)
5. Callout boxes
6. Title
7. Footer (source, study reference)

OUTPUT: Layered SVG with fully editable text, icons, colors, and layout.`,
    variables: [
      { name: "layout", labelEn: "Layout Type", labelZh: "布局类型", defaultValue: "hero-stat-grid" },
      { name: "title", labelEn: "Infographic Title", labelZh: "信息图标题", defaultValue: "Key Findings at a Glance" },
      { name: "hero_stat", labelEn: "Hero Statistic", labelZh: "核心统计", defaultValue: "37% reduction in hospitalizations (95% CI: 28–45%)" },
      { name: "supporting_stats", labelEn: "Supporting Statistics", labelZh: "支持性统计", defaultValue: "NNT = 8; RRR = 37%; ARR = 4.6%; p<0.001; I² = 12%" },
      { name: "icons", labelEn: "Icon Names", labelZh: "图标名称", defaultValue: "hospital, shield, chart, check-circle, users" },
      { name: "callouts", labelEn: "Callout Texts", labelZh: "标注文本", defaultValue: "Clinically significant; Cost-effective at $50K/QALY; Generalizable to primary care" },
      { name: "style", labelEn: "Visual Style", labelZh: "视觉风格", defaultValue: "clean-minimal" },
      { name: "hero_color", labelEn: "Hero Color", labelZh: "核心颜色", defaultValue: "#0B2545" },
      { name: "colors", labelEn: "Color Palette", labelZh: "调色板", defaultValue: "#0B2545, #1E40AF, #059669, #F97316, #B91C1C, #F8F9FA" },
      { name: "font_family", labelEn: "Font Family", labelZh: "字体族", defaultValue: "Helvetica Neue" },
    ],
  },

  // Evidence Synthesis Specific
  "funnel-plot": {
    capability: "editable-svg-scene",
    aspectRatio: "16:9",
    resolution: "4K",
    description: "Funnel plot for publication bias assessment with editable SVG layers",
    useCase: "Meta-analysis publication bias, systematic review evidence synthesis",
    template: `Generate a funnel plot for publication bias assessment as an editable SVG.

FUNNEL PLOT DATA:
- Studies: {argument name="study_count" default="24"}
- Effect measure: {argument name="effect_measure" default="Log Odds Ratio"}
- Precision measure: {argument name="precision" default="Standard Error"} | 1/SE | Sample Size
- Pooled effect: {argument name="pooled_effect" default="-0.248"}
- Pseudo 95% CI contours: {argument name="ci_contours" default="yes"}
- Egger's test: {argument name="eggers_test" default="p = 0.23"}
- Trim-and-fill: {argument name="trim_fill" default="3 studies imputed, adjusted effect = -0.212"}

VISUAL SPECIFICATION:
- Scatter plot: each study = circle, size proportional to weight
- Pseudo 95% CI triangular contours (solid lines)
- Vertical line at pooled effect
- Dashed vertical line at null (0)
- Imputed studies (trim-and-fill): {argument name="imputed_style" default="open circles, dashed outline, #94A3B8 color"}
- Color scheme: {argument name="colors" default="#0B2545 (observed), #94A3B8 (imputed), #E2E8F0 (contours), #F8F9FA (background)"}
- Font: {argument name="font_family" default="Helvetica Neue"}
- Axes labeled with measure names

LAYERS:
1. Background
2. Axes & grid
3. CI contour lines
4. Observed study points
5. Imputed study points
6. Vertical reference lines
7. Axis labels, title, legend
8. Test statistics text box

OUTPUT: Layered SVG with editable points, contours, text.`,
    variables: [
      { name: "study_count", labelEn: "Number of Studies", labelZh: "研究数量", defaultValue: "24" },
      { name: "effect_measure", labelEn: "Effect Measure", labelZh: "效应量指标", defaultValue: "Log Odds Ratio" },
      { name: "precision", labelEn: "Precision Measure", labelZh: "精度指标", defaultValue: "Standard Error" },
      { name: "pooled_effect", labelEn: "Pooled Effect", labelZh: "合并效应", defaultValue: "-0.248" },
      { name: "ci_contours", labelEn: "CI Contours", labelZh: "CI 轮廓线", defaultValue: "yes" },
      { name: "eggers_test", labelEn: "Egger's Test Result", labelZh: "Egger 检验结果", defaultValue: "p = 0.23" },
      { name: "trim_fill", labelEn: "Trim-and-Fill Result", labelZh: "修剪填补结果", defaultValue: "3 studies imputed, adjusted effect = -0.212" },
      { name: "imputed_style", labelEn: "Imputed Study Style", labelZh: "填补研究样式", defaultValue: "open circles, dashed outline, #94A3B8 color" },
      { name: "colors", labelEn: "Color Scheme", labelZh: "配色方案", defaultValue: "#0B2545, #94A3B8, #E2E8F0, #F8F9FA" },
      { name: "font_family", labelEn: "Font Family", labelZh: "字体族", defaultValue: "Helvetica Neue" },
    ],
  },

  "network-meta-analysis": {
    capability: "editable-svg-scene",
    aspectRatio: "16:9",
    resolution: "4K",
    description: "Network meta-analysis geometry plot (network plot) with editable SVG",
    useCase: "Network meta-analysis publications, treatment comparison figures, guideline evidence",
    template: `Create a network meta-analysis geometry plot (network plot) as an editable SVG.

NETWORK DATA:
- Treatments: {argument name="treatments" default="A: Placebo, B: Drug X, C: Drug Y, D: Drug Z, E: Combination"}
- Nodes: {argument name="node_count" default="5"} (number of treatments)
- Edges: {argument name="edge_count" default="7"} (direct comparisons)
- Node sizes: {argument name="node_sizes" default="proportional to sample size: 500, 320, 280, 150, 410"}
- Edge thickness: {argument name="edge_thickness" default="proportional to precision (inverse variance)"}
- Layout: {argument name="layout" default="circular"} | force-directed | fruchterman-reingold
- SUCRA/ranking: {argument name="sucra" default="E (89%), B (72%), C (55%), D (38%), A (12%)"}

VISUAL SPECIFICATION:
- Nodes = circles labeled with treatment codes, area ∝ sample size
- Edges = lines between nodes, width ∝ precision of direct comparison
- Edge labels: number of studies / total sample size for that comparison
- Node colors: {argument name="node_colors" default="#0B2545 (all) or by class"}
- Rank indicators: small rank numbers or SUCRA % inside/beside nodes
- Color scheme: {argument name="colors" default="#0B2545 (nodes), #374151 (edges), #F8F9FA (background)"}
- Font: {argument name="font_family" default="Helvetica Neue"}
- Transparent background, vector text

LAYERS:
1. Background
2. Edge lines (grouped)
3. Edge labels
4. Node circles
5. Node labels (treatment codes)
6. Rank/SUCRA indicators
7. Title, legend, footnotes

OUTPUT: Layered SVG with editable nodes, edges, labels, and ranking indicators.`,
    variables: [
      { name: "treatments", labelEn: "Treatment Labels", labelZh: "治疗标签", defaultValue: "A: Placebo, B: Drug X, C: Drug Y, D: Drug Z, E: Combination" },
      { name: "node_count", labelEn: "Number of Nodes", labelZh: "节点数", defaultValue: "5" },
      { name: "edge_count", labelEn: "Number of Edges", labelZh: "边数", defaultValue: "7" },
      { name: "node_sizes", labelEn: "Node Sizes (sample sizes)", labelZh: "节点大小(样本量)", defaultValue: "500, 320, 280, 150, 410" },
      { name: "edge_thickness", labelEn: "Edge Thickness Basis", labelZh: "边粗细依据", defaultValue: "proportional to precision (inverse variance)" },
      { name: "layout", labelEn: "Layout Algorithm", labelZh: "布局算法", defaultValue: "circular" },
      { name: "sucra", labelEn: "SUCRA/Ranking", labelZh: "SUCRA/排名", defaultValue: "E (89%), B (72%), C (55%), D (38%), A (12%)" },
      { name: "node_colors", labelEn: "Node Colors", labelZh: "节点颜色", defaultValue: "#0B2545" },
      { name: "colors", labelEn: "Color Scheme", labelZh: "配色方案", defaultValue: "#0B2545, #374151, #F8F9FA" },
      { name: "font_family", labelEn: "Font Family", labelZh: "字体族", defaultValue: "Helvetica Neue" },
    ],
  },

  "dose-response-curve": {
    capability: "editable-svg-scene",
    aspectRatio: "16:9",
    resolution: "4K",
    description: "Dose-response meta-analysis curve with splines and confidence bands",
    useCase: "Dose-response meta-analysis, exposure-response relationships, pharmacological reviews",
    template: `Generate a dose-response meta-analysis curve with splines and confidence bands as an editable SVG.

DOSE-RESPONSE DATA:
- Model: {argument name="model" default="Restricted cubic splines (3 knots at 10%, 50%, 90%)"} | Linear | Fractional polynomial
- Exposure range: {argument name="exposure_range" default="0–100 mg/day"}
- Reference: {argument name="reference" default="0 mg/day"}
- Knots: {argument name="knots" default="10, 50, 90 mg/day"}
- Pooled RR at key doses: {argument name="key_doses" default="10 mg: 0.95 [0.91–0.99]; 50 mg: 0.78 [0.68–0.89]; 90 mg: 0.62 [0.48–0.80]"}
- Non-linearity p-value: {argument name="nonlinear_p" default="p = 0.003"}
- Study count: {argument name="study_count" default="14"}

VISUAL SPECIFICATION:
- X-axis: Dose (mg/day), Y-axis: Relative Risk (log scale option)
- Solid line: pooled spline curve
- Shaded band: 95% CI (semi-transparent {argument name="ci_color" default="#0B2545"} at 20% opacity)
- Dashed horizontal line at RR = 1.0 (null)
- Vertical dashed lines at knot positions
- Key dose points marked with {argument name="point_style" default="solid circles"} and value labels
- Color scheme: {argument name="colors" default="#0B2545 (curve), #E2E8F0 (CI band), #94A3B8 (knots), #F8F9FA (background)"}
- Font: {argument name="font_family" default="Helvetica Neue"}
- Transparent background, vector curve

LAYERS:
1. Background
2. Axes & grid
3. CI confidence band (as single path with fill)
4. Spline curve
5. Null reference line
6. Knot markers & lines
7. Key dose point markers & labels
8. Axis labels, title, model info box
9. Non-linearity test annotation

OUTPUT: Layered SVG with editable curve path, CI band, points, and text.`,
    variables: [
      { name: "model", labelEn: "Model Type", labelZh: "模型类型", defaultValue: "Restricted cubic splines (3 knots at 10%, 50%, 90%)" },
      { name: "exposure_range", labelEn: "Exposure Range", labelZh: "暴露范围", defaultValue: "0–100 mg/day" },
      { name: "reference", labelEn: "Reference Dose", labelZh: "参考剂量", defaultValue: "0 mg/day" },
      { name: "knots", labelEn: "Knot Positions", labelZh: "节点位置", defaultValue: "10, 50, 90 mg/day" },
      { name: "key_doses", labelEn: "Key Dose Estimates", labelZh: "关键剂量估计", defaultValue: "10 mg: 0.95 [0.91–0.99]; 50 mg: 0.78 [0.68–0.89]; 90 mg: 0.62 [0.48–0.80]" },
      { name: "nonlinear_p", labelEn: "Non-linearity p-value", labelZh: "非线性 p 值", defaultValue: "p = 0.003" },
      { name: "study_count", labelEn: "Number of Studies", labelZh: "研究数量", defaultValue: "14" },
      { name: "ci_color", labelEn: "CI Band Color", labelZh: "置信带颜色", defaultValue: "#0B2545" },
      { name: "point_style", labelEn: "Point Marker Style", labelZh: "点标记样式", defaultValue: "solid circles" },
      { name: "colors", labelEn: "Color Scheme", labelZh: "配色方案", defaultValue: "#0B2545, #E2E8F0, #94A3B8, #F8F9FA" },
      { name: "font_family", labelEn: "Font Family", labelZh: "字体族", defaultValue: "Helvetica Neue" },
    ],
  },

  // High-Resolution / Print Visualizations
  "publication-figure-panel": {
    capability: "native-8k-upscale",
    aspectRatio: "16:9",
    resolution: "8K",
    description: "Multi-panel publication figure (8K) for journal submission with micro-text lock",
    useCase: "Journal manuscript figures, thesis printed figures, conference posters, large-format prints",
    template: `Create a multi-panel publication figure at native 8K resolution with zero-hallucination micro-text preservation.

FIGURE SPECIFICATION:
- Panels: {argument name="panels" default="A: Forest plot; B: Funnel plot; C: Risk of bias; D: GRADE profile"}
- Panel arrangement: {argument name="arrangement" default="2×2 grid"} | 1×4 horizontal | 4×1 vertical | 2×3 | custom
- Panel labels: {argument name="panel_labels" default="A, B, C, D"} (bold, 14pt, top-left of each panel)
- Overall title: {argument name="title" default="Figure 1. Evidence synthesis for [intervention] in [condition]"}
- Target journal: {argument name="journal" default="Lancet/NEJM/JAMA/BMJ"} (affects dimensions, DPI)
- Print size: {argument name="print_size" default="180mm width (full page)"} | 85mm (column) | 120mm (1.5 column)
- DPI: 300 (print) / 600 (high-res line art)

MICRO-TEXT LOCK REQUIREMENTS:
- Axis tick labels: 7pt → preserved at 8K
- Panel labels: 14pt bold → crisp at 8K
- Legend text: 7pt → readable at 8K
- Footnote text: 6pt → legible at 8K
- Statistical annotations: *, **, *** → sharp at 8K
- DOI/registration numbers: 6pt → no hallucination

VISUAL SPECIFICATION:
- Color palette: {argument name="colors" default="#0B2545, #E63946, #22C55E, #F97316, #7C3AED, #374151"}
- Font: {argument name="font_family" default="Helvetica Neue"} (journal compliant)
- Consistent styling across all panels
- Transparent background (journal preference) or white

OUTPUT: Native 8K (7680×4320) PNG + 300 DPI TIFF + layered SVG components.`,
    variables: [
      { name: "panels", labelEn: "Panel Descriptions", labelZh: "面板描述", defaultValue: "A: Forest plot; B: Funnel plot; C: Risk of bias; D: GRADE profile" },
      { name: "arrangement", labelEn: "Panel Arrangement", labelZh: "面板排列", defaultValue: "2×2 grid" },
      { name: "panel_labels", labelEn: "Panel Labels", labelZh: "面板标签", defaultValue: "A, B, C, D" },
      { name: "title", labelEn: "Figure Title", labelZh: "图题", defaultValue: "Figure 1. Evidence synthesis for [intervention] in [condition]" },
      { name: "journal", labelEn: "Target Journal", labelZh: "目标期刊", defaultValue: "Lancet/NEJM/JAMA/BMJ" },
      { name: "print_size", labelEn: "Print Width", labelZh: "印刷宽度", defaultValue: "180mm (full page)" },
      { name: "colors", labelEn: "Color Palette", labelZh: "调色板", defaultValue: "#0B2545, #E63946, #22C55E, #F97316, #7C3AED, #374151" },
      { name: "font_family", labelEn: "Font Family", labelZh: "字体族", defaultValue: "Helvetica Neue" },
    ],
  },

  // Brand-consistent figure series
  "thesis-figure-series": {
    capability: "multi-ref-consistency",
    aspectRatio: "16:9",
    resolution: "4K",
    description: "Consistent figure series for thesis (6-14 reference lock) with unified style",
    useCase: "Thesis figure series, dissertation visual consistency, multi-paper figure suites",
    template: `Generate a consistent figure series for thesis/dissertation using 14-reference brand lock.

SERIES SPECIFICATION:
- Figure count: {argument name="figure_count" default="8"}
- Figure types: {argument name="figure_types" default="Conceptual framework, Study design (CONSORT), Baseline characteristics, Primary outcome forest plot, Subgroup analysis, Sensitivity analysis, Risk of bias, GRADE profile"}
- Thesis theme: {argument name="theme" default="Digital health intervention for chronic disease management"}
- Color palette (locked): {argument name="palette" default="Primary: #0B2545; Secondary: #1E40AF; Accent: #E63946; Success: #22C55E; Warning: #F97316; Neutral: #64748B; Background: #F8F9FA"}
- Typography (locked): {argument name="typography" default="Titles: Helvetica Neue Bold 14pt; Axis: Helvetica Neue 10pt; Ticks: Helvetica Neue 8pt; Legends: Helvetica Neue 9pt; Footnotes: Helvetica Neue 7pt"}
- Layout grid: {argument name="grid" default="8pt baseline grid, 16pt margins, consistent panel spacing"}

REFERENCE IMAGES (14 slots):
- Ref 1-3: Example figures from target journal (style reference)
- Ref 4-6: Previous thesis figures from same lab (consistency reference)
- Ref 7-9: Brand/institutional visual identity (logo, colors, templates)
- Ref 10-12: Key methodology diagrams (CONSORT, framework, design)
- Ref 13-14: Data visualization style guides (colorblind-safe, print-optimized)

CONSISTENCY LOCKS:
- Exact color values across all figures
- Identical font rendering at all sizes
- Consistent line weights, marker styles, error bar caps
- Unified legend formatting and placement
- Standardized statistical annotation style
- Identical axis formatting (tick direction, label placement)

OUTPUT: 8× 4K PNG figures + style manifest JSON + color/typography lock files.`,
    variables: [
      { name: "figure_count", labelEn: "Number of Figures", labelZh: "图表数量", defaultValue: "8" },
      { name: "figure_types", labelEn: "Figure Types", labelZh: "图表类型", defaultValue: "Conceptual framework, Study design (CONSORT), Baseline characteristics, Primary outcome forest plot, Subgroup analysis, Sensitivity analysis, Risk of bias, GRADE profile" },
      { name: "theme", labelEn: "Thesis Theme", labelZh: "论文主题", defaultValue: "Digital health intervention for chronic disease management" },
      { name: "palette", labelEn: "Color Palette Lock", labelZh: "配色锁定", defaultValue: "Primary: #0B2545; Secondary: #1E40AF; Accent: #E63946; Success: #22C55E; Warning: #F97316; Neutral: #64748B; Background: #F8F9FA" },
      { name: "typography", labelEn: "Typography Lock", labelZh: "字体锁定", defaultValue: "Titles: Helvetica Neue Bold 14pt; Axis: Helvetica Neue 10pt; Ticks: Helvetica Neue 8pt; Legends: Helvetica Neue 9pt; Footnotes: Helvetica Neue 7pt" },
      { name: "grid", labelEn: "Layout Grid", labelZh: "布局网格", defaultValue: "8pt baseline grid, 16pt margins, consistent panel spacing" },
    ],
  },

  // Transparent assets for slides
  "transparent-academic-icons": {
    capability: "transparent-cutout",
    aspectRatio: "1:1",
    resolution: "4K",
    description: "Transparent academic icons (study designs, statistics, biology, medicine) for slides",
    useCase: "PPT icon libraries, thesis figure annotations, slide decorations, visual abstracts",
    template: `Generate a set of transparent academic icons as native alpha-channel PNGs.

ICON SET SPECIFICATION:
- Icon count: {argument name="icon_count" default="12"}
- Categories: {argument name="categories" default="Study designs (RCT, cohort, case-control, cross-over, N-of-1), Statistics (p-value, CI, I², forest, funnel, regression), Medical (heart, brain, lung, kidney, liver, DNA), Methods (randomization, blinding, ITT, per-protocol, CONSORT, PRISMA)"}
- Style: {argument name="style" default="clean line art with subtle fill"} | solid | outline | flat | isometric
- Stroke width: {argument name="stroke_width" default="2px"} (consistent across set)
- Corner radius: {argument name="corner_radius" default="4px"} (consistent)
- Color: {argument name="icon_color" default="#0B2545"} (single color, editable via SVG recolor)
- Size: 512×512 px each, transparent background, no padding

TECHNICAL REQUIREMENTS:
- True 100% transparent alpha channel (no checkerboard, no white fringe)
- Crisp anti-aliased edges readable at 32×32 px
- Vector-compatible shapes (can be traced to SVG)
- Consistent visual weight across all icons
- No background shadow, no ground plane

OUTPUT: 12× 512×512 transparent PNG + SVG source + icon manifest JSON.`,
    variables: [
      { name: "icon_count", labelEn: "Number of Icons", labelZh: "图标数量", defaultValue: "12" },
      { name: "categories", labelEn: "Icon Categories", labelZh: "图标分类", defaultValue: "Study designs, Statistics, Medical, Methods" },
      { name: "style", labelEn: "Icon Style", labelZh: "图标风格", defaultValue: "clean line art with subtle fill" },
      { name: "stroke_width", labelEn: "Stroke Width", labelZh: "描边宽度", defaultValue: "2px" },
      { name: "corner_radius", labelEn: "Corner Radius", labelZh: "圆角半径", defaultValue: "4px" },
      { name: "icon_color", labelEn: "Icon Color", labelZh: "图标颜色", defaultValue: "#0B2545" },
    ],
  },

  // Packaging/label wrap for methods figures
  "methods-figure-wrap": {
    capability: "editable-svg-scene",
    aspectRatio: "4:5",
    resolution: "4K",
    description: "Methods figure with curved surface wrap (e.g., flowchart on cylinder, timeline on curve)",
    useCase: "Creative methods figures, 3D timeline visualizations, cylindrical process diagrams",
    template: `Wrap a flat methods flowchart/timeline around a curved surface with dynamic shadows as editable SVG.

WRAP SPECIFICATION:
- Base content: {argument name="base_content" default="Study timeline: Screening → Run-in → Randomization → Treatment → Follow-up → Analysis"}
- Surface: {argument name="surface" default="frosted glass cylinder with subtle condensation"}
- Label finish: {argument name="label_finish" default="matte textured paper with embossed section headers"}
- Light angle: {argument name="light_angle" default="45° top-left, casting soft rightward shadow with caustic glow through glass"}
- Perspective: {argument name="perspective" default="slight 3/4 view showing curvature"}
- Sections: {argument name="sections" default="5 phases, each wrapping 72° of cylinder"}

VISUAL SPECIFICATION:
- Text follows true cylindrical perspective (no warping)
- Section headers embossed with {argument name="header_effect" default="gold foil"} effect
- Phase content readable on curved surface
- Dynamic cast shadow on surface below
- Glass caustics/refraction visible through cylinder
- Color scheme: {argument name="colors" default="#0B2545 (text), #F8F9FA (paper), #E63946 (accents), #F97316 (gold foil)"}
- Font: {argument name="font_family" default="Helvetica Neue"}
- Transparent background, vector text, editable layers

LAYERS:
1. Background (transparent)
2. Cylinder base shape (glass material)
3. Wrapped label surface (paper texture)
4. Section divider lines (embossed)
5. Phase text content (curved perspective)
6. Header embossing/foil effects
7. Condensation/refraction details
8. Cast shadow & caustics
9. Title/caption area

OUTPUT: Layered SVG with editable text, textures, and lighting.`,
    variables: [
      { name: "base_content", labelEn: "Base Flowchart Content", labelZh: "基础流程内容", defaultValue: "Study timeline: Screening → Run-in → Randomization → Treatment → Follow-up → Analysis" },
      { name: "surface", labelEn: "Surface Material", labelZh: "表面材质", defaultValue: "frosted glass cylinder with subtle condensation" },
      { name: "label_finish", labelEn: "Label Finish", labelZh: "标签工艺", defaultValue: "matte textured paper with embossed section headers" },
      { name: "light_angle", labelEn: "Light Angle", labelZh: "光照角度", defaultValue: "45° top-left, casting soft rightward shadow with caustic glow" },
      { name: "perspective", labelEn: "Perspective View", labelZh: "透视视角", defaultValue: "slight 3/4 view showing curvature" },
      { name: "sections", labelEn: "Number of Sections", labelZh: "分段数", defaultValue: "5 phases, each wrapping 72° of cylinder" },
      { name: "header_effect", labelEn: "Header Effect", labelZh: "标题效果", defaultValue: "gold foil" },
      { name: "colors", labelEn: "Color Scheme", labelZh: "配色方案", defaultValue: "#0B2545, #F8F9FA, #E63946, #F97316" },
      { name: "font_family", labelEn: "Font Family", labelZh: "字体族", defaultValue: "Helvetica Neue" },
    ],
  },
};

// ============================================================
// HELPER FUNCTIONS
// ============================================================

export function getAcademicPrompt(id: string) {
  return ACADEMIC_NANO_BANANA_PROMPTS[id];
}

export function getPromptsByCapability(capability: NanoBananaCapability) {
  return Object.entries(ACADEMIC_NANO_BANANA_PROMPTS)
    .filter(([, prompt]) => prompt.capability === capability)
    .map(([id, prompt]) => ({ id, ...prompt }));
}

export function getPromptsByUseCase(useCase: string) {
  return Object.entries(ACADEMIC_NANO_BANANA_PROMPTS)
    .filter(([, prompt]) => prompt.useCase.toLowerCase().includes(useCase.toLowerCase()))
    .map(([id, prompt]) => ({ id, ...prompt }));
}

export function getPromptsForEvidenceSynthesis() {
  return getPromptsByUseCase("evidence synthesis");
}

export function getPromptsForThesis() {
  return getPromptsByUseCase("thesis");
}

export function getPromptsForPPT() {
  return getPromptsByUseCase("ppt") || getPromptsByUseCase("presentation") || getPromptsByUseCase("slides");
}

export function getPromptsForMetaAnalysis() {
  return getPromptsByUseCase("meta-analysis");
}

export function buildPromptFromTemplate(template: string, variables: Record<string, string>): string {
  let prompt = template;
  for (const [key, value] of Object.entries(variables)) {
    const pattern = new RegExp(`\\{argument name="${key}" default="[^"]*"\\}`, 'g');
    prompt = prompt.replace(pattern, value);
    // Also replace any remaining {argument name="key" default="..."} patterns
    const pattern2 = new RegExp(`\\{argument name="${key}" default="[^"]*"\\}`, 'g');
    prompt = prompt.replace(pattern2, value);
  }
  return prompt;
}

export function extractVariablesFromTemplate(template: string): NanoBananaPromptVariable[] {
  const variables: NanoBananaPromptVariable[] = [];
  const regex = /\{argument name="([^"]+)" default="([^"]*)"(?: labelEn="([^"]*)")?(?: labelZh="([^"]*)")?\}/g;
  let match;
  while ((match = regex.exec(template)) !== null) {
    variables.push({
      name: match[1],
      labelEn: match[3] || match[1].replace(/_/g, ' '),
      labelZh: match[4] || match[1].replace(/_/g, ' '),
      defaultValue: match[2],
    });
  }
  return variables;
}

// ============================================================
// NANO BANANA API CLIENT (for banana3.live MCP/API)
// ============================================================

export interface NanoBananaAPIConfig {
  apiKey?: string;
  baseUrl?: string;
  useMCP?: boolean;
}

export class NanoBananaClient {
  private config: NanoBananaAPIConfig;
  private baseUrl: string;

  constructor(config: NanoBananaAPIConfig = {}) {
    this.config = config;
    this.baseUrl = config.baseUrl || "https://banana3.live/api";
  }

  async generate(request: NanoBananaGenerationRequest): Promise<NanoBananaGenerationResult> {
    // This would call the actual banana3.live API
    // For now, returns a structured placeholder
    const prompt = ACADEMIC_NANO_BANANA_PROMPTS[request.promptId];
    if (!prompt) {
      throw new Error(`Prompt not found: ${request.promptId}`);
    }

    const filledPrompt = buildPromptFromTemplate(prompt.template, request.variables);

    // In production, this would make an actual API call:
    // const response = await fetch(`${this.baseUrl}/generate`, {
    //   method: 'POST',
    //   headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${this.config.apiKey}` },
    //   body: JSON.stringify({ prompt: filledPrompt, ...request })
    // });

    return {
      imageUrl: `https://banana3.live/generated/${request.promptId}-${Date.now()}.png`,
      metadata: {
        promptId: request.promptId,
        variables: request.variables,
        aspectRatio: request.aspectRatio || prompt.aspectRatio,
        resolution: request.resolution || prompt.resolution,
        seed: request.seed || Math.floor(Math.random() * 1000000),
        generationTimeMs: 0,
      },
    };
  }

  async generateBatch(requests: NanoBananaGenerationRequest[]): Promise<NanoBananaGenerationResult[]> {
    // Batch generation via GCS pipeline
    return Promise.all(requests.map(r => this.generate(r)));
  }

  getPromptTemplate(promptId: string): string | null {
    const prompt = ACADEMIC_NANO_BANANA_PROMPTS[promptId];
    return prompt?.template || null;
  }

  listAcademicPrompts() {
    return Object.entries(ACADEMIC_NANO_BANANA_PROMPTS).map(([id, prompt]) => ({
      id,
      capability: prompt.capability,
      description: prompt.description,
      useCase: prompt.useCase,
      aspectRatio: prompt.aspectRatio,
      resolution: prompt.resolution,
      variables: prompt.variables.map(v => v.name),
    }));
  }
}

export const nanoBananaClient = new NanoBananaClient();

// ============================================================
// EXPORTS
// ============================================================

export default {
  NANO_BANANA_CAPABILITIES,
  ACADEMIC_NANO_BANANA_PROMPTS,
  getAcademicPrompt,
  getPromptsByCapability,
  getPromptsByUseCase,
  getPromptsForEvidenceSynthesis,
  getPromptsForThesis,
  getPromptsForPPT,
  getPromptsForMetaAnalysis,
  buildPromptFromTemplate,
  extractVariablesFromTemplate,
  NanoBananaClient,
  nanoBananaClient,
};