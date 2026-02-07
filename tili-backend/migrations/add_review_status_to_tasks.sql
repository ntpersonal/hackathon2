-- Migration to add 'review' status to tasks table
-- This allows the workflow: not_started -> in_progress -> review -> completed

-- For MySQL/MariaDB
ALTER TABLE tasks 
MODIFY COLUMN status ENUM('not_started', 'in_progress', 'review', 'completed', 'blocked') 
DEFAULT 'not_started';

-- Note: This migration adds 'review' status between 'in_progress' and 'completed'
-- to support the scrumboard workflow where members submit tasks for review
-- before they can be marked as completed by the project manager
