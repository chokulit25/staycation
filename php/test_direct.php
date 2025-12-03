<?php
// Direct test of file database functionality

require_once 'config/database_file.php';

echo "Testing file database directly...\n";

try {
    $db = new FileDatabase();

    // Test getting profile
    echo "\n1. Getting owner profile:\n";
    $users = $db->getAllUsers();
    $owner = null;
    foreach ($users as $user) {
        if ($user['role'] === 'owner') {
            $owner = $user;
            break;
        }
    }

    if ($owner) {
        echo "Found owner: {$owner['full_name']} ({$owner['email']})\n";
        $ownerId = $owner['id'];
    } else {
        echo "No owner found!\n";
        exit;
    }

    // Test updating profile
    echo "\n2. Updating profile:\n";
    $updateResult = $db->updateUser($ownerId, [
        'full_name' => 'Live Updated Owner',
        'phone' => '+63 999 123 4567'
    ]);

    if ($updateResult) {
        echo "Profile updated successfully!\n";
        $db->logActivity($ownerId, 'profile_update', 'Profile updated via API test');
    } else {
        echo "Failed to update profile!\n";
    }

    // Verify update
    echo "\n3. Verifying update:\n";
    $updatedOwner = $db->findUserById($ownerId);
    if ($updatedOwner) {
        echo "Updated name: {$updatedOwner['full_name']}\n";
        echo "Updated phone: {$updatedOwner['phone']}\n";
        echo "Updated at: {$updatedOwner['updated_at']}\n";
    }

    // Test password change
    echo "\n4. Testing password change:\n";
    $newPassword = password_hash('testpassword123', PASSWORD_DEFAULT);
    $passwordResult = $db->updateUser($ownerId, ['password' => $newPassword]);

    if ($passwordResult) {
        echo "Password updated successfully!\n";
        $db->logActivity($ownerId, 'password_change', 'Password changed via API test');
    } else {
        echo "Failed to update password!\n";
    }

    // Test activity log
    echo "\n5. Checking activity log:\n";
    $activities = $db->getUserActivity($ownerId, 5);
    echo "Found " . count($activities) . " activities:\n";
    foreach ($activities as $activity) {
        echo "- {$activity['action']}: {$activity['details']} ({$activity['created_at']})\n";
    }

    echo "\n6. All users in database:\n";
    $allUsers = $db->getAllUsers();
    foreach ($allUsers as $user) {
        echo "- {$user['full_name']} ({$user['email']}) - {$user['role']}\n";
    }

    echo "\nDirect database test completed successfully!\n";
    echo "Data is being persisted to files in: " . realpath(__DIR__ . '/data/') . "\n";

} catch (Exception $e) {
    echo "ERROR: " . $e->getMessage() . "\n";
}
?>