<?php
require_once 'php/config/database_mysql.php';
$db = new MySQLCLI();

// Add owner_id column to havens table if it doesn't exist
try {
    $db->execute("ALTER TABLE havens ADD COLUMN owner_id INT NULL AFTER id");
    echo "✅ Added owner_id column to havens table\n";
} catch (Exception $e) {
    echo "ℹ️ owner_id column might already exist: " . $e->getMessage() . "\n";
}

// Check the column
$result = $db->queryWithColumns("DESCRIBE havens");
echo "\nHavens table structure:\n";
foreach ($result as $col) {
    echo $col['Field'] . " - " . $col['Type'] . "\n";
}
?>
