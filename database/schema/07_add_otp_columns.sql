-- Migration: Add OTP and password recovery columns to users table
-- File: 07_add_otp_columns.sql

ALTER TABLE users ADD COLUMN IF NOT EXISTS reset_otp TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS otp_expires_at TIMESTAMPTZ;
ALTER TABLE users ADD COLUMN IF NOT EXISTS otp_attempts INTEGER NOT NULL DEFAULT 0;
ALTER TABLE users ADD COLUMN IF NOT EXISTS last_otp_requested_at TIMESTAMPTZ;
