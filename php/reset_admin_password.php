<?php
// Reset admin password to admin123

require_once 'config/database_mysql.php';

try {
    $db = new MySQLCLI();

    // Hash the password
    $newPassword = 'admin123';
    $hashedPassword = password_hash($newPassword, PASSWORD_DEFAULT);

    // Update all staff passwords
    $emails = [
        'admin@staycationhaven.com',
        'csr@staycationhaven.com',
        'cleaner@staycationhaven.com',
        'support@staycationhaven.com'
    ];

    foreach ($emails as $email) {
        $updateQuery = "UPDATE users SET password = ?, updated_at = NOW() WHERE email = ?";
        $result = $db->execute($updateQuery, [$hashedPassword, $email]);
        echo "✅ Password reset for: $email\n";
    }

    // Test login
    $users = $db->queryWithColumns("SELECT email, password FROM users WHERE email = 'admin@staycationhaven.com'", []);
    if (!empty($users)) {
        $user = $users[0];
        if (password_verify($newPassword, $user['password'])) {
            echo "✅ Password verification successful!\n";
        } else {
            echo "❌ Password verification failed!\n";
        }
    }

} catch (Exception $e) {
    echo "❌ Error: " . $e->getMessage() . "\n";
}
?>