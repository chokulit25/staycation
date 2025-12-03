<?php
require 'php/config/database_mysql.php';

$db = new MySQLCLI();

echo "Checking for blocked_dates or similar tables:\n\n";

try {
    $result = $db->query('SHOW TABLES');

    echo "All tables in database:\n";
    foreach ($result as $table) {
        echo "  - " . $table[0] . "\n";
    }
} catch (Exception $e) {
    echo "Error: " . $e->getMessage() . "\n";
}
?>
