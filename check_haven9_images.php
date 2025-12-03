<?php
require 'php/config/database_mysql.php';

$db = new MySQLCLI();
$result = $db->queryWithColumns('SELECT id, name, images FROM havens WHERE id = 9');

echo "Haven 9: " . $result[0]['name'] . "\n";
echo "Images field length: " . strlen($result[0]['images']) . " characters\n\n";

$images = json_decode($result[0]['images'], true);
if (json_last_error() !== JSON_ERROR_NONE) {
    echo "JSON Error: " . json_last_error_msg() . "\n";
    exit;
}

echo "Number of images: " . count($images) . "\n\n";

if (count($images) > 0) {
    foreach ($images as $idx => $img) {
        echo "Image " . ($idx+1) . ":\n";
        echo "  - ID: " . $img['id'] . "\n";
        echo "  - Name: " . $img['name'] . "\n";
        echo "  - Data length: " . strlen($img['data']) . " characters\n";
        echo "  - Data preview: " . substr($img['data'], 0, 50) . "...\n\n";
    }
}
?>
