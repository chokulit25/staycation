<?php
require_once 'config/database_mysql.php';

$db = new MySQLCLI();

echo "Fixing corrupted image paths...\n\n";

// Fix Pool
$db->query("UPDATE photo_tour SET file_path = ? WHERE category = ? AND haven_id = 9",
    ['images/havens/haven_9_Pool_Black_and_Orange_Illustrative_Happy_Halloween_Instagram_Post_jpg_39.jpg', 'Pool']);
echo "✅ Fixed Pool\n";

// Fix Bedroom
$db->query("UPDATE photo_tour SET file_path = ? WHERE category = ? AND haven_id = 9",
    ['images/havens/haven_9_Bedroom_Black_and_Orange_Illustrative_Happy_Halloween_Instagram_Post_jpg_40.jpg', 'Bedroom']);
echo "✅ Fixed Bedroom\n";

// Fix Additional Photos
$db->query("UPDATE photo_tour SET file_path = ? WHERE category = ? AND haven_id = 9",
    ['images/havens/haven_9_Additional Photos_Black_and_Orange_Illustrative_Happy_Halloween_Instagram_Post_jpg_41.jpg', 'Additional Photos']);
echo "✅ Fixed Additional Photos\n";

echo "\n✅ All corrupted images fixed! Refresh your browser.\n";
?>
