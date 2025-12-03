<?php
// Test MySQLi connection

echo "Testing MySQLi database connection...\n";

// Check if MySQLi extension is loaded
if (!extension_loaded('mysqli')) {
    echo "ERROR: MySQLi extension is not loaded!\n";
    exit;
}

echo "MySQLi extension is loaded.\n";

// Test connection
try {
    $host = "localhost";
    $dbname = "staycation_haven";
    $username = "root";
    $password = "";
    $port = 3306;

    $mysqli = new mysqli($host, $username, $password, $dbname, $port);

    // Check connection
    if ($mysqli->connect_error) {
        throw new Exception("Connection failed: " . $mysqli->connect_error);
    }

    echo "SUCCESS: Connected to database using MySQLi!\n";

    // Test if users table exists
    $result = $mysqli->query("SHOW TABLES LIKE 'users'");
    if ($result && $result->num_rows > 0) {
        echo "SUCCESS: Users table exists!\n";

        // Count users
        $result = $mysqli->query("SELECT COUNT(*) as count FROM users");
        $row = $result->fetch_assoc();
        echo "Found {$row['count']} users in database.\n";

        // Show sample users
        $result = $mysqli->query("SELECT id, email, full_name, role, status FROM users LIMIT 3");
        echo "\nSample users:\n";
        while ($user = $result->fetch_assoc()) {
            echo "- {$user['full_name']} ({$user['email']}) - {$user['role']}\n";
        }

    } else {
        echo "ERROR: Users table does not exist!\n";
        echo "Please run the SQL file to create the database structure.\n";
    }

    $mysqli->close();

} catch (Exception $e) {
    echo "ERROR: " . $e->getMessage() . "\n";
}
?>