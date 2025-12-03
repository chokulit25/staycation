-- Add monthly targets table
CREATE TABLE `monthly_targets` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `year` int(4) NOT NULL,
  `month` int(2) NOT NULL,
  `target_amount` decimal(10,2) NOT NULL,
  `created_by` int(11) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `year_month` (`year`, `month`),
  KEY `created_by` (`created_by`),
  FOREIGN KEY (`created_by`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Insert default target for current month
INSERT INTO `monthly_targets` (`year`, `month`, `target_amount`, `created_by`)
VALUES (YEAR(CURDATE()), MONTH(CURDATE()), 125000.00, 1)
ON DUPLICATE KEY UPDATE target_amount = 125000.00;