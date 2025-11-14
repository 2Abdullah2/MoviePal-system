// Utility functions for text processing and vector operations

// Simple stopwords list
const STOPWORDS = new Set([
  "a",
  "an",
  "the",
  "and",
  "but",
  "or",
  "for",
  "nor",
  "on",
  "at",
  "to",
  "by",
  "from",
  "in",
  "of",
  "with",
  "about",
  "as",
  "into",
  "like",
  "through",
  "after",
  "is",
  "am",
  "are",
  "was",
  "were",
  "be",
  "been",
  "being",
  "have",
  "has",
  "had",
  "do",
  "does",
  "did",
  "i",
  "you",
  "he",
  "she",
  "it",
  "we",
  "they",
  "this",
  "that",
])

// Preprocess text: lowercase, remove punctuation, remove stopwords
export function preprocessText(text: string): string[] {
  if (!text) return []

  return text
    .toLowerCase()
    .replace(/[^\w\s]/g, "") // Remove punctuation
    .split(/\s+/)
    .filter((word) => word.length > 1 && !STOPWORDS.has(word))
}

// Calculate cosine similarity between two vectors
export function cosineSimilarity(vecA: Record<string, number>, vecB: Record<string, number>): number {
  let dotProduct = 0
  let normA = 0
  let normB = 0

  // Calculate dot product and norms
  for (const key in vecA) {
    if (vecB[key]) {
      dotProduct += vecA[key] * vecB[key]
    }
    normA += vecA[key] * vecA[key]
  }

  for (const key in vecB) {
    normB += vecB[key] * vecB[key]
  }

  // Avoid division by zero
  if (normA === 0 || normB === 0) return 0

  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB))
}
