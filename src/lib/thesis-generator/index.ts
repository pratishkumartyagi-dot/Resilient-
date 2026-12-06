import type { ThesisChapter, ThesisSection, ThesisPaper, ArgumentAudit, ChapterFile } from "@/lib/thesis-types";
import { LEVEL_WORD_RANGES } from "@/lib/thesis-types";
import { extractCitations } from "@/lib/references";

export interface ThesisGeneratorInput {
  outline: any;
  papers: ThesisPaper[];
  config: {
    topic: string;
    level: string;
    style: string;
    language: string;
    studyDesign?: string;
    targetWordCount?: number;
    maxReferences?: number;
  };
  aiFn: (prompt: string, opts?: { searchEnabled?: boolean; searchQuery?: string }) => Promise<string>;
  onProgress?: (message: string) => void;
}

export interface ThesisGeneratorOutput {
  chapters: ChapterFile[];
  subResult: { ok: boolean; error?: string };
}

/**
 * Time budget for one chapter. A provider that never answers must not stall
 * the whole thesis: the chapter fails, the deterministic local generator takes
 * over and the pipeline moves on.
 */
const CHAPTER_TIMEOUT_MS = 300_000; // Increased for longer generations

async function withTimeout<T>(promise: Promise<T>, ms: number, message: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error(message)), ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function countWords(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}

const REPORTING_GUIDELINES: Record<string, string> = {
  rct: "CONSORT",
  observational: "STROBE",
  case_series: "CARE",
  review: "PRISMA",
  other: "none",
};

function chapterPrompt(chapter: any, papers: ThesisPaper[], cfg: any, index: number, sectionTargets: { title: string; wordTarget: number }[]): string {
  const refs = papers.map((p, i) => `${i + 1}. ${p.authors} (${p.year || "n.d."}). ${p.title}.${p.doi ? ` doi:${p.doi}` : ""}`).join("\n");
  const guideline = REPORTING_GUIDELINES[cfg.studyDesign || "other"] || "none";
  const range = LEVEL_WORD_RANGES[cfg.level as keyof typeof LEVEL_WORD_RANGES] ?? LEVEL_WORD_RANGES.master;
  const levelTarget = Math.round((range.min + range.max) / 2);
  const chapterTarget = chapter.wordTarget || Math.floor(levelTarget / Math.max((cfg as any).outline?.chapters?.length || 1, 1)) || 2000;
  const totalTarget = cfg.targetWordCount || levelTarget;

  const sectionList = sectionTargets.map((s, si) => `  ${si + 1}. ${s.title} — ${s.wordTarget} words`).join("\n");

  return `You are an expert academic writer. Write the FULL PROSE for ONE chapter of a thesis. This is a MANDATORY word-count task — you MUST produce at least 95% of the target word count.

TOPIC: ${cfg.topic}
LEVEL: ${cfg.level}
STYLE: ${cfg.style}
LANGUAGE: ${cfg.language}
REPORTING GUIDELINE: ${guideline}
CHAPTER: ${chapter.title} (Chapter ${index})
CHAPTER WORD TARGET: ${chapterTarget} words (prose only; references excluded)
TOTAL THESIS TARGET: ${totalTarget} words (${range.min}–${range.max} acceptable range)

SECTIONS AND WORD TARGETS:
${sectionList}

GROUNDING PAPERS (cite inline as (Author, Year), matching the numbered list below):
${refs}

CRITICAL REQUIREMENTS — NON-NEGOTIABLE:
1. Write academic prose for EVERY section listed above. Do NOT skip any section.
2. Each section MUST meet its word target (±10%). Total chapter MUST reach ${Math.round(chapterTarget * 0.95)}–${Math.round(chapterTarget * 1.05)} words.
3. Use inline citations in (Author, Year) format matching the grounding papers above. CITE FREQUENTLY — aim for 3–6 citations per paragraph.
4. Write ORIGINAL academic prose. Do NOT copy abstracts. Target < 2% plagiarism.
5. Markdown-only output. Use ### headings for each section.
6. NO code fences, NO extra text, NO apologies, NO meta-commentary.
7. If you cannot reach the word count, EXPAND with deeper analysis, more evidence, critical appraisal, and synthesis — never padding or repetition.

Return ONLY a JSON object (no markdown fences, no extra text):
{
  "content": "full markdown chapter text with ### section headings",
  "sections": [{ "id": "string", "title": "string", "content": "string", "wordCount": number }],
  "wordCount": number,
  "citations": ["Author 2020", "..."]
}`;
}

function sectionExpandPrompt(
  chapterTitle: string,
  sectionTitle: string,
  currentContent: string,
  targetWords: number,
  actualWords: number,
  papers: ThesisPaper[],
  config: any
): string {
  const refs = papers.map((p, i) => `${i + 1}. ${p.authors} (${p.year || "n.d."}). ${p.title}.${p.doi ? ` doi:${p.doi}` : ""}`).join("\n");
  const needed = targetWords - actualWords;

  return `You are an expert academic editor. EXPAND this section to meet its word target.

CHAPTER: ${chapterTitle}
SECTION: ${sectionTitle}
CURRENT WORD COUNT: ${actualWords}
REQUIRED WORD COUNT: ${targetWords}
WORDS NEEDED: ${needed}

GROUNDING PAPERS (cite inline as (Author, Year)):
${refs}

CURRENT CONTENT:
${currentContent}

TASK:
Expand this section by ${needed} words of substantive academic prose. Requirements:
- Add depth, evidence-linked analysis, critical appraisal, and synthesis — never padding or repetition.
- Keep the existing content and headings intact; add new paragraphs after the existing content.
- Use inline (Author, Year) citations frequently (3–6 per paragraph).
- Match the academic tone and style of the existing content.
- Return ONLY the EXPANDED section content (markdown, starting with ### ${sectionTitle}), no extra text.`;
}

function auditPrompt(chapter: any, content: string): string {
  return `You are a thesis editor. Audit the chapter below and return an argument audit.

CHAPTER: ${chapter.title}

CONTENT:
${content}

Return ONLY a JSON object:
{
  "claims": ["claim 1", "claim 2"],
  "evidenceGaps": ["gap 1", "gap 2"],
  "logicalFlowScore": 0-100,
  "citationCoverage": 0-100,
  "recommendations": ["rec 1", "rec 2"]
}`;
}

async function generateSectionWithRetry(
  aiFn: (prompt: string, opts?: any) => Promise<string>,
  prompt: string,
  sectionTitle: string,
  targetWords: number,
  maxRetries: number = 2
): Promise<{ content: string; wordCount: number }> {
  let lastContent = "";
  let lastWordCount = 0;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const text = await withTimeout(aiFn(prompt), CHAPTER_TIMEOUT_MS, `Section timed out`);
      const cleaned = text.replace(/```markdown/gi, "").replace(/```/g, "").trim();
      const wordCount = countWords(cleaned);

      if (wordCount >= targetWords * 0.85) {
        return { content: cleaned, wordCount };
      }

      // Too short — try expansion
      lastContent = cleaned;
      lastWordCount = wordCount;
      if (attempt < maxRetries) {
        prompt = `The previous output was only ${wordCount} words (target: ${targetWords}). You MUST write at least ${Math.round(targetWords * 0.95)} words. Expand significantly with deeper analysis, more evidence, and critical synthesis.\n\n${prompt}`;
      }
    } catch (err: any) {
      if (attempt === maxRetries) throw err;
    }
  }

  return { content: lastContent, wordCount: lastWordCount };
}

export async function generateThesis(input: ThesisGeneratorInput): Promise<ThesisGeneratorOutput> {
  const { outline, papers, config, aiFn, onProgress } = input;
  const chapters: ChapterFile[] = [];

  const chapterList: any[] = outline.chapters || [];
  for (let i = 0; i < chapterList.length; i++) {
    const chapter = chapterList[i];
    const target = chapter.wordTarget || 2000;
    onProgress?.(
      `Writing chapter ${i + 1} of ${chapterList.length}: ${chapter.title} (target ${target.toLocaleString()} words)`
    );

    const sections = Array.isArray(chapter.sections) && chapter.sections.length > 0
      ? chapter.sections
      : [{ id: "s1", title: chapter.title, wordTarget: target }];

    const sectionTargets = sections.map((sec: { title: string; wordTarget?: number }) => ({
      title: sec.title,
      wordTarget: sec.wordTarget || Math.floor(target / sections.length) || 300,
    }));

    const sectionOutputs: string[] = [];
    const sectionDetails: { id: string; title: string; wordTarget: number; content: string; wordCount: number }[] = [];
    let totalWords = 0;

    // First pass: generate all sections
    for (let si = 0; si < sections.length; si++) {
      const sec = sections[si];
      const secTarget = sectionTargets[si].wordTarget;
      onProgress?.(`Writing chapter ${i + 1} of ${chapterList.length}: ${chapter.title} — section ${si + 1}/${sections.length} (target ${secTarget} words)`);

      const secPrompt = `You are an expert academic writer. Write ONLY the prose for this section of a thesis chapter.

TOPIC: ${config.topic}
LEVEL: ${config.level}
STYLE: ${config.style}
LANGUAGE: ${config.language}
CHAPTER: ${chapter.title}
SECTION: ${sec.title}
SECTION WORD TARGET: ${secTarget} words (prose only)
GROUNDING PAPERS:
${papers.map((p, k) => `${k + 1}. ${p.authors} (${p.year || "n.d."}). ${p.title}.`).join("\\n")}

Write ${secTarget} words of substantive academic prose for this section. Use inline (Author, Year) citations frequently (3-6 per paragraph). Markdown only. Return ONLY the prose text starting with ### ${sec.title} (no JSON, no extra text).`;

      try {
        const result = await generateSectionWithRetry(aiFn, secPrompt, sec.title, secTarget);
        sectionOutputs.push(result.content);
        sectionDetails.push({
          id: sec.id || `s${i + 1}-${si + 1}`,
          title: sec.title,
          wordTarget: secTarget,
          content: result.content,
          wordCount: result.wordCount,
        });
        totalWords += result.wordCount;
      } catch (err: any) {
        const fallback = `### ${sec.title}\n\n(Generation failed: ${err?.message || "unknown"})`;
        sectionOutputs.push(fallback);
        sectionDetails.push({
          id: sec.id || `s${i + 1}-${si + 1}`,
          title: sec.title,
          wordTarget: secTarget,
          content: fallback,
          wordCount: countWords(fallback),
        });
      }
    }

    // Second pass: expand any sections that are significantly short
    for (let si = 0; si < sectionDetails.length; si++) {
      const sec = sectionDetails[si];
      if (sec.wordCount < sec.wordTarget * 0.85) {
        onProgress?.(`Expanding section "${sec.title}" (${sec.wordCount}/${sec.wordTarget} words)...`);
        const expandPrompt = sectionExpandPrompt(
          chapter.title,
          sec.title,
          sec.content,
          sec.wordTarget,
          sec.wordCount,
          papers,
          config
        );
        try {
          const expanded = await withTimeout(aiFn(expandPrompt), CHAPTER_TIMEOUT_MS, `Expansion timed out`);
          const cleaned = expanded.replace(/```markdown/gi, "").replace(/```/g, "").trim();
          const newWordCount = countWords(cleaned);
          if (newWordCount > sec.wordCount) {
            sectionOutputs[si] = cleaned;
            sectionDetails[si].content = cleaned;
            sectionDetails[si].wordCount = newWordCount;
            totalWords = totalWords - sec.wordCount + newWordCount;
          }
        } catch {
          // Keep original if expansion fails
        }
      }
    }

    const content = `# ${chapter.title}\n\n${sectionOutputs.join("\\n\\n")}`;

    // Argument audit per chapter
    let audit: ArgumentAudit = {
      claims: [],
      evidenceGaps: [],
      logicalFlowScore: 0,
      citationCoverage: 0,
      recommendations: [],
    };
    try {
      const auditText = await aiFn(auditPrompt(chapter, content));
      const cleaned = auditText.replace(/```json/g, "").replace(/```/g, "").trim();
      let parsed: any;
      try {
        parsed = JSON.parse(cleaned);
      } catch {
        const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
        parsed = jsonMatch ? JSON.parse(jsonMatch[0]) : {};
      }
      audit = {
        claims: Array.isArray(parsed.claims) ? parsed.claims : [],
        evidenceGaps: Array.isArray(parsed.evidenceGaps) ? parsed.evidenceGaps : [],
        logicalFlowScore: typeof parsed.logicalFlowScore === "number" ? parsed.logicalFlowScore : 0,
        citationCoverage: typeof parsed.citationCoverage === "number" ? parsed.citationCoverage : 0,
        recommendations: Array.isArray(parsed.recommendations) ? parsed.recommendations : [],
      };
    } catch {
      /* keep default audit */
    }

    const citations = extractCitations(content);
    chapters.push({
      chapterNumber: chapter.number || i + 1,
      chapterTitle: chapter.title || `Chapter ${i + 1}`,
      content,
      sections: sectionDetails,
      wordCount: totalWords,
      citations,
      argumentAudit: audit,
    });
  }

  return { chapters, subResult: { ok: chapters.length > 0, error: chapters.length === 0 ? "No chapters generated" : undefined } };
}
