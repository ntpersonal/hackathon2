-- Add hostId column to meetings table
ALTER TABLE meetings 
ADD COLUMN hostId INT(11) NULL
COMMENT 'User designated as the meeting host/moderator';

-- Add foreign key constraint
ALTER TABLE meetings
ADD CONSTRAINT fk_meetings_host
FOREIGN KEY (hostId) REFERENCES users(id)
ON DELETE SET NULL;

-- Add index for faster lookups
CREATE INDEX idx_meetings_hostId ON meetings(hostId);

-- Set existing meetings' hostId to their creator
UPDATE meetings 
SET hostId = createdBy 
WHERE hostId IS NULL;

-- Verify the update
SELECT id, title, createdBy, hostId FROM meetings LIMIT 10;
