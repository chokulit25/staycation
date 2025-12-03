<?php
// Simple script to add needs_cleaning column
require_once __DIR__ . '/../php/config/database_mysql.php';

header('Content-Type: application/json');

try {
    $db = new MySQLCLI();

    // Add needs_cleaning column
    $alterQuery = "ALTER TABLE havens ADD COLUMN needs_cleaning TINYINT(1) DEFAULT 0";
    $db->execute($alterQuery, []);

    echo json_encode([
        'success' => true,
        'message' => 'Column needs_cleaning added successfully!'
    ]);

} catch (Exception $e) {
    if (strpos($e->getMessage(), 'Duplicate column') !== false ||
        strpos($e->getMessage(), 'duplicate column') !== false) {
        echo json_encode([
            'success' => true,
            'message' => 'Column already exists - everything is OK!'
        ]);
    } else {
        echo json_encode([
            'success' => false,
            'message' => 'Error: ' . $e->getMessage()
        ]);
    }
}
?>
