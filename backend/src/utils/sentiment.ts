const POSITIVE_WORDS = [
  "calm",
  "focused",
  "hopeful",
  "productive",
  "supported",
  "steady",
  "good",
  "great",
  "better",
  "relieved",
  "energized"
];

const NEGATIVE_WORDS = [
  "anxious",
  "burnout",
  "burned",
  "burnt",
  "exhausted",
  "drained",
  "overwhelmed",
  "stressed",
  "sad",
  "isolated",
  "angry",
  "frustrated",
  "tired",
  "panic",
  "pressure"
];

export const analyzeSentiment = (input?: string | null) => {
  if (!input) {
    return 0;
  }

  const normalized = input.toLowerCase();
  const positiveHits = POSITIVE_WORDS.filter((word) => normalized.includes(word)).length;
  const negativeHits = NEGATIVE_WORDS.filter((word) => normalized.includes(word)).length;
  const totalHits = positiveHits + negativeHits;

  if (!totalHits) {
    return 0;
  }

  const rawScore = (positiveHits - negativeHits) / totalHits;
  return Math.max(-1, Math.min(1, rawScore));
};
