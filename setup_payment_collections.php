

<?php
/**
 * Setup Script for Payment Collections Table
 * Run this file once to create the payment_collections table
 */

require_once __DIR__ . '/php/config/database_mysql.php';

try {
    $db = new Database();

    // Create payment_collections table
    $query = "CREATE TABLE IF NOT EXISTS payment_collections (
        id INT AUTO_INCREMENT PRIMARY KEY,
        collection_id VARCHAR(50) UNIQUE NOT NULL,
        booking_id VARCHAR(50) NULL,
        guest_name VARCHAR(255) NOT NULL,
        amount DECIMAL(10,2) NOT NULL,
        payment_mode VARCHAR(50) NOT NULL,
        payment_time VARCHAR(20) NOT NULL,
        payment_date DATE NOT NULL,
        photo_path VARCHAR(255) NULL,
        notes TEXT NULL,
        collected_by INT NULL,
        status VARCHAR(20) DEFAULT 'pending',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_payment_date (payment_date),
        INDEX idx_collected_by (collected_by),
        INDEX idx_status (status),
        FOREIGN KEY (collected_by) REFERENCES users(id) ON DELETE SET NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4";

    $db->execute($query, []);

    echo "✅ Payment collections table created successfully!\n";
    echo "\nYou can now use the payment collection feature in Guest Assistance portal.\n";

} catch (Exception $e) {
    echo "❌ Error creating table: " . $e->getMessage() . "\n";
}
?>
