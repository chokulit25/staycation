<?php
/**
 * Setup Script for Haven Cleaning Status
 * Run this file once to add needs_cleaning column to havens table
 */

require_once __DIR__ . '/php/config/database_mysql.php';

try {
    $db = new MySQLCLI();

    echo "Setting up haven cleaning status...\n\n";

    // Add needs_cleaning column to havens table
    try {
        $query = "ALTER TABLE havens ADD COLUMN needs_cleaning TINYINT(1) DEFAULT 0";
        $db->execute($query, []);
        echo "✅ Column needs_cleaning added to havens table!\n";
    } catch (Exception $e) {
        // Column might already exist
        if (strpos($e->getMessage(), 'Duplicate column name') !== false ||
            strpos($e->getMessage(), 'duplicate column name') !== false) {
            echo "ℹ️  Column needs_cleaning already exists in havens table.\n";
        } else {
            echo "⚠️  Error adding column: " . $e->getMessage() . "\n";
        }
    }

    echo "\n✅ Haven cleaning status setup completed successfully!\n";
    echo "\nYou can now:\n";
    echo "- Mark havens for cleaning in CSR dashboard\n";
    echo "- Havens marked for cleaning will appear in the Cleaner dashboard\n";
    echo "- Track which havens need cleaning vs. clean havens\n";

} catch (Exception $e) {
    echo "❌ Error during setup: " . $e->getMessage() . "\n";
    error_log("Haven cleaning setup error: " . $e->getMessage());
}
?>
