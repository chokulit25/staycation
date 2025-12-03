<?php
require_once __DIR__ . '/php/config/database_mysql.php';

try {
    $db = new MySQLCLI();

    echo "<h2>Checking Column Order</h2><pre>";

    // Get actual column order from database
    $result = $db->query("SHOW COLUMNS FROM havens");

    echo "Actual database column order:\n";
    echo "=============================\n";
    $actualColumns = [];
    foreach ($result as $row) {
        $actualColumns[] = $row[0];
        echo $row[0] . "\n";
    }

    echo "\n\nHardcoded in database_mysql.php:\n";
    echo "=================================\n";
    $hardcoded = ['id', 'name', 'tower', 'floor', 'view_type', 'weekday_rate_6h', 'weekday_rate_10h', 'weekday_rate_21h', 'weekend_rate_21h', 'amenities', 'status', 'images', 'video_url', 'color', 'checkin_6h', 'checkin_10h', 'checkin_21h', 'created_at', 'updated_at'];
    foreach ($hardcoded as $col) {
        echo $col . "\n";
    }

    echo "\n\nSample data from first haven:\n";
    echo "=============================\n";
    $havens = $db->queryWithColumns("SELECT * FROM havens LIMIT 1");
    if (!empty($havens)) {
        foreach ($havens[0] as $key => $value) {
            echo "$key: " . (strlen($value) > 50 ? substr($value, 0, 50) . '...' : $value) . "\n";
        }
    }

    echo "</pre>";
} catch (Exception $e) {
    echo "Error: " . $e->getMessage();
}
?>
