export function calculateTFIDF(doc: string, idfValues: Record<string, number>): Record<string, number> {
  const termFrequency: Record<string, number> = {}
  const tokens = doc.split(/\s+/)

  tokens.forEach((term) => {
    termFrequency[term] = (termFrequency[term] || 0) + 1
  })

  const tfidf: Record<string, number> = {}
  Object.keys(termFrequency).forEach((term) => {
    const tf = termFrequency[term] / tokens.length
    const idf = idfValues[term] || 0
    tfidf[term] = tf * idf
  })

  return tfidf
}

export function calculateIDF(corpus: string[]): Record<string, number> {
  const idfValues: Record<string, number> = {}
  const numDocs = corpus.length

  const docFrequency: Record<string, number> = {}

  corpus.forEach((doc) => {
    const terms = new Set(doc.split(/\s+/))
    terms.forEach((term) => {
      docFrequency[term] = (docFrequency[term] || 0) + 1
    })
  })

  Object.keys(docFrequency).forEach((term) => {
    idfValues[term] = Math.log(numDocs / docFrequency[term])
  })

  return idfValues
}

export function cosineSimilarity(vecA: Record<string, number>, vecB: Record<string, number>): number {
  let dotProduct = 0
  let normA = 0
  let normB = 0

  for (const term in vecA) {
    dotProduct += vecA[term] * (vecB[term] || 0)
    normA += vecA[term] * vecA[term]
  }

  for (const term in vecB) {
    normB += vecB[term] * vecB[term]
  }

  if (normA === 0 || normB === 0) return 0

  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB))
}
