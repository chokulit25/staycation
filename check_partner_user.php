<?php
header('Content-Type: text/html; charset=utf-8');

echo "<!DOCTYPE html><html><head><title>Check Partner User</title>";
echo "<style>body{font-family:monospace;padding:20px;background:#1e1e1e;color:#d4d4d4;}
pre{background:#2d2d2d;padding:15px;border-radius:5px;}
.success{color:#4ec9b0;} .error{color:#f48771;}</style></head><body>";

echo "<h2>Checking Partner Users in Database</h2>";

require_once __DIR__ . '/php/config/database_mysql.php';
$db = new MySQLCLI();

try {
    // Check role enum values
    echo "<h3>Role ENUM Values:</h3>";
    $result = $db->query("SHOW COLUMNS FROM users LIKE 'role'");
    echo "<pre>" . print_r($result, true) . "</pre>";

    // Check all users with their roles
    echo "<h3>All Users in Database:</h3>";
    $users = $db->queryWithColumns("SELECT id, email, full_name, role, status FROM users");
    echo "<pre>";
    foreach ($users as $user) {
        echo "ID: {$user['id']}\n";
        echo "Email: {$user['email']}\n";
        echo "Name: {$user['full_name']}\n";
        echo "Role: {$user['role']}\n";
        echo "Status: {$user['status']}\n";
        echo "---\n";
    }
    echo "</pre>";

    // Check specifically for Partner role
    echo "<h3>Partner Users:</h3>";
    $partners = $db->queryWithColumns("SELECT id, email, full_name, role, status FROM users WHERE role = 'Partner'");
    if (empty($partners)) {
        echo "<p class='error'>No Partner users found in database</p>";
        echo "<p>Try creating a Partner user from the owner dashboard</p>";
    } else {
        echo "<pre>" . print_r($partners, true) . "</pre>";
    }

} catch (Exception $e) {
    echo "<p class='error'>Error: " . htmlspecialchars($e->getMessage()) . "</p>";
}

echo "</body></html>";
?>
