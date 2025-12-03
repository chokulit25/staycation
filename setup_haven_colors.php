<?php
/**
 * Setup Script for Haven Color Coding
 * Run this file once to add color column and set default colors
 */

require_once __DIR__ . '/php/config/database_mysql.php';

// Define color palette matching your reference
$havenColors = [
    'Haven 1' => '#9B87F5',  // Purple
    'Haven 2' => '#FEC868',  // Yellow
    'Haven 3' => '#1A1A1A',  // Black
    'Haven 4' => '#4ADE80',  // Green
    'Haven 5' => '#3B82F6',  // Blue
    'Haven 6' => '#92400E',  // Brown
    'Haven 7' => '#67E8F9',  // Cyan
    'Haven 8' => '#E879F9',  // Pink
    'Haven 9' => '#EF4444',  // Red
    'Haven 10' => '#F97316'  // Orange
];

try {
    $db = new MySQLCLI();

    echo "Setting up haven color coding...\n\n";

    // Add color column to havens table
    try {
        $db->execute("ALTER TABLE havens ADD COLUMN color VARCHAR(7) DEFAULT '#6B7280'", []);
        echo "✅ Color column added to havens table!\n";
    } catch (Exception $e) {
        if (strpos($e->getMessage(), 'Duplicate column name') !== false) {
            echo "ℹ️  Color column already exists in havens table.\n";
        } else {
            throw $e;
        }
    }

    // Assign colors to existing havens
    echo "\nAssigning colors to havens...\n";

    $havens = $db->queryWithColumns("SELECT id, name FROM havens ORDER BY name");

    foreach ($havens as $haven) {
        $color = isset($havenColors[$haven['name']]) ? $havenColors[$haven['name']] : '#6B7280';

        $db->execute("UPDATE havens SET color = ? WHERE id = ?", [$color, $haven['id']]);
        echo "✅ {$haven['name']}: {$color}\n";
    }

    echo "\n✅ Haven color coding setup completed successfully!\n";
    echo "\nColor Legend:\n";
    foreach ($havenColors as $name => $color) {
        echo "- {$name}: {$color}\n";
    }

} catch (Exception $e) {
    echo "❌ Error during setup: " . $e->getMessage() . "\n";
    error_log("Haven color setup error: " . $e->getMessage());
}
?>
