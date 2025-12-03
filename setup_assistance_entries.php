<?php
/**
 * Setup Script for Assistance Entries Table
 * Run this file once to create the assistance_entries table
 */

require_once __DIR__ . '/php/config/database_mysql.php';

try {
    $db = new Database();

    // Create assistance_entries table
    $query = "CREATE TABLE IF NOT EXISTS assistance_entries (
        id INT AUTO_INCREMENT PRIMARY KEY,
        entry_id VARCHAR(50) UNIQUE NOT NULL,
        user_id INT NOT NULL,
        start_time TIME NOT NULL,
        end_time TIME NOT NULL,
        total_hours VARCHAR(20),
        guest_events TEXT NOT NULL,
        notes TEXT,
        entry_date DATE NOT NULL,
        status VARCHAR(20) DEFAULT 'active',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_entry_date (entry_date),
        INDEX idx_user_id (user_id),
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4";

    $db->execute($query, []);

    echo "✅ Assistance entries table created successfully!\n";
    echo "\nYou can now use the guest assistance feature.\n";

} catch (Exception $e) {
    echo "❌ Error creating table: " . $e->getMessage() . "\n";
}
?>
