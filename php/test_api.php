<?php
// Direct test of users API

// Set include path
set_include_path(get_include_path() . PATH_SEPARATOR . __DIR__);

require_once 'config/database_file.php';

echo "Testing Users API with file database...\n";

try {
    $api = new UsersAPI();

    // Test profile endpoint
    echo "\n1. Testing getUserProfile:\n";
    $_GET['path'] = 'profile';
    $_SERVER['REQUEST_METHOD'] = 'GET';

    ob_start();
    $api->getUserProfile();
    $output = ob_get_clean();

    $response = json_decode($output, true);
    if ($response && $response['success']) {
        echo "SUCCESS: Got profile data\n";
        echo "Name: {$response['data']['full_name']}\n";
        echo "Email: {$response['data']['email']}\n";
        echo "Role: {$response['data']['role']}\n";
    } else {
        echo "FAILED: " . ($response['error'] ?? 'Unknown error') . "\n";
    }

    // Test profile update
    echo "\n2. Testing updateProfile:\n";
    $updateData = [
        'full_name' => 'Updated Administrator Name',
        'email' => 'admin@staycationhaven.com',
        'phone' => '+63 999 888 7777'
    ];

    ob_start();
    $api->updateProfile($updateData);
    $output = ob_get_clean();

    $response = json_decode($output, true);
    if ($response && $response['success']) {
        echo "SUCCESS: Profile updated\n";
    } else {
        echo "FAILED: " . ($response['error'] ?? 'Unknown error') . "\n";
    }

    // Verify update worked
    echo "\n3. Verifying update:\n";
    ob_start();
    $api->getUserProfile();
    $output = ob_get_clean();

    $response = json_decode($output, true);
    if ($response && $response['success']) {
        echo "New name: {$response['data']['full_name']}\n";
        echo "New phone: {$response['data']['phone']}\n";
    }

    // Test password change
    echo "\n4. Testing changePassword:\n";
    $passwordData = [
        'new_password' => 'newpassword123'
    ];

    ob_start();
    $api->changePassword($passwordData);
    $output = ob_get_clean();

    $response = json_decode($output, true);
    if ($response && $response['success']) {
        echo "SUCCESS: Password changed\n";
    } else {
        echo "FAILED: " . ($response['error'] ?? 'Unknown error') . "\n";
    }

    // Test activity
    echo "\n5. Testing getUserActivity:\n";
    ob_start();
    $api->getUserActivity();
    $output = ob_get_clean();

    $response = json_decode($output, true);
    if ($response && $response['success']) {
        echo "SUCCESS: Got " . count($response['data']) . " activities\n";
        if (count($response['data']) > 0) {
            $latest = $response['data'][0];
            echo "Latest: {$latest['action']} - {$latest['details']}\n";
        }
    } else {
        echo "FAILED: " . ($response['error'] ?? 'Unknown error') . "\n";
    }

    echo "\nAll tests completed!\n";

} catch (Exception $e) {
    echo "ERROR: " . $e->getMessage() . "\n";
}
?>