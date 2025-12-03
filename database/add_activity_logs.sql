-- Add activity_logs table to existing StaycationHaven database
-- Run this in phpMyAdmin after selecting the staycation_haven database

-- Create activity_logs table
CREATE TABLE `activity_logs` (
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

-- Add foreign key constraint
ALTER TABLE `activity_logs`
  ADD CONSTRAINT `activity_logs_user_id` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

-- Insert some sample activity logs for testing
INSERT INTO `activity_logs` (`user_id`, `action_type`, `action_description`, `target_type`, `target_id`, `ip_address`, `created_at`) VALUES
(1, 'login', 'System Administrator logged in', 'system', 'login', '127.0.0.1', NOW()),
(2, 'login', 'CSR Team Lead logged in', 'system', 'login', '127.0.0.1', DATE_SUB(NOW(), INTERVAL 1 HOUR)),
(2, 'booking_update', 'CSR Team Lead approved booking BK001', 'booking', 'BK001', '127.0.0.1', DATE_SUB(NOW(), INTERVAL 30 MINUTE)),
(2, 'payment_verification', 'CSR Team Lead verified payment for booking BK001', 'payment', '1', '127.0.0.1', DATE_SUB(NOW(), INTERVAL 15 MINUTE)),
(1, 'user_management', 'System Administrator created new user account', 'user', '5', '127.0.0.1', DATE_SUB(NOW(), INTERVAL 2 HOUR));