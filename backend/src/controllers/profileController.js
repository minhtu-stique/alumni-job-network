const { PutObjectCommand } = require('@aws-sdk/client-s3');
const pool = require('../config/db');
const { s3Client } = require('../config/aws');
const { generateEmbedding } = require('../utils/embeddingService');

// GET /api/profiles/me - Lấy thông tin hồ sơ cá nhân
const getMyProfile = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT u.id AS user_id, u.email, u.full_name, u.role,
              p.headline, p.skills_text, p.cv_s3_url, p.graduation_year,
              (p.embedding IS NOT NULL) AS has_embedding
       FROM users u
       LEFT JOIN profiles p ON u.id = p.user_id
       WHERE u.id = $1`,
      [req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Không tìm thấy hồ sơ' });
    }

    res.json({ profile: result.rows[0] });
  } catch (err) {
    res.status(500).json({ message: 'Lỗi máy chủ', error: err.message });
  }
};

// PUT /api/profiles/me - Cập nhật hồ sơ & tự động tạo Vector Embedding (384 chiều)
const updateMyProfile = async (req, res) => {
  const { headline, skills_text, graduation_year } = req.body;

  try {
    const combinedText = `${headline || ''}. Skills: ${skills_text || ''}`.trim();
    const embeddingStr = combinedText.length > 10 ? await generateEmbedding(combinedText) : null;

    const result = await pool.query(
      `UPDATE profiles
       SET headline = COALESCE($1, headline),
           skills_text = COALESCE($2, skills_text),
           graduation_year = COALESCE($3, graduation_year),
           embedding = COALESCE($4::vector, embedding)
       WHERE user_id = $5
       RETURNING id, user_id, headline, skills_text, cv_s3_url, graduation_year,
                 (embedding IS NOT NULL) AS has_embedding`,
      [headline, skills_text, graduation_year || null, embeddingStr, req.user.id]
    );

    res.json({
      message: 'Cập nhật hồ sơ và tạo Vector thành công',
      profile: result.rows[0],
    });
  } catch (err) {
    res.status(500).json({ message: 'Lỗi cập nhật hồ sơ', error: err.message });
  }
};

// POST /api/profiles/upload-cv - Tải file CV lên AWS S3
const uploadCV = async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: 'Vui lòng chọn file CV (PDF hoặc DOCX)' });
  }

  try {
    const fileExtension = req.file.originalname.split('.').pop();
    const fileKey = `cvs/user-${req.user.id}-${Date.now()}.${fileExtension}`;

    const command = new PutObjectCommand({
      Bucket: process.env.S3_BUCKET_NAME,
      Key: fileKey,
      Body: req.file.buffer,
      ContentType: req.file.mimetype,
    });

    await s3Client.send(command);

    const cvUrl = `https://${process.env.S3_BUCKET_NAME}.s3.${process.env.AWS_REGION}.amazonaws.com/${fileKey}`;

    const result = await pool.query(
      `UPDATE profiles
       SET cv_s3_url = $1
       WHERE user_id = $2
       RETURNING user_id, cv_s3_url`,
      [cvUrl, req.user.id]
    );

    res.json({
      message: 'Tải CV lên AWS S3 thành công',
      cv_s3_url: result.rows[0].cv_s3_url,
    });
  } catch (err) {
    res.status(500).json({ message: 'Lỗi tải file lên AWS S3', error: err.message });
  }
};

module.exports = { getMyProfile, updateMyProfile, uploadCV };