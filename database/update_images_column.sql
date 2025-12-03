-- Database update to fix image storage limitation
-- The current 'text' column can only store 64KB, but base64 images need much more space

-- Change images column from TEXT to LONGTEXT to support large base64 images
ALTER TABLE `havens` MODIFY COLUMN `images` LONGTEXT;

-- Verify the change
DESCRIBE `havens`;