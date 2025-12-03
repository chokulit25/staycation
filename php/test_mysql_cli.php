<?php
// Test MySQL CLI wrapper

require_once 'config/database_mysql.php';

echo "Testing MySQL CLI connection...\n";

try {
    $db = new MySQLCLI();

    // Test basic connection
    echo "\n1. Testing connection:\n";
    if ($db->testConnection()) {
        echo "SUCCESS: Connected to MySQL!\n";
    } else {
        echo "FAILED: Could not connect to MySQL\n";
        exit;
    }

    // Check if database exists
    echo "\n2. Checking if staycation_haven database exists:\n";
    if ($db->databaseExists()) {
        echo "SUCCESS: Database exists!\n";
    } else {
        echo "FAILED: Database does not exist\n";
        echo "Please create the database and import staycation_haven.sql\n";
        exit;
    }

    // Test querying users table
    echo "\n3. Testing users table:\n";
    try {
        $users = $db->queryWithColumns("SELECT id, email, full_name, role, status FROM users LIMIT 3");
        echo "SUCCESS: Found " . count($users) . " users:\n";
        foreach ($users as $user) {
            echo "  - {$user['full_name']} ({$user['email']}) - {$user['role']}\n";
        }
    } catch (Exception $e) {
        echo "FAILED: " . $e->getMessage() . "\n";
        echo "Please import the staycation_haven.sql file\n";
    }

    echo "\nMySQL CLI test completed!\n";

} catch (Exception $e) {
    echo "ERROR: " . $e->getMessage() . "\n";
}
?>