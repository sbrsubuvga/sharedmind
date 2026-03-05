// Mock @xenova/transformers for testing — returns deterministic 384-dim embeddings
function mockPipeline() {
  return async function (text, options) {
    // Generate a deterministic embedding based on text content
    const data = new Float32Array(384);
    for (let i = 0; i < 384; i++) {
      let hash = 0;
      for (let j = 0; j < text.length; j++) {
        hash = ((hash << 5) - hash + text.charCodeAt(j)) | 0;
      }
      data[i] = Math.sin(hash + i) * 0.5;
    }
    // Normalize
    let norm = 0;
    for (let i = 0; i < 384; i++) norm += data[i] * data[i];
    norm = Math.sqrt(norm);
    for (let i = 0; i < 384; i++) data[i] /= norm;

    return { data };
  };
}

module.exports = {
  pipeline: mockPipeline,
};
