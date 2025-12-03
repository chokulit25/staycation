<?php
/**
 * Debug script to see exactly what the havens API returns
 */

require_once __DIR__ . '/php/config/database_mysql.php';

try {
    $db = new MySQLCLI();

    echo "<h2>Debug Haven API Response</h2>";
    echo "<pre>";

    // Test the exact query used by the API
    $query = "SELECT * FROM havens ORDER BY tower, floor, name LIMIT 1";

    echo "Query: $query\n\n";

    // Get raw data
    $rawResults = $db->query($query);
    echo "Raw results (array of arrays):\n";
    print_r($rawResults);

    echo "\n\n================================\n\n";

    // Get data with columns
    $havens = $db->queryWithColumns($query);

    echo "Results with columns mapped:\n";
    echo "============================\n";

    if (!empty($havens)) {
        $haven = $havens[0];

        echo "\nColumn mapping:\n";
        $index = 0;
        foreach ($haven as $key => $value) {
            $displayValue = strlen($value) > 60 ? substr($value, 0, 60) . '...' : $value;
            echo sprintf("%-20s => %s\n", $key, $displayValue);
            $index++;
        }

        echo "\n\nColor value: " . ($haven['color'] ?? 'MISSING') . "\n";
        echo "Updated_at value: " . ($haven['updated_at'] ?? 'MISSING') . "\n";
    }

    echo "</pre>";

} catch (Exception $e) {
    echo "<pre>Error: " . $e->getMessage() . "</pre>";
}
?>
