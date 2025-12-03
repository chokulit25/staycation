-- Add payment_proof column to bookings table
-- Run this in phpMyAdmin after selecting the staycation_haven database

-- Add payment_proof column to store base64 encoded images
ALTER TABLE `bookings` ADD COLUMN `payment_proof` LONGTEXT NULL AFTER `special_requests`;

-- Update existing status values to pending_verification for consistency
UPDATE `bookings` SET `status` = 'pending_verification' WHERE `status` = 'pending';

-- Update status enum to include pending_verification
ALTER TABLE `bookings` MODIFY COLUMN `status` ENUM('pending', 'pending_verification', 'approved', 'rejected', 'confirmed', 'checked_in', 'checked_out', 'cancelled') DEFAULT 'pending';