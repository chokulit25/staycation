-- Add missing users for cleaner and guest assistance roles
-- Run this in phpMyAdmin after selecting the staycation_haven database

-- Insert missing users (if they don't exist)
INSERT IGNORE INTO `users` (`id`, `full_name`, `role`, `created_at`) VALUES
(3, 'Maria Santos', 'cleaner', NOW()),
(4, 'Guest Support', 'guest_assistance', NOW());

-- Update existing users if they exist but have incorrect data
UPDATE `users` SET `full_name` = 'Maria Santos', `role` = 'cleaner' WHERE `id` = 3;
UPDATE `users` SET `full_name` = 'Guest Support', `role` = 'guest_assistance' WHERE `id` = 4;