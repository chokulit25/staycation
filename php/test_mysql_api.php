<?php
// Test MySQL API functionality

// Set include path and simulate API calls
require_once 'config/database_mysql.php';

// Create a minimal version of the API to test functionality
class TestUsersAPI {
    private $mysqlCli;

    public function __construct() {
        $this->mysqlCli = new MySQLCLI();
    }

    public function testGetProfile() {
        echo "\n=== Testing getUserProfile ===\n";

        $users = $this->mysqlCli->queryWithColumns("SELECT id, email, full_name, phone, role, status, created_at, updated_at FROM users WHERE role = 'owner' LIMIT 1");

        if (!empty($users)) {
            $ownerUser = $users[0];
            echo "Found owner: {$ownerUser['full_name']} ({$ownerUser['email']})\n";
            return $ownerUser;
        } else {
            echo "No owner user found!\n";
            return null;
        }
    }

    public function testUpdateProfile($ownerUser) {
        echo "\n=== Testing updateProfile ===\n";

        if (!$ownerUser) return false;

        $ownerUserId = $ownerUser['id'];
        $newName = "MySQL Updated Owner Name";
        $newPhone = "+63 999 888 7777";

        $updateQuery = "UPDATE users SET full_name = ?, phone = ?, updated_at = NOW() WHERE id = ?";
        $result = $this->mysqlCli->execute($updateQuery, [$newName, $newPhone, $ownerUserId]);

        echo "Profile update executed\n";

        // Verify update
        $users = $this->mysqlCli->queryWithColumns("SELECT full_name, phone, updated_at FROM users WHERE id = ?", [$ownerUserId]);
        if (!empty($users)) {
            $user = $users[0];
            echo "New name: {$user['full_name']}\n";
            echo "New phone: {$user['phone']}\n";
            echo "Updated at: {$user['updated_at']}\n";
            return true;
        }

        return false;
    }

    public function testPasswordChange($ownerUser) {
        echo "\n=== Testing changePassword ===\n";

        if (!$ownerUser) return false;

        $ownerUserId = $ownerUser['id'];
        $newPassword = "mysqlpassword123";
        $hashedPassword = password_hash($newPassword, PASSWORD_DEFAULT);

        $updateQuery = "UPDATE users SET password = ?, updated_at = NOW() WHERE id = ?";
        $result = $this->mysqlCli->execute($updateQuery, [$hashedPassword, $ownerUserId]);

        echo "Password change executed\n";
        echo "New password hash: " . substr($hashedPassword, 0, 20) . "...\n";

        return true;
    }

    public function testActivityLogging($ownerUser) {
        echo "\n=== Testing Activity Logging ===\n";

        if (!$ownerUser) return false;

        // Create activity table
        $createTableSQL = "CREATE TABLE IF NOT EXISTS user_activity (
            id INT AUTO_INCREMENT PRIMARY KEY,
            user_id INT NOT NULL,
            action VARCHAR(50) NOT NULL,
            details TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        )";
        $this->mysqlCli->execute($createTableSQL);
        echo "Activity table created/verified\n";

        // Log activities
        $activities = [
            ['profile_update', 'Profile updated via MySQL API test'],
            ['password_change', 'Password changed via MySQL API test'],
            ['test_action', 'MySQL database connection test completed']
        ];

        foreach ($activities as $activity) {
            $this->mysqlCli->execute(
                "INSERT INTO user_activity (user_id, action, details, created_at) VALUES (?, ?, ?, NOW())",
                [$ownerUser['id'], $activity[0], $activity[1]]
            );
        }

        echo "Logged " . count($activities) . " activities\n";

        // Retrieve activities
        $userActivities = $this->mysqlCli->queryWithColumns(
            "SELECT action, details, created_at FROM user_activity WHERE user_id = ? ORDER BY created_at DESC LIMIT 5",
            [$ownerUser['id']]
        );

        echo "Retrieved activities:\n";
        foreach ($userActivities as $activity) {
            echo "- {$activity['action']}: {$activity['details']} ({$activity['created_at']})\n";
        }

        return true;
    }

    public function testGetAllUsers() {
        echo "\n=== Testing getAllUsers ===\n";

        $users = $this->mysqlCli->queryWithColumns("SELECT id, email, full_name, role, status FROM users ORDER BY created_at DESC");

        echo "Found " . count($users) . " users:\n";
        foreach ($users as $user) {
            echo "- {$user['full_name']} ({$user['email']}) - {$user['role']} [{$user['status']}]\n";
        }

        return true;
    }
}

// Run tests
echo "Testing MySQL API functionality with staycation_haven database...\n";

try {
    $testAPI = new TestUsersAPI();

    $ownerUser = $testAPI->testGetProfile();
    $testAPI->testUpdateProfile($ownerUser);
    $testAPI->testPasswordChange($ownerUser);
    $testAPI->testActivityLogging($ownerUser);
    $testAPI->testGetAllUsers();

    echo "\n✅ All MySQL API tests completed successfully!\n";
    echo "\nThe account management system is now connected to the real MySQL database.\n";
    echo "Data is being saved to: staycation_haven database\n";

} catch (Exception $e) {
    echo "\n❌ Test failed: " . $e->getMessage() . "\n";
}
?>