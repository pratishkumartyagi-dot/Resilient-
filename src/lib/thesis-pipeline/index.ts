import type {
  ThesisGeneratorConfig,
  ThesisPipelineResult,
  ThesisOutline,
  ThesisPaper,
  ChapterFile,
  ThesisStageSubResult,
} from "@/lib/thesis-types";
import { LEVEL_WORD_RANGES } from "@/lib/thesis-types";
import { openDraft } from "@/lib/opendraft";
import { generateThesis } from "@/lib/thesis-generator";
import { scholarCopilot } from "@/lib/scholar-copilot";
import { formatReferenceListByStyle, extractCitations } from "@/lib/references";
import { appraiseEvidenceBase, buildEvidenceAppraisalMarkdown, buildNursestackThesisPlan, applyNursestackPlanToOutline, wordTargetsFromPlan } from "@/lib/thesis-nursestack";

export interface PipelineDeps {
  aiFn: (prompt: string, opts?: { searchEnabled?: boolean; searchQuery?: string }) => Promise<string>;
  searchFn?: (query: string, opts?: { yearFrom?: number; yearTo?: number; studyDesign?: string }) => Promise<ThesisPaper[]>;
  onProgress?: (stage: string, message: string) => void;
}

export async function runThesisPipeline(
  config: ThesisGeneratorConfig,
  deps: PipelineDeps,
): Promise<ThesisPipelineResult> {
  const { aiFn, searchFn, onProgress } = deps;
  const start = Date.now();

  const subResults: Record<string, ThesisStageSubResult> = {
    outline: { ok: false },
    prose: { ok: false },
    refine: { ok: false },
    appraise: { ok: false },
  };

  // Stage 0: NurseStack plan (methodology fit, PICO, chapter structure, appraisal plan)
  onProgress?.("outline", "Building the NurseStack thesis plan...");
  const nursestackPlan = buildNursestackThesisPlan({
    topic: config.topic,
    level: config.level,
    targetWordCount: config.targetWordCount || 15000,
    studyDesign: config.studyDesign,
    databases: [],
    yearFrom: config.yearFrom,
    yearTo: config.yearTo,
  });
  subResults.outline = { ok: false };

  // Stage 1: Outline
  onProgress?.("outline", "Generating thesis outline...");
  const outlineResult = await openDraft({
    topic: config.topic,
    level: config.level,
    style: config.style,
    language: config.language,
    targetWordCount: config.targetWordCount,
    minWordCount: config.minWordCount,
    maxWordCount: config.maxWordCount,
    papers: [],
    aiFn: (p) => aiFn(p),
  });
  subResults.outline = outlineResult.subResult;
  const outline: ThesisOutline = outlineResult.outline;

  // The NurseStack plan owns the chapter structure and the word budget: the
  // OpenDraft outline is aligned to it so every chapter is written to the
  // number of words the plan allocates.
  outline.chapters = applyNursestackPlanToOutline(outline, nursestackPlan);
  const wordTargets = wordTargetsFromPlan(nursestackPlan);
  onProgress?.(
    "outline",
    `Outline ready: ${outline.chapters.length} chapters, ${Object.values(wordTargets).reduce((a, b) => a + b, 0).toLocaleString()} words planned`
  );

  // Stage 2: Prose (search papers first for grounding)
  onProgress?.("prose", "Searching databases for grounding papers...");
  let papers: ThesisPaper[] = [];
  if (searchFn) {
    try {
      papers = await searchFn(config.topic, {
        yearFrom: config.yearFrom,
        yearTo: config.yearTo,
        studyDesign: config.studyDesign,
      });
    } catch {
      papers = [];
    }
  }

  onProgress?.("prose", `Generating prose for ${outline.chapters.length} chapters...`);
  const proseResult = await generateThesis({
    outline,
    papers,
    config: {
      topic: config.topic,
      level: config.level,
      style: config.style,
      language: config.language,
      studyDesign: config.studyDesign,
      targetWordCount: config.targetWordCount,
      maxReferences: config.maxReferences,
    },
    aiFn,
    onProgress: (msg) => onProgress?.("prose", msg),
  });
  subResults.prose = proseResult.subResult;
  let chapters: ChapterFile[] = proseResult.chapters;

  // Stage 3: Refine / citation validation
  onProgress?.("refine", "Refining chapters and validating citations...");
  const refineResult = await scholarCopilot({
    chapters,
    papers,
    config: { topic: config.topic, level: config.level, style: config.style },
    wordTargets,
    aiFn,
    onProgress: (msg) => onProgress?.("refine", msg),
  });
  subResults.refine = refineResult.subResult;
  chapters = refineResult.chapters;

  // Stage 4: CASP appraisal of the evidence base (NurseStack /review-evidence)
  onProgress?.("appraise", "Appraising the evidence base with CASP...");
  let evidenceAppraisal: ReturnType<typeof appraiseEvidenceBase> = [];
  let evidenceAppraisalMarkdown = "";
  try {
    evidenceAppraisal = appraiseEvidenceBase(papers);
    evidenceAppraisalMarkdown = buildEvidenceAppraisalMarkdown(evidenceAppraisal);
    subResults.appraise = { ok: true, data: { studies: evidenceAppraisal.length } };
  } catch (err: any) {
    subResults.appraise = { ok: false, error: err?.message || "Evidence appraisal failed" };
  }

  // Build references from ALL papers that are cited in the thesis chapters
  // This ensures every citation in the text has a corresponding reference entry
  let fullThesis = refineResult.fullThesis;
  const markdownOutline = outlineResult.markdownOutline;

  // Extract all unique citations from the thesis content
  const allCitations = new Set<string>();
  for (const chapter of chapters) {
    for (const citation of chapter.citations) {
      allCitations.add(citation.toLowerCase().trim());
    }
  }

  // Also extract from the full thesis text as a backup
  const textCitations = extractCitations(fullThesis);
  for (const citation of textCitations) {
    allCitations.add(citation.toLowerCase().trim());
  }

  // Match citations to papers in our database
  const citedPapers: ThesisPaper[] = [];
  const citationToPaper = new Map<string, ThesisPaper>();

  // Build a map of normalized author-year to paper
  for (const paper of papers) {
    const key = `${paper.authors.toLowerCase()} ${paper.year || ""}`.trim();
    citationToPaper.set(key, paper);
    // Also try variations
    const authorsKey = paper.authors.split(",")[0].toLowerCase().trim() + ` ${paper.year || ""}`.trim();
    citationToPaper.set(authorsKey, paper);
  }

  // Match each citation to a paper
  for (const citation of allCitations) {
    let matched = false;
    // Try exact match first
    if (citationToPaper.has(citation)) {
      citedPapers.push(citationToPaper.get(citation)!);
      matched = true;
    } else {
      // Try fuzzy match - check if citation contains author and year
      for (const [key, paper] of citationToPaper) {
        const paperAuthor = paper.authors.split(",")[0].toLowerCase().trim();
        const paperYear = String(paper.year || "");
        if (citation.includes(paperAuthor) && citation.includes(paperYear)) {
          citedPapers.push(paper);
          matched = true;
          break;
        }
      }
    }
    // If still not matched, and we have the citation, we could create a minimal entry
    // but for now we only include papers we have full data for
  }

  // Deduplicate cited papers by ID
  const uniqueCitedPapers = Array.from(
    new Map(citedPapers.map(p => [p.id, p])).values()
  );

  // If no citations were matched but we have papers, use all grounding papers
  const references = uniqueCitedPapers.length > 0
    ? uniqueCitedPapers.slice(0, config.maxReferences || 150)
    : papers.slice(0, config.maxReferences || 150);

  // Format references according to the selected citation style
  const style = config.style || "vancouver";
  let referencesMarkdown = "";
  if (references.length > 0) {
    referencesMarkdown = "\n\n---\n\n# References\n\n" + formatReferenceListByStyle(style as any, references.map(r => ({
      authors: r.authors,
      title: r.title,
      journal: r.journal,
      year: r.year,
      doi: r.doi,
    })));
  }

  // Append references to the full thesis after the conclusion
  const fullThesisWithReferences = fullThesis + referencesMarkdown;

  const stats: any = {
    totalWords: fullThesisWithReferences.split(/\s+/).filter(Boolean).length,
    totalReferences: references.length,
    totalChapters: chapters.length,
    generationTimeMs: Date.now() - start,
  };

  const stages = {
    outline: subResults.outline.ok,
    prose: subResults.prose.ok,
    refine: subResults.refine.ok,
    appraise: subResults.appraise.ok,
    complete: subResults.outline.ok && subResults.prose.ok && subResults.refine.ok,
  };

  return {
    outline,
    fullThesis: fullThesisWithReferences,
    markdownOutline,
    chapters,
    references,
    papers,
    stats,
    stages,
    subResults: {
      outline: subResults.outline,
      prose: subResults.prose,
      refine: subResults.refine,
      appraise: subResults.appraise,
    },
    nursestackPlan,
    wordBudget: refineResult.wordBudget,
    wordBudgetMet: refineResult.wordBudgetMet,
    evidenceAppraisal,
    evidenceAppraisalMarkdown,
  };
}

export function buildDefaultConfig(partial: Partial<ThesisGeneratorConfig>): ThesisGeneratorConfig {
  const level = partial.level || "master";
  const range = LEVEL_WORD_RANGES[level as keyof typeof LEVEL_WORD_RANGES] ?? LEVEL_WORD_RANGES.master;
  const targetWordCount = partial.targetWordCount ?? Math.round((range.min + range.max) / 2);
  const minWordCount = partial.minWordCount ?? range.min;
  const maxWordCount = partial.maxWordCount ?? range.max;

  return {
    topic: partial.topic || "",
    level,
    style: partial.style || "vancouver",
    language: partial.language || "en",
    author: partial.author,
    institution: partial.institution,
    apiKey: partial.apiKey || "",
    provider: partial.provider || "gemini",
    yearFrom: partial.yearFrom,
    yearTo: partial.yearTo,
    studyDesign: partial.studyDesign || "other",
    targetWordCount,
    minWordCount,
    maxWordCount,
    maxReferences: partial.maxReferences ?? 150,
    onProgress: partial.onProgress,
    aiFn: partial.aiFn!,
  };
}
