<?php
header('Content-Type: text/plain');

require_once 'php/config/database_mysql.php';

$db = new MySQLCLI();

echo "=== FIXING IMAGES COLUMN TYPE ===\n\n";

try {
    // Check current column type
    echo "1. Checking current column type...\n";
    $result = $db->queryWithColumns("SHOW COLUMNS FROM havens LIKE 'images'");

    if (!empty($result)) {
        echo "Current type: " . $result[0]['Type'] . "\n";
        echo "Current null: " . $result[0]['Null'] . "\n\n";
    }

    // Change column to LONGTEXT (can store up to 4GB)
    echo "2. Changing column type to LONGTEXT...\n";
    $db->execute("ALTER TABLE havens MODIFY COLUMN images LONGTEXT");
    echo "✅ Column type changed successfully!\n\n";

    // Verify the change
    echo "3. Verifying new column type...\n";
    $result = $db->queryWithColumns("SHOW COLUMNS FROM havens LIKE 'images'");

    if (!empty($result)) {
        echo "New type: " . $result[0]['Type'] . "\n";
        echo "✅ Column is now LONGTEXT!\n\n";
    }

    echo "=== FIX COMPLETE ===\n";
    echo "Now try uploading images again!\n";

} catch (Exception $e) {
    echo "❌ Error: " . $e->getMessage() . "\n";
}
?>
