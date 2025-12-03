<?php
/**
 * Setup Script for Haven Features (Blocked Dates and Check-in Times)
 * Run this file once to create the necessary tables
 */

require_once __DIR__ . '/php/config/database_mysql.php';

try {
    $db = new MySQLCLI();

    echo "Setting up haven features...\n\n";

    // Create haven_blocked_dates table
    $blockedDatesQuery = "CREATE TABLE IF NOT EXISTS haven_blocked_dates (
        id INT AUTO_INCREMENT PRIMARY KEY,
        haven_id INT NOT NULL,
        start_date DATE NOT NULL,
        end_date DATE NOT NULL,
        reason VARCHAR(255) NULL,
        created_by INT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_haven_id (haven_id),
        INDEX idx_date_range (start_date, end_date),
        FOREIGN KEY (haven_id) REFERENCES havens(id) ON DELETE CASCADE,
        FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4";

    $db->execute($blockedDatesQuery, []);
    echo "✅ Haven blocked dates table created successfully!\n";

    // Add check-in time columns to havens table (one at a time for MySQL compatibility)
    $columns = [
        'checkin_6h' => "ALTER TABLE havens ADD COLUMN checkin_6h TIME DEFAULT '08:00:00'",
        'checkin_10h' => "ALTER TABLE havens ADD COLUMN checkin_10h TIME DEFAULT '08:00:00'",
        'checkin_21h' => "ALTER TABLE havens ADD COLUMN checkin_21h TIME DEFAULT '14:00:00'"
    ];

    foreach ($columns as $columnName => $query) {
        try {
            $db->execute($query, []);
            echo "✅ Column {$columnName} added to havens table!\n";
        } catch (Exception $e) {
            // Column might already exist
            if (strpos($e->getMessage(), 'Duplicate column name') !== false ||
                strpos($e->getMessage(), 'duplicate column name') !== false) {
                echo "ℹ️  Column {$columnName} already exists in havens table.\n";
            } else {
                echo "⚠️  Error adding column {$columnName}: " . $e->getMessage() . "\n";
            }
        }
    }

    echo "\n✅ All haven features setup completed successfully!\n";
    echo "\nYou can now use:\n";
    echo "- Check-in time settings for different booking durations\n";
    echo "- Date blocking/unblocking functionality\n";
    echo "- These features will reflect in the booking calendar\n";

} catch (Exception $e) {
    echo "❌ Error during setup: " . $e->getMessage() . "\n";
    error_log("Haven features setup error: " . $e->getMessage());
}
?>
