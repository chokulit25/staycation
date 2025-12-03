<?php
// Simple debug script to check activity logs
header('Content-Type: text/html; charset=utf-8');

// Include database connection
require_once 'php/config/database_mysql.php';

echo "<h1>Activity Logs Debug</h1>";

try {
    $db = new MySQLCLI();

    echo "<h2>1. Testing Basic Database Connection</h2>";

    // Test 1: Check if activity_logs table exists
    echo "<h3>Testing if activity_logs table exists:</h3>";
    $tableCheck = $db->query("SHOW TABLES LIKE 'activity_logs'");
    if ($tableCheck && count($tableCheck) > 0) {
        echo "✅ activity_logs table exists<br>";
    } else {
        echo "❌ activity_logs table does NOT exist<br>";
        echo "You need to run the SQL script to create the table first.<br>";
    }

    // Test 2: Count total records
    echo "<h3>Testing record count:</h3>";
    $countResult = $db->query("SELECT COUNT(*) as total FROM activity_logs");
    if ($countResult && count($countResult) > 0) {
        $total = $countResult[0][0];
        echo "✅ Total activity logs: " . $total . "<br>";
    } else {
        echo "❌ Could not count records or table is empty<br>";
    }

    // Test 3: Get sample records
    echo "<h3>Testing sample records:</h3>";
    $sampleResult = $db->query("SELECT * FROM activity_logs ORDER BY created_at DESC LIMIT 5");
    if ($sampleResult && count($sampleResult) > 0) {
        echo "✅ Found " . count($sampleResult) . " sample records:<br>";
        echo "<table border='1' style='border-collapse: collapse; margin: 10px 0;'>";
        echo "<tr><th>ID</th><th>User ID</th><th>Action Type</th><th>Description</th><th>Created At</th></tr>";
        foreach ($sampleResult as $row) {
            echo "<tr>";
            echo "<td>" . ($row[0] ?? 'NULL') . "</td>";
            echo "<td>" . ($row[1] ?? 'NULL') . "</td>";
            echo "<td>" . ($row[2] ?? 'NULL') . "</td>";
            echo "<td>" . ($row[3] ?? 'NULL') . "</td>";
            echo "<td>" . ($row[10] ?? 'NULL') . "</td>";
            echo "</tr>";
        }
        echo "</table>";
    } else {
        echo "❌ No sample records found<br>";
    }

    // Test 4: Test the JOIN query with users table
    echo "<h3>Testing JOIN with users table:</h3>";
    $joinQuery = "
        SELECT
            al.id,
            al.user_id,
            al.action_type,
            al.action_description,
            al.created_at,
            COALESCE(u.full_name, 'System User') as user_name,
            COALESCE(u.role, 'system') as user_role
        FROM activity_logs al
        LEFT JOIN users u ON al.user_id = u.id
        ORDER BY al.created_at DESC
        LIMIT 5
    ";

    $joinResult = $db->query($joinQuery);
    if ($joinResult && count($joinResult) > 0) {
        echo "✅ JOIN query works! Found " . count($joinResult) . " records:<br>";
        echo "<table border='1' style='border-collapse: collapse; margin: 10px 0;'>";
        echo "<tr><th>ID</th><th>User ID</th><th>Action Type</th><th>Description</th><th>User Name</th><th>User Role</th><th>Created At</th></tr>";
        foreach ($joinResult as $row) {
            echo "<tr>";
            echo "<td>" . ($row[0] ?? 'NULL') . "</td>";
            echo "<td>" . ($row[1] ?? 'NULL') . "</td>";
            echo "<td>" . ($row[2] ?? 'NULL') . "</td>";
            echo "<td>" . ($row[3] ?? 'NULL') . "</td>";
            echo "<td>" . ($row[5] ?? 'NULL') . "</td>";
            echo "<td>" . ($row[6] ?? 'NULL') . "</td>";
            echo "<td>" . ($row[4] ?? 'NULL') . "</td>";
            echo "</tr>";
        }
        echo "</table>";
    } else {
        echo "❌ JOIN query failed or no results<br>";
    }

    // Test 5: Test the API directly
    echo "<h3>Testing API endpoint:</h3>";
    $apiUrl = 'http://staycationhaven.local/php/api/recent_activities.php?action=recent&limit=5';
    echo "API URL: <a href='$apiUrl' target='_blank'>$apiUrl</a><br>";

    $apiResponse = file_get_contents($apiUrl);
    if ($apiResponse) {
        echo "✅ API Response received:<br>";
        echo "<pre style='background: #f5f5f5; padding: 10px; overflow: auto; max-height: 300px;'>";
        echo htmlspecialchars($apiResponse);
        echo "</pre>";
    } else {
        echo "❌ API call failed<br>";
    }

} catch (Exception $e) {
    echo "<h2>❌ Error occurred:</h2>";
    echo "<p style='color: red;'>" . $e->getMessage() . "</p>";
}

echo "<hr>";
echo "<h2>Next Steps:</h2>";
echo "<ol>";
echo "<li>If the activity_logs table doesn't exist, run the SQL script from the database folder</li>";
echo "<li>If the table exists but has no data, insert some test data</li>";
echo "<li>If the API call fails, check your web server configuration</li>";
echo "<li>If everything looks good here but the dashboard doesn't work, it's a frontend issue</li>";
echo "</ol>";
?>