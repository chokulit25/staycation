-- SQL script to add partner-haven ownership mapping
-- This script updates the havens table to support partner ownership

-- The havens table already has owner_id and owner_name columns
-- We just need to ensure they are being used correctly for partners

-- Update existing havens to link with partner user ID if needed
-- Example: UPDATE havens SET owner_id = 9 WHERE id IN (6, 7);
-- Where 9 is the partner user ID from the users table

-- For reference, the havens table structure already includes:
-- owner_id int(11) DEFAULT NULL
-- owner_name varchar(255) DEFAULT NULL

-- To assign havens to a partner, use:
-- UPDATE havens SET owner_id = [partner_user_id], owner_name = '[partner_name]' WHERE id IN ([haven_ids]);

-- Example for partner with id 9 (partner@staycationhaven.com):
-- UPDATE havens SET owner_id = 9, owner_name = 'partner' WHERE id IN (6, 7);

-- Verify the assignment:
-- SELECT h.id, h.name, h.owner_id, h.owner_name, u.full_name, u.email
-- FROM havens h
-- LEFT JOIN users u ON h.owner_id = u.id
-- WHERE u.role = 'Partner';

-- Note: No new table is needed as the existing schema already supports
-- partner-haven mapping through the owner_id foreign key relationship.
