-- Add promo fields to havens table
-- Run this migration to enable the promotional pricing feature

ALTER TABLE havens
ADD COLUMN IF NOT EXISTS promo_active TINYINT(1) DEFAULT 0 COMMENT 'Is promo currently active? (0=no, 1=yes)',
ADD COLUMN IF NOT EXISTS promo_original_price DECIMAL(10,2) DEFAULT 2000.00 COMMENT 'Original price before discount',
ADD COLUMN IF NOT EXISTS promo_end_time DATETIME DEFAULT DATE_ADD(NOW(), INTERVAL 24 HOUR) COMMENT 'When the promo ends (for countdown timer)';

-- Update existing havens with default promo values
UPDATE havens
SET promo_active = 0,
    promo_original_price = 2000.00,
    promo_end_time = DATE_ADD(NOW(), INTERVAL 24 HOUR)
WHERE promo_active IS NULL;
