<?php
header('Content-Type: text/plain');

require_once 'php/config/database_mysql.php';

$db = new MySQLCLI();

echo "=== DIRECT DATABASE CHECK FOR HAVEN 9 ===\n\n";

try {
    // Query the database directly
    $query = "SELECT id, name, tower, floor, LENGTH(images) as images_length,
              SUBSTRING(images, 1, 200) as images_preview
              FROM havens WHERE id = 9";

    $result = $db->queryWithColumns($query);

    if (empty($result)) {
        echo "❌ Haven 9 not found in database!\n";
    } else {
        $haven = $result[0];
        echo "✅ Haven found:\n";
        echo "ID: " . $haven['id'] . "\n";
        echo "Name: " . $haven['name'] . "\n";
        echo "Tower: " . $haven['tower'] . "\n";
        echo "Floor: " . $haven['floor'] . "\n\n";

        echo "=== IMAGES FIELD ===\n";
        echo "Images data length: " . $haven['images_length'] . " characters\n\n";
        echo "First 200 characters:\n";
        echo $haven['images_preview'] . "\n\n";

        // Try to decode the JSON
        $query2 = "SELECT images FROM havens WHERE id = 9";
        $result2 = $db->queryWithColumns($query2);
        $imagesJson = $result2[0]['images'];

        if (empty($imagesJson)) {
            echo "❌ Images field is EMPTY or NULL!\n";
        } else {
            $imagesArray = json_decode($imagesJson, true);
            if ($imagesArray === null) {
                echo "❌ Failed to decode JSON! Error: " . json_last_error_msg() . "\n";
            } else {
                echo "✅ JSON decoded successfully!\n";
                echo "Number of images: " . count($imagesArray) . "\n";
                if (count($imagesArray) > 0) {
                    echo "\nImage IDs:\n";
                    foreach ($imagesArray as $idx => $img) {
                        echo "  - Image " . ($idx + 1) . ": ID=" . $img['id'] . ", Name=" . $img['name'] . "\n";
                    }
                }
            }
        }
    }

} catch (Exception $e) {
    echo "❌ Error: " . $e->getMessage() . "\n";
}
?>
