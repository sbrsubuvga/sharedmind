import { logger } from '../utils/logger';

let pipeline: any = null;
let pipelinePromise: Promise<any> | null = null;

async function loadPipeline(): Promise<any> {
  if (pipeline) return pipeline;
  if (pipelinePromise) return pipelinePromise;

  pipelinePromise = (async () => {
    logger.info('Loading embedding model (all-MiniLM-L6-v2)... This may take a moment on first run.');
    const { pipeline: createPipeline } = await import('@xenova/transformers');
    pipeline = await createPipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2');
    logger.info('Embedding model loaded successfully.');
    return pipeline;
  })();

  return pipelinePromise;
}

export async function generateEmbedding(text: string): Promise<Float32Array> {
  try {
    const extractor = await loadPipeline();
    const output = await extractor(text, { pooling: 'mean', normalize: true });
    return output.data as Float32Array;
  } catch (error) {
    logger.error('Failed to generate embedding:', error);
    throw error;
  }
}

export function embeddingToBuffer(embedding: Float32Array): Buffer {
  return Buffer.from(embedding.buffer);
}

export function bufferToEmbedding(buffer: Buffer): Float32Array {
  return new Float32Array(buffer.buffer, buffer.byteOffset, buffer.byteLength / 4);
}
