/**
 * Dimension of the product embedding vectors. Gemini `gemini-embedding-001`
 * output is Matryoshka-truncated to this length before being stored on
 * `Product.embedding`. Shared by the write DTO, the storage helper, and the
 * later similarity-search slices so the value lives in one place.
 */
export const EMBEDDING_DIMENSION = 768;
