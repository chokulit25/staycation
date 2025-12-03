<?php
require_once 'php/config/database_mysql.php';
$db = new MySQLCLI();

echo "=== ADDING OWNER COLUMNS TO HAVENS TABLE ===\n\n";

try {
    // Add owner_id column (foreign key to staff table for partners)
    $db->execute("ALTER TABLE havens ADD COLUMN owner_id INT(11) NULL AFTER status");
    echo "✅ Added owner_id column\n";

    // Add owner_name column for display purposes
    $db->execute("ALTER TABLE havens ADD COLUMN owner_name VARCHAR(255) NULL AFTER owner_id");
    echo "✅ Added owner_name column\n";

    echo "\n=== SUCCESS ===\n";
    echo "Columns added successfully!\n";
    echo "- owner_id: INT(11) NULL - stores partner's staff ID\n";
    echo "- owner_name: VARCHAR(255) NULL - stores partner's name for display\n";

} catch (Exception $e) {
    echo "❌ Error: " . $e->getMessage() . "\n";
}
?>
