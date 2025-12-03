<?php
require_once 'php/config/database_mysql.php';
$db = new MySQLCLI();

echo "=== REMOVING owner_id COLUMN ===\n\n";

try {
    // Remove the owner_id column
    $db->execute("ALTER TABLE havens DROP COLUMN owner_id");
    echo "✅ Removed owner_id column from havens table\n";
    echo "\n⚠️  NOTE: The data is still corrupted and needs to be restored from backup.\n";
    echo "   The columns were shifted when owner_id was added.\n";
} catch (Exception $e) {
    echo "❌ Error: " . $e->getMessage() . "\n";
}
?>
