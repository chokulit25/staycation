<?php
require_once 'php/config/database_mysql.php';
$db = new MySQLCLI();

echo "=== RAW HAVEN67 DATA ===\n\n";

$result = $db->query('SELECT id, name, status, owner_id, owner_name, images, video_url FROM havens WHERE name = "haven67"');

foreach($result as $row) {
    print_r($row);
}
?>
