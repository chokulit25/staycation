<?php
/**
 * Increase MySQL max_allowed_packet size for large image uploads
 */

require_once 'config/database_mysql.php';

try {
    $db = new MySQLCLI();

    echo "Current max_allowed_packet setting:\n";
    $result = $db->queryWithColumns("SHOW VARIABLES LIKE 'max_allowed_packet'");
    if (!empty($result)) {
        $currentSize = $result[0]['Value'];
        $currentMB = round($currentSize / 1024 / 1024, 2);
        echo "Current: {$currentSize} bytes ({$currentMB} MB)\n\n";
    }

    echo "Setting max_allowed_packet to 64MB...\n";

    // Set for current session
    $db->query("SET GLOBAL max_allowed_packet=67108864"); // 64MB

    echo "✅ Successfully set max_allowed_packet to 64MB\n\n";

    echo "Verifying new setting:\n";
    $result = $db->queryWithColumns("SHOW VARIABLES LIKE 'max_allowed_packet'");
    if (!empty($result)) {
        $newSize = $result[0]['Value'];
        $newMB = round($newSize / 1024 / 1024, 2);
        echo "New: {$newSize} bytes ({$newMB} MB)\n";
    }

    echo "\n✅ Configuration updated successfully!\n";
    echo "\nNote: You may need to restart MySQL/Apache for this to take full effect.\n";
    echo "Also, you can make this permanent by adding this to my.ini:\n";
    echo "[mysqld]\n";
    echo "max_allowed_packet=64M\n";

} catch (Exception $e) {
    echo "❌ Error: " . $e->getMessage() . "\n";
    exit(1);
}
