-- Kích hoạt extension pgvector cho tính năng tìm kiếm tương đồng
CREATE EXTENSION IF NOT EXISTS vector;

-- 1. Bảng người dùng (Sinh viên, Cựu sinh viên, Nhà tuyển dụng)
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    full_name VARCHAR(150) NOT NULL,
    role VARCHAR(20) CHECK (role IN ('student', 'alumni', 'employer')) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Bảng hồ sơ kỹ năng ứng viên
CREATE TABLE profiles (
    id SERIAL PRIMARY KEY,
    user_id INT UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    headline VARCHAR(255),
    skills_text TEXT,
    embedding vector(384),
    cv_s3_url TEXT,
    graduation_year INT
);

-- 3. Bảng tin tuyển dụng
CREATE TABLE jobs (
    id SERIAL PRIMARY KEY,
    employer_id INT REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    company_name VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    required_skills TEXT,
    embedding vector(384),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 4. Bảng ứng tuyển và chấm điểm khớp hồ sơ (Candidate Matching)
CREATE TABLE applications (
    id SERIAL PRIMARY KEY,
    job_id INT REFERENCES jobs(id) ON DELETE CASCADE,
    candidate_id INT REFERENCES users(id) ON DELETE CASCADE,
    match_score FLOAT,
    status VARCHAR(20) DEFAULT 'notified',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);