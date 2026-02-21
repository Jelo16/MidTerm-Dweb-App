-- AcadEase - Complete Database Schema
-- PostgreSQL DDL for all application tables

-- ==================== USERS TABLE ====================
CREATE TABLE IF NOT EXISTS users (
    id VARCHAR PRIMARY KEY,
    email VARCHAR NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    first_name VARCHAR NOT NULL,
    last_name VARCHAR NOT NULL,
    profile_image_url TEXT,
    reset_token VARCHAR,
    reset_expires TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- ==================== SESSIONS TABLE ====================
CREATE TABLE IF NOT EXISTS "session" (
    sid VARCHAR NOT NULL PRIMARY KEY,
    sess JSON NOT NULL,
    expire TIMESTAMP(6) NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_session_expire ON "session" (expire);

-- ==================== CANVAS SETTINGS TABLE ====================
CREATE TABLE IF NOT EXISTS canvas_settings (
    id SERIAL PRIMARY KEY,
    user_id VARCHAR NOT NULL UNIQUE,
    canvas_domain TEXT NOT NULL,
    canvas_api_token TEXT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- ==================== USER STATS TABLE ====================
CREATE TABLE IF NOT EXISTS user_stats (
    id SERIAL PRIMARY KEY,
    user_id VARCHAR NOT NULL UNIQUE,
    xp INTEGER NOT NULL DEFAULT 0,
    level INTEGER NOT NULL DEFAULT 1,
    streak_days INTEGER NOT NULL DEFAULT 0,
    last_study_date TIMESTAMP
);

-- ==================== SUBJECTS TABLE ====================
CREATE TABLE IF NOT EXISTS subjects (
    id SERIAL PRIMARY KEY,
    user_id VARCHAR NOT NULL,
    name TEXT NOT NULL,
    color TEXT NOT NULL,
    semester TEXT,
    canvas_url TEXT,
    canvas_course_id INTEGER,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- ==================== FILES TABLE ====================
CREATE TABLE IF NOT EXISTS files (
    id SERIAL PRIMARY KEY,
    user_id VARCHAR NOT NULL,
    subject_id INTEGER REFERENCES subjects(id),
    name TEXT NOT NULL,
    url TEXT NOT NULL,
    file_type TEXT NOT NULL,
    size INTEGER NOT NULL,
    uploaded_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- ==================== ASSIGNMENTS TABLE ====================
CREATE TABLE IF NOT EXISTS assignments (
    id SERIAL PRIMARY KEY,
    user_id VARCHAR NOT NULL,
    subject_id INTEGER REFERENCES subjects(id),
    title TEXT NOT NULL,
    content TEXT,
    feedback JSONB,
    grade TEXT,
    status TEXT NOT NULL DEFAULT 'pending',
    due_date TIMESTAMP,
    canvas_assignment_id INTEGER,
    canvas_course_id INTEGER,
    canvas_submitted BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- ==================== EXAMS TABLE ====================
CREATE TABLE IF NOT EXISTS exams (
    id SERIAL PRIMARY KEY,
    user_id VARCHAR NOT NULL,
    subject_id INTEGER REFERENCES subjects(id),
    title TEXT NOT NULL,
    questions JSONB,
    user_answers JSONB,
    score INTEGER,
    total_questions INTEGER,
    status TEXT NOT NULL DEFAULT 'generated',
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- ==================== STUDY SCHEDULES TABLE ====================
CREATE TABLE IF NOT EXISTS study_schedules (
    id SERIAL PRIMARY KEY,
    user_id VARCHAR NOT NULL,
    subject_id INTEGER REFERENCES subjects(id),
    title TEXT NOT NULL,
    start_time TIMESTAMP NOT NULL,
    end_time TIMESTAMP NOT NULL,
    type TEXT NOT NULL,
    is_completed BOOLEAN NOT NULL DEFAULT FALSE
);

-- ==================== ACHIEVEMENTS TABLE ====================
CREATE TABLE IF NOT EXISTS achievements (
    id SERIAL PRIMARY KEY,
    user_id VARCHAR NOT NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    badge_icon TEXT NOT NULL,
    unlocked_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- ==================== CHAT ROOMS TABLE ====================
CREATE TABLE IF NOT EXISTS chat_rooms (
    id SERIAL PRIMARY KEY,
    name TEXT,
    type TEXT NOT NULL,
    created_by VARCHAR NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- ==================== CHAT PARTICIPANTS TABLE ====================
CREATE TABLE IF NOT EXISTS chat_participants (
    id SERIAL PRIMARY KEY,
    room_id INTEGER NOT NULL REFERENCES chat_rooms(id) ON DELETE CASCADE,
    user_id VARCHAR NOT NULL,
    joined_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- ==================== CHAT MESSAGES TABLE ====================
CREATE TABLE IF NOT EXISTS chat_messages (
    id SERIAL PRIMARY KEY,
    room_id INTEGER NOT NULL REFERENCES chat_rooms(id) ON DELETE CASCADE,
    sender_id VARCHAR NOT NULL,
    content TEXT,
    file_name TEXT,
    file_url TEXT,
    file_type TEXT,
    file_size INTEGER,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
