-- Complete Database Setup for StaycationHaven
-- Run this ENTIRE script in phpMyAdmin after selecting the staycation_haven database

-- Create database if it doesn't exist
CREATE DATABASE IF NOT EXISTS `staycation_haven` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `staycation_haven`;

-- Create users table first (referenced by other tables)
CREATE TABLE IF NOT EXISTS `users` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `email` varchar(255) NOT NULL,
  `password` varchar(255) NOT NULL,
  `full_name` varchar(255) NOT NULL,
  `phone` varchar(20) DEFAULT NULL,
  `role` enum('owner','csr','cleaner','guest_assistance','guest') DEFAULT 'guest',
  `status` enum('active','inactive','suspended') DEFAULT 'active',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Create havens table
CREATE TABLE IF NOT EXISTS `havens` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `name` varchar(100) NOT NULL,
  `tower` varchar(50) NOT NULL,
  `floor` int(11) NOT NULL,
  `view_type` varchar(50) DEFAULT 'Standard View',
  `weekday_rate_6h` decimal(10,2) NOT NULL DEFAULT 0.00,
  `weekday_rate_10h` decimal(10,2) NOT NULL DEFAULT 0.00,
  `weekday_rate_21h` decimal(10,2) NOT NULL DEFAULT 0.00,
  `weekend_rate_21h` decimal(10,2) NOT NULL DEFAULT 0.00,
  `amenities` text,
  `status` enum('available','occupied','maintenance','out_of_service') DEFAULT 'available',
  `images` longtext,
  `video_url` varchar(500) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Create bookings table with payment_proof column
CREATE TABLE IF NOT EXISTS `bookings` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `booking_id` varchar(20) NOT NULL,
  `user_id` int(11) DEFAULT 1,
  `haven_id` int(11) NOT NULL,
  `guest_name` varchar(255) NOT NULL,
  `guest_email` varchar(255) NOT NULL,
  `guest_phone` varchar(20) NOT NULL,
  `check_in_date` date NOT NULL,
  `check_in_time` time NOT NULL DEFAULT '14:00:00',
  `check_out_date` date NOT NULL,
  `check_out_time` time NOT NULL DEFAULT '12:00:00',
  `duration_type` enum('6h','10h','21h') NOT NULL DEFAULT '21h',
  `guest_count` int(11) NOT NULL DEFAULT 1,
  `base_amount` decimal(10,2) NOT NULL DEFAULT 0.00,
  `extra_guest_fee` decimal(10,2) NOT NULL DEFAULT 0.00,
  `security_deposit` decimal(10,2) NOT NULL DEFAULT 0.00,
  `total_amount` decimal(10,2) NOT NULL DEFAULT 0.00,
  `downpayment` decimal(10,2) NOT NULL DEFAULT 0.00,
  `remaining_balance` decimal(10,2) NOT NULL DEFAULT 0.00,
  `special_requests` text,
  `payment_proof` longtext,
  `status` enum('pending','pending_verification','approved','rejected','confirmed','checked_in','checked_out','cancelled') DEFAULT 'pending_verification',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `booking_id` (`booking_id`),
  KEY `user_id` (`user_id`),
  KEY `haven_id` (`haven_id`),
  KEY `status` (`status`),
  KEY `check_in_date` (`check_in_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Create activity_logs table
CREATE TABLE IF NOT EXISTS `activity_logs` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `user_id` int(11) NOT NULL,
  `action_type` enum('booking_update','payment_verification','user_management','cleaning_task','guest_assistance','inventory_update','login','logout') NOT NULL,
  `action_description` text NOT NULL,
  `target_type` enum('booking','payment','user','task','ticket','inventory','system') DEFAULT NULL,
  `target_id` varchar(50) DEFAULT NULL,
  `old_value` text DEFAULT NULL,
  `new_value` text DEFAULT NULL,
  `ip_address` varchar(45) DEFAULT NULL,
  `user_agent` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `user_id` (`user_id`),
  KEY `action_type` (`action_type`),
  KEY `created_at` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Add foreign key constraints
ALTER TABLE `bookings`
  ADD CONSTRAINT `bookings_user_id` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `bookings_haven_id` FOREIGN KEY (`haven_id`) REFERENCES `havens` (`id`) ON DELETE CASCADE;

ALTER TABLE `activity_logs`
  ADD CONSTRAINT `activity_logs_user_id` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

-- Insert default users
INSERT IGNORE INTO `users` (`id`, `email`, `password`, `full_name`, `phone`, `role`, `status`) VALUES
(1, 'admin@staycationhaven.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'System Administrator', '+63-912-345-6789', 'owner', 'active'),
(2, 'csr@staycationhaven.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'CSR Team Lead', '+63-912-345-6790', 'csr', 'active'),
(3, 'cleaner@staycationhaven.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Maria Santos', '+63-912-345-6791', 'cleaner', 'active'),
(4, 'assistance@staycationhaven.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Guest Support', '+63-912-345-6792', 'guest_assistance', 'active');

-- Insert sample havens
INSERT IGNORE INTO `havens` (`id`, `name`, `tower`, `floor`, `view_type`, `weekday_rate_6h`, `weekday_rate_10h`, `weekday_rate_21h`, `weekend_rate_21h`, `amenities`, `status`) VALUES
(1, 'Haven 1', 'Tower A', 5, 'City View', 1200.00, 1800.00, 2500.00, 3000.00, 'WiFi,Netflix,PS4,Glow Bed', 'available'),
(2, 'Haven 2', 'Tower A', 8, 'City View', 1200.00, 1800.00, 2500.00, 3000.00, 'WiFi,Netflix,PS4,Glow Bed', 'available'),
(3, 'Haven 3', 'Tower B', 12, 'Pool View', 1400.00, 2000.00, 2800.00, 3300.00, 'WiFi,Netflix,PS4,Glow Bed,Pool View', 'available'),
(4, 'Haven 4', 'Tower B', 15, 'Pool View', 1400.00, 2000.00, 2800.00, 3300.00, 'WiFi,Netflix,PS4,Glow Bed,Pool View', 'available'),
(5, 'Haven 5', 'Tower C', 20, 'Premium View', 1600.00, 2200.00, 3000.00, 3500.00, 'WiFi,Netflix,PS4,Glow Bed,Premium View', 'available'),
(7, 'Haven 7', 'Tower D', 25, 'Skyline View', 1800.00, 2400.00, 3200.00, 3800.00, 'WiFi,Netflix,PS4,Glow Bed,Skyline View', 'available'),
(8, 'Haven 8', 'Tower D', 28, 'Skyline View', 1800.00, 2400.00, 3200.00, 3800.00, 'WiFi,Netflix,PS4,Glow Bed,Skyline View', 'available'),
(9, 'Haven 9', 'Tower E', 30, 'Penthouse View', 2000.00, 2600.00, 3500.00, 4000.00, 'WiFi,Netflix,PS4,Glow Bed,Penthouse View', 'available');

-- Insert sample activity logs
INSERT IGNORE INTO `activity_logs` (`user_id`, `action_type`, `action_description`, `target_type`, `target_id`, `ip_address`, `created_at`) VALUES
(1, 'login', 'System Administrator logged in', 'system', 'login', '127.0.0.1', NOW()),
(2, 'login', 'CSR Team Lead logged in', 'system', 'login', '127.0.0.1', DATE_SUB(NOW(), INTERVAL 1 HOUR)),
(2, 'booking_update', 'CSR Team Lead approved booking BK001', 'booking', 'BK001', '127.0.0.1', DATE_SUB(NOW(), INTERVAL 30 MINUTE)),
(2, 'payment_verification', 'CSR Team Lead verified payment for booking BK001', 'payment', '1', '127.0.0.1', DATE_SUB(NOW(), INTERVAL 15 MINUTE)),
(1, 'user_management', 'System Administrator created new user account', 'user', '5', '127.0.0.1', DATE_SUB(NOW(), INTERVAL 2 HOUR));