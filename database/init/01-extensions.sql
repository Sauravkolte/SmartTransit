-- ============================================
-- SmartTransit Database Initialization
-- ============================================
-- This script runs automatically when the
-- PostgreSQL container starts for the first time.
-- It creates extensions needed by the application.
-- ============================================

-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Enable pg_trgm for fuzzy text search
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- Grant privileges
GRANT ALL PRIVILEGES ON DATABASE smarttransit TO smarttransit;
