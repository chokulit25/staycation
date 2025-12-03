-- Payment Collections Table for Guest Assistance
CREATE TABLE IF NOT EXISTS `payment_collections` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `collection_id` varchar(20) NOT NULL,
  `booking_id` varchar(20) DEFAULT NULL,
  `guest_name` varchar(255) NOT NULL,
  `amount` decimal(10,2) NOT NULL,
  `payment_mode` varchar(50) NOT NULL,
  `payment_time` time NOT NULL,
  `payment_date` date NOT NULL,
  `photo_path` varchar(255) DEFAULT NULL,
  `notes` text,
  `collected_by` int(11) NOT NULL,
  `status` enum('pending','verified','rejected') DEFAULT 'pending',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `collection_id` (`collection_id`),
  KEY `booking_id` (`booking_id`),
  KEY `collected_by` (`collected_by`),
  KEY `payment_date` (`payment_date`),
  KEY `status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
