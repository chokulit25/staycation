<?php
require_once 'php/config/database_mysql.php';
$db = new MySQLCLI();
$result = $db->execute('DESCRIBE bookings', []);
foreach ($result as $row) {
    echo $row['Field'] . ' - ' . $row['Type'] . "\n";
}
?>
