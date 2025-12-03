<?php
header('Content-Type: text/plain');

require_once 'php/config/database_mysql.php';

$db = new MySQLCLI();

echo "=== CLEARING CORRUPTED IMAGES FROM HAVEN 9 ===\n\n";

try {
    // Clear the corrupted images data
    echo "1. Clearing images field for Haven 9...\n";
    $db->execute("UPDATE havens SET images = NULL WHERE id = 9");
    echo "✅ Images field cleared!\n\n";

    // Verify
    echo "2. Verifying...\n";
    $result = $db->queryWithColumns("SELECT id, name, images FROM havens WHERE id = 9");

    if (!empty($result)) {
        echo "Haven ID: " . $result[0]['id'] . "\n";
        echo "Haven Name: " . $result[0]['name'] . "\n";
        echo "Images: " . ($result[0]['images'] ? 'HAS DATA' : 'NULL/EMPTY') . "\n\n";
    }

    echo "=== CLEANUP COMPLETE ===\n";
    echo "Now you can upload fresh images to Haven 9!\n";
    echo "The old corrupted data has been removed.\n";

} catch (Exception $e) {
    echo "❌ Error: " . $e->getMessage() . "\n";
}
?>
