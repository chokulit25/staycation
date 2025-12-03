<?php
// Create test user for testing the account management system

require_once 'config/database.php';

try {
    $database = new Database();
    $conn = $database->getConnection();

    // Check if test user already exists
    $checkQuery = "SELECT id FROM users WHERE email = ?";
    $checkStmt = $conn->prepare($checkQuery);
    $checkStmt->execute(['owner@test.com']);

    if ($checkStmt->rowCount() > 0) {
        echo "Test user already exists!\n";
        exit;
    }

    // Create test users
    $users = [
        [
            'email' => 'owner@test.com',
            'password' => password_hash('password123', PASSWORD_DEFAULT),
            'full_name' => 'Test Owner',
            'phone' => '+63912345678',
            'role' => 'owner'
        ],
        [
            'email' => 'csr@test.com',
            'password' => password_hash('password123', PASSWORD_DEFAULT),
            'full_name' => 'Test CSR',
            'phone' => '+63912345679',
            'role' => 'csr'
        ],
        [
            'email' => 'guest@test.com',
            'password' => password_hash('password123', PASSWORD_DEFAULT),
            'full_name' => 'Test Guest',
            'phone' => '+63912345680',
            'role' => 'guest'
        ]
    ];

    $query = "INSERT INTO users (email, password, full_name, phone, role, status) VALUES (?, ?, ?, ?, ?, 'active')";
    $stmt = $conn->prepare($query);

    foreach ($users as $user) {
        $stmt->execute([
            $user['email'],
            $user['password'],
            $user['full_name'],
            $user['phone'],
            $user['role']
        ]);

        echo "Created user: {$user['email']} (role: {$user['role']})\n";
    }

    echo "\nTest users created successfully!\n";
    echo "Login credentials:\n";
    echo "Owner: owner@test.com / password123\n";
    echo "CSR: csr@test.com / password123\n";
    echo "Guest: guest@test.com / password123\n";

} catch (Exception $e) {
    echo "Error creating test users: " . $e->getMessage() . "\n";
}
?>