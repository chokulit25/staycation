<?php
header('Content-Type: application/json');
require_once 'php/api/havens.php';

$havensAPI = new HavensAPI();
$result = $havensAPI->getAllHavens(false, null);

// Find haven67
foreach ($result['havens'] as $haven) {
    if ($haven['name'] === 'haven67') {
        echo "=== HAVEN67 DATA FROM API ===\n";
        echo "ID: " . $haven['id'] . "\n";
        echo "Name: " . $haven['name'] . "\n";
        echo "Owner ID: " . ($haven['owner_id'] ?? 'NOT SET') . "\n";
        echo "Owner Name: " . ($haven['owner_name'] ?? 'NOT SET') . "\n";
        echo "\n=== FULL DATA ===\n";
        print_r($haven);
        break;
    }
}
?>
