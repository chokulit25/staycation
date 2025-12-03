<?php
header('Content-Type: text/plain');

require_once 'php/config/database_mysql.php';

$db = new MySQLCLI();

echo "=== CLEARING CORRUPTED IMAGES FROM HAVEN 9 (V2) ===\n\n";

try {
    // Clear the corrupted images data with empty JSON array
    echo "1. Setting images to empty JSON array for Haven 9...\n";
    $db->execute("UPDATE havens SET images = '[]' WHERE id = 9");
    echo "✅ Images field set to empty array!\n\n";

    // Verify
    echo "2. Verifying...\n";
    $result = $db->queryWithColumns("SELECT id, name, images, LENGTH(images) as img_len FROM havens WHERE id = 9");

    if (!empty($result)) {
        echo "Haven ID: " . $result[0]['id'] . "\n";
        echo "Haven Name: " . $result[0]['name'] . "\n";
        echo "Images value: " . $result[0]['images'] . "\n";
        echo "Images length: " . $result[0]['img_len'] . " characters\n\n";
    }

    echo "=== CLEANUP COMPLETE ===\n";
    echo "Haven 9 images field is now empty JSON array [].\n";
    echo "You can now upload fresh images!\n";

} catch (Exception $e) {
    echo "❌ Error: " . $e->getMessage() . "\n";
}
?>
