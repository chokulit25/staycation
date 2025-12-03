<?php
error_reporting(E_ALL);
ini_set('display_errors', 1);

require_once __DIR__ . '/php/config/database_mysql.php';

try {
    $db = new MySQLCLI();

    echo "<h2>Testing Havens Table</h2>";

    // Test 1: Check if needs_cleaning column exists
    echo "<h3>Test 1: Check table structure</h3>";
    $descQuery = "DESCRIBE havens";
    $columns = $db->query($descQuery);
    echo "<pre>";
    print_r($columns);
    echo "</pre>";

    // Test 2: Try to select havens
    echo "<h3>Test 2: Select all havens</h3>";
    $query = "SELECT id, name, tower, floor, view_type, color, needs_cleaning, status FROM havens WHERE status != 'deleted' ORDER BY tower, floor, name";
    $havens = $db->queryWithColumns($query);
    echo "<pre>";
    print_r($havens);
    echo "</pre>";

    // Test 3: Check if needs_cleaning column exists and add if not
    echo "<h3>Test 3: Add needs_cleaning column if missing</h3>";
    try {
        $alterQuery = "ALTER TABLE havens ADD COLUMN needs_cleaning TINYINT(1) DEFAULT 0";
        $db->execute($alterQuery, []);
        echo "✅ Column needs_cleaning added!<br>";
    } catch (Exception $e) {
        if (strpos($e->getMessage(), 'Duplicate column') !== false) {
            echo "ℹ️ Column needs_cleaning already exists<br>";
        } else {
            echo "⚠️ Error: " . $e->getMessage() . "<br>";
        }
    }

    // Test 4: Try API call
    echo "<h3>Test 4: Test getAllHavens API</h3>";
    require_once __DIR__ . '/php/api/csr.php';

} catch (Exception $e) {
    echo "<h3 style='color: red;'>ERROR</h3>";
    echo "<pre>" . $e->getMessage() . "</pre>";
    echo "<pre>" . $e->getTraceAsString() . "</pre>";
}
?>
