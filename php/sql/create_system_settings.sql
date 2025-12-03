-- Create system_settings table for storing application settings
CREATE TABLE IF NOT EXISTS system_settings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    setting_key VARCHAR(100) NOT NULL UNIQUE,
    setting_value LONGTEXT NOT NULL,
    setting_type ENUM('string', 'json', 'text', 'number', 'boolean') DEFAULT 'string',
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    updated_by INT,
    FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL
);

-- Insert default payment settings
INSERT INTO system_settings (setting_key, setting_value, setting_type, description) VALUES
('payment_gcash_qr', '', 'text', 'GCash QR Code image data (base64)'),
('payment_bank_name', '', 'string', 'Bank name for bank transfers'),
('payment_bank_account_name', '', 'string', 'Account name for bank transfers'),
('payment_bank_account_number', '', 'string', 'Account number for bank transfers'),
('payment_bank_branch', '', 'string', 'Bank branch for bank transfers')
ON DUPLICATE KEY UPDATE setting_key=setting_key;