<?php
// Test file-based database

require_once 'config/database_file.php';

echo "Testing file-based database...\n";

try {
    $db = new FileDatabase();

    // Test getting all users
    $users = $db->getAllUsers();
    echo "Found " . count($users) . " users:\n";

    foreach ($users as $user) {
        echo "- {$user['full_name']} ({$user['email']}) - {$user['role']}\n";
    }

    // Test finding user by email
    echo "\nTesting user lookup:\n";
    $testUser = $db->findUserByEmail('admin@staycationhaven.com');
    if ($testUser) {
        echo "Found admin user: {$testUser['full_name']}\n";
    }

    // Test updating user
    echo "\nTesting user update:\n";
    $updateResult = $db->updateUser(1, ['full_name' => 'Updated Admin Name']);
    if ($updateResult) {
        echo "User updated successfully!\n";
        $updatedUser = $db->findUserById(1);
        echo "New name: {$updatedUser['full_name']}\n";
    }

    // Test logging activity
    echo "\nTesting activity logging:\n";
    $db->logActivity(1, 'test_action', 'This is a test activity');
    $activities = $db->getUserActivity(1);
    echo "User has " . count($activities) . " activities\n";
    if (count($activities) > 0) {
        $latest = $activities[0];
        echo "Latest activity: {$latest['action']} - {$latest['details']}\n";
    }

    echo "\nFile-based database test completed successfully!\n";

} catch (Exception $e) {
    echo "ERROR: " . $e->getMessage() . "\n";
}
?>