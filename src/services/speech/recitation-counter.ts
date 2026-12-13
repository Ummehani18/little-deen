/**
 * Counting repetitions of a Dhikr from speech recognition results, without ever counting
 * silence, noise, unrelated speech or the same utterance twice.
 *
 * Plain logic with no imports, so it runs in the app and in `node --test`.
 *
 * This decides whether a recogniser's *transcript* matches the expected words. It is not a
 * check of pronunciation or Tajweed, and the app never describes it as one.
 */

/** One result from a speech recogniser. */
export type RecognitionResult = {
  /** Unique for each result. A result with an id already seen is never counted again. */
  id: string;
  transcript: string;
  /** Partial (interim) results are never counted. */
  isFinal: boolean;
  /** 0 to 1, when the engine reports it. */
  confidence?: number;
};

export type CounterDecision =
  | { kind: 'ignored'; reason: 'partial' | 'duplicate' | 'complete' | 'cooldown' }
  | { kind: 'retry'; reason: 'empty' | 'low-confidence' | 'no-match' }
  | { kind: 'accepted'; count: number; complete: boolean; method: 'voice' }
  | { kind: 'counted'; count: number; complete: boolean; method: 'manual' };

export type RecitationCounterOptions = {
  /** The words the child is reciting, as shown on screen (Arabic). */
  expectedPhrase: string;
  /** Repetitions needed. */
  target: number;
  /** Results below this confidence ask the child to try again. */
  minConfidence?: number;
  /** Two accepted repetitions closer together than this are treated as one utterance. */
  minIntervalMs?: number;
  now?: () => number;
};

export const DEFAULT_MIN_CONFIDENCE = 0.75;
export const DEFAULT_MIN_INTERVAL_MS = 800;

/**
 * Makes Arabic (and Latin) text comparable: removes harakat and other marks, tatweel and
 * punctuation, unifies alef, ya, ta marbuta and hamza carriers, lower-cases Latin and collapses
 * spaces. Used only for matching; the displayed text is never changed.
 */
export function normaliseForMatch(text: string): string {
  return text
    .normalize('NFC')
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '') // harakat, superscript alef, Quranic marks
    .replace(/\u0640/g, '') // tatweel
    .replace(/[\u0622\u0623\u0625\u0671]/g, '\u0627') // alef forms → alef
    .replace(/\u0649/g, '\u064A') // alef maqsura → ya
    .replace(/\u0629/g, '\u0647') // ta marbuta → ha
    .replace(/\u0624/g, '\u0648') // waw with hamza → waw
    .replace(/\u0626/g, '\u064A') // ya with hamza → ya
    .replace(/[\u060C\u061B\u061F\u06D4.,;:!?"'()\[\]{}«»\-–—]/g, ' ')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Does the transcript contain the whole expected phrase as complete words? With no confidence
 * from the engine, only an exact match is accepted.
 */
export function transcriptMatches(transcript: string, expected: string, hasConfidence: boolean): boolean {
  const said = normaliseForMatch(transcript);
  const wanted = normaliseForMatch(expected);
  if (!said || !wanted) return false;
  if (!hasConfidence) return said === wanted;
  return ` ${said} `.includes(` ${wanted} `);
}

export function createRecitationCounter({
  expectedPhrase,
  target,
  minConfidence = DEFAULT_MIN_CONFIDENCE,
  minIntervalMs = DEFAULT_MIN_INTERVAL_MS,
  now = () => Date.now(),
}: RecitationCounterOptions) {
  const goal = Math.max(1, Math.floor(target));
  const seen = new Set<string>();
  let count = 0;
  let voiceCount = 0;
  let lastAcceptedAt = -Infinity;

  return {
    get count() {
      return count;
    },
    /** How many of the repetitions were matched by voice. The rest were counted by tap. */
    get voiceCount() {
      return voiceCount;
    },
    get target() {
      return goal;
    },
    get complete() {
      return count >= goal;
    },

    /** One recogniser result. At most one repetition per utterance. */
    handle(result: RecognitionResult): CounterDecision {
      if (count >= goal) return { kind: 'ignored', reason: 'complete' };
      if (!result.isFinal) return { kind: 'ignored', reason: 'partial' };
      if (seen.has(result.id)) return { kind: 'ignored', reason: 'duplicate' };
      seen.add(result.id);

      if (!normaliseForMatch(result.transcript ?? '')) return { kind: 'retry', reason: 'empty' };
      const hasConfidence = typeof result.confidence === 'number' && Number.isFinite(result.confidence);
      if (hasConfidence && result.confidence! < minConfidence) return { kind: 'retry', reason: 'low-confidence' };
      if (!transcriptMatches(result.transcript, expectedPhrase, hasConfidence)) return { kind: 'retry', reason: 'no-match' };

      const at = now();
      if (at - lastAcceptedAt < minIntervalMs) return { kind: 'ignored', reason: 'cooldown' };
      lastAcceptedAt = at;
      count += 1;
      voiceCount += 1;
      return { kind: 'accepted', count, complete: count >= goal, method: 'voice' };
    },

    /** A tap on the count button. Counted, but never described as checked by voice. */
    addManual(): CounterDecision {
      if (count >= goal) return { kind: 'ignored', reason: 'complete' };
      count += 1;
      return { kind: 'counted', count, complete: count >= goal, method: 'manual' };
    },
  };
}

export type RecitationCounter = ReturnType<typeof createRecitationCounter>;

/** Child-friendly words for a retry. They never claim anything about pronunciation. */
export function retryMessage(reason: 'empty' | 'low-confidence' | 'no-match'): string {
  if (reason === 'empty') return 'I did not hear any words. Try again when you are ready.';
  if (reason === 'low-confidence') return 'I was not sure I heard that clearly. Please try again.';
  return 'That did not sound like this Dhikr. Please try again.';
}
