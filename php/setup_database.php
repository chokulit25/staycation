<?php
// Database setup script for system settings
require_once 'config/database.php';

try {
    $database = new Database();
    $conn = $database->getConnection();

    // Create system_settings table
    $sql = "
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
    ";

    $conn->exec($sql);
    echo "✅ System settings table created successfully!\n";

    // Insert default payment settings
    $insertSQL = "
    INSERT INTO system_settings (setting_key, setting_value, setting_type, description) VALUES
    ('payment_gcash_qr', '', 'text', 'GCash QR Code image data (base64)'),
    ('payment_bank_name', '', 'string', 'Bank name for bank transfers'),
    ('payment_bank_account_name', '', 'string', 'Account name for bank transfers'),
    ('payment_bank_account_number', '', 'string', 'Account number for bank transfers'),
    ('payment_bank_branch', '', 'string', 'Bank branch for bank transfers')
    ON DUPLICATE KEY UPDATE setting_key=setting_key;
    ";

    $conn->exec($insertSQL);
    echo "✅ Default payment settings inserted successfully!\n";

    // Check if the table was created and has data
    $checkSQL = "SELECT COUNT(*) as count FROM system_settings";
    $stmt = $conn->prepare($checkSQL);
    $stmt->execute();
    $result = $stmt->fetch();

    echo "📊 Total settings in database: " . $result['count'] . "\n";

    echo "\n🎉 Database setup completed successfully!";

} catch(PDOException $e) {
    echo "❌ Database setup error: " . $e->getMessage() . "\n";

    // If foreign key constraint fails, try creating without it
    if (strpos($e->getMessage(), 'foreign key constraint') !== false) {
        echo "🔄 Retrying without foreign key constraint...\n";

        try {
            $sqlNoFK = "
            CREATE TABLE IF NOT EXISTS system_settings (
                id INT AUTO_INCREMENT PRIMARY KEY,
                setting_key VARCHAR(100) NOT NULL UNIQUE,
                setting_value LONGTEXT NOT NULL,
                setting_type ENUM('string', 'json', 'text', 'number', 'boolean') DEFAULT 'string',
                description TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                updated_by INT
            );
            ";

            $conn->exec($sqlNoFK);
            echo "✅ System settings table created successfully (without foreign key)!\n";

            // Insert default settings
            $conn->exec($insertSQL);
            echo "✅ Default payment settings inserted successfully!\n";

        } catch(PDOException $e2) {
            echo "❌ Retry failed: " . $e2->getMessage() . "\n";
        }
    }
}
?>