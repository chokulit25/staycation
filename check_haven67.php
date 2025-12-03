<?php
require_once 'php/config/database_mysql.php';
$db = new MySQLCLI();

echo "=== CHECKING HAVEN67 DATA ===\n\n";

$result = $db->queryWithColumns('SELECT id, name, owner_id, owner_name FROM havens WHERE name = ?', ['haven67']);

if (!empty($result)) {
    foreach($result as $haven) {
        echo "ID: " . $haven['id'] . "\n";
        echo "Name: " . $haven['name'] . "\n";
        echo "Owner ID: " . ($haven['owner_id'] ?? 'NULL') . "\n";
        echo "Owner Name: " . ($haven['owner_name'] ?? 'NULL') . "\n";
    }
} else {
    echo "Haven67 not found!\n";
}
?>
