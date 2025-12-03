<?php
// Simple database connection test

echo "Testing database connection...\n";

// Check if MySQL extension is loaded
if (!extension_loaded('pdo_mysql')) {
    echo "ERROR: PDO MySQL extension is not loaded!\n";
    echo "You need to enable it in php.ini\n";
    exit;
}

echo "PDO MySQL extension is loaded.\n";

// Test connection
try {
    $host = "localhost";
    $dbname = "staycation_haven";
    $username = "root";
    $password = "";
    $port = "3306";

    $dsn = "mysql:host=$host;port=$port;dbname=$dbname;charset=utf8mb4";
    $pdo = new PDO($dsn, $username, $password);

    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $pdo->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);

    echo "SUCCESS: Connected to database!\n";

    // Test if users table exists
    $stmt = $pdo->query("SHOW TABLES LIKE 'users'");
    if ($stmt->rowCount() > 0) {
        echo "SUCCESS: Users table exists!\n";

        // Count users
        $stmt = $pdo->query("SELECT COUNT(*) as count FROM users");
        $result = $stmt->fetch();
        echo "Found {$result['count']} users in database.\n";

        // Show sample users
        $stmt = $pdo->query("SELECT id, email, full_name, role, status FROM users LIMIT 3");
        echo "\nSample users:\n";
        while ($user = $stmt->fetch()) {
            echo "- {$user['full_name']} ({$user['email']}) - {$user['role']}\n";
        }

    } else {
        echo "ERROR: Users table does not exist!\n";
        echo "Please run the SQL file to create the database structure.\n";
    }

} catch (PDOException $e) {
    echo "ERROR: " . $e->getMessage() . "\n";

    if ($e->getCode() == 1049) {
        echo "Database 'staycation_haven' does not exist. Please create it first.\n";
    } elseif ($e->getCode() == 2002) {
        echo "Cannot connect to MySQL server. Is XAMPP MySQL running?\n";
    }
}
?>