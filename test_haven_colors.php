<?php
/**
 * Test script to verify haven colors are in database
 */

require_once __DIR__ . '/php/config/database_mysql.php';

try {
    $db = new MySQLCLI();

    echo "<h2>Testing Haven Colors</h2>";
    echo "<pre>";

    // Check if color column exists
    $columns = $db->queryWithColumns("SHOW COLUMNS FROM havens LIKE 'color'");

    if (empty($columns)) {
        echo "❌ COLOR COLUMN DOES NOT EXIST!\n\n";
        echo "Running setup now...\n";

        // Add color column
        $db->execute("ALTER TABLE havens ADD COLUMN color VARCHAR(7) DEFAULT '#6B7280'", []);
        echo "✅ Color column added!\n";
    } else {
        echo "✅ Color column exists\n\n";
    }

    // Fetch all havens with colors
    $havens = $db->queryWithColumns("SELECT id, name, color FROM havens ORDER BY name");

    echo "Havens with colors:\n";
    echo "==================\n";
    foreach ($havens as $haven) {
        echo "ID: {$haven['id']} | Name: {$haven['name']} | Color: " . ($haven['color'] ?? 'NULL') . "\n";
    }

    echo "\n\nFull SELECT * test:\n";
    echo "===================\n";
    $allData = $db->queryWithColumns("SELECT * FROM havens LIMIT 1");
    if (!empty($allData)) {
        echo "Columns returned: " . implode(', ', array_keys($allData[0])) . "\n";
        echo "Color value: " . ($allData[0]['color'] ?? 'NOT PRESENT') . "\n";
    }

    echo "</pre>";

} catch (Exception $e) {
    echo "❌ Error: " . $e->getMessage();
}
?>
