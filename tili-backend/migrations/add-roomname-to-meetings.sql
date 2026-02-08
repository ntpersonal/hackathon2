-- Add roomName column to meetings table
ALTER TABLE meetings 
ADD COLUMN roomName VARCHAR(255) NULL UNIQUE 
COMMENT 'Unique room name for Jitsi Meet video conferencing';

-- Add index for faster lookups
CREATE INDEX idx_meetings_roomName ON meetings(roomName);

-- Update existing meetings with unique room names (if any exist)
-- This generates a unique roomName for existing meetings
UPDATE meetings 
SET roomName = CONCAT('meeting-', UNIX_TIMESTAMP(NOW()), '-', SUBSTRING(MD5(RAND()), 1, 8))
WHERE roomName IS NULL;
