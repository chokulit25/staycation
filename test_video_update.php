<?php
require_once 'php/config/database_mysql.php';

$db = new MySQLCLI();

// Test data similar to what's being sent
$testData = [
    'name' => 'Haven 9',
    'tower' => 'Tower A',
    'floor' => 1,
    'view_type' => 'Garden View',
    'weekday_rate_6h' => 999.00,
    'weekday_rate_10h' => 1599.00,
    'weekday_rate_21h' => 1799.00,
    'weekend_rate_21h' => 1999.00,
    'amenities' => '[]',
    'images' => '[]',
    'video_url' => 'https://www.youtube.com/watch?v=TjNV_pt5vqc',
    'status' => 'available',
    'color' => '#6B7280',
    'id' => 9
];

echo "Testing UPDATE query with video URL...\n\n";

$query = "UPDATE havens SET
            name = ?,
            tower = ?,
            floor = ?,
            view_type = ?,
            weekday_rate_6h = ?,
            weekday_rate_10h = ?,
            weekday_rate_21h = ?,
            weekend_rate_21h = ?,
            amenities = ?,
            images = ?,
            video_url = ?,
            status = ?,
            color = ?,
            updated_at = NOW()
          WHERE id = ?";

try {
    $result = $db->execute($query, [
        $testData['name'],
        $testData['tower'],
        $testData['floor'],
        $testData['view_type'],
        $testData['weekday_rate_6h'],
        $testData['weekday_rate_10h'],
        $testData['weekday_rate_21h'],
        $testData['weekend_rate_21h'],
        $testData['amenities'],
        $testData['images'],
        $testData['video_url'],
        $testData['status'],
        $testData['color'],
        $testData['id']
    ]);

    echo "SUCCESS! Haven updated.\n";
    echo "Result: " . print_r($result, true) . "\n";
} catch (Exception $e) {
    echo "ERROR: " . $e->getMessage() . "\n";
}

// Check the error log for the final SQL query
echo "\n\nCheck C:\\xampppp\\apache\\logs\\error.log for the final SQL query\n";
?>
