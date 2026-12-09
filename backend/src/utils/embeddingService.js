let extractor = null;

// Khởi tạo mô hình all-MiniLM-L6-v2 (xuất ra vector 384 chiều)
const getExtractor = async () => {
  if (!extractor) {
    const { pipeline } = await import('@xenova/transformers');
    extractor = await pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2');
  }
  return extractor;
};

// Chuyển đoạn văn bản thành chuỗi vector chuẩn định dạng pgvector: "[0.12,-0.34,...]"
const generateEmbedding = async (text) => {
  if (!text || !text.trim()) return null;

  const embedder = await getExtractor();
  const output = await embedder(text, { pooling: 'mean', normalize: true });
  const vectorArray = Array.from(output.data);

  return `[${vectorArray.join(',')}]`;
};

module.exports = { generateEmbedding };