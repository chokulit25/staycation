<?php
// Simple Database Connection Test
// Access this file at: http://staycationhaven.local/test_db.php

echo "<h2>StaycationHaven Database Connection Test</h2>";

// Test MySQL CLI connection
require_once 'php/config/database_mysql.php';

try {
    echo "<h3>Testing MySQL CLI Connection...</h3>";
    $db = new MySQLCLI();

    if ($db->testConnection()) {
        echo "✅ MySQL CLI connection successful!<br>";

        // Test if database exists
        if ($db->databaseExists()) {
            echo "✅ Database 'staycation_haven' exists!<br>";

            // Test bookings table
            try {
                $result = $db->query("SHOW TABLES LIKE 'bookings'");
                if (!empty($result)) {
                    echo "✅ Bookings table exists!<br>";

                    // Test bookings table structure
                    $columns = $db->query("DESCRIBE bookings");
                    echo "<h4>Bookings table structure:</h4>";
                    echo "<ul>";
                    foreach ($columns as $column) {
                        echo "<li>{$column[0]} - {$column[1]}</li>";
                    }
                    echo "</ul>";

                    // Check for payment_proof column specifically
                    $hasPaymentProof = false;
                    foreach ($columns as $column) {
                        if ($column[0] === 'payment_proof') {
                            $hasPaymentProof = true;
                            break;
                        }
                    }

                    if ($hasPaymentProof) {
                        echo "✅ payment_proof column exists!<br>";
                    } else {
                        echo "❌ payment_proof column missing! Please run the database migration.<br>";
                    }

                } else {
                    echo "❌ Bookings table does not exist! Please run the complete setup script.<br>";
                }

                // Test users table
                $userResult = $db->query("SHOW TABLES LIKE 'users'");
                if (!empty($userResult)) {
                    echo "✅ Users table exists!<br>";

                    // Check if there are users
                    $users = $db->queryWithColumns("SELECT COUNT(*) as count FROM users");
                    $userCount = $users[0]['count'] ?? 0;
                    echo "📊 Found {$userCount} users in database<br>";
                } else {
                    echo "❌ Users table does not exist! Please run the complete setup script.<br>";
                }

                // Test havens table
                $havenResult = $db->query("SHOW TABLES LIKE 'havens'");
                if (!empty($havenResult)) {
                    echo "✅ Havens table exists!<br>";

                    // Check if there are havens
                    $havens = $db->queryWithColumns("SELECT COUNT(*) as count FROM havens");
                    $havenCount = $havens[0]['count'] ?? 0;
                    echo "📊 Found {$havenCount} havens in database<br>";
                } else {
                    echo "❌ Havens table does not exist! Please run the complete setup script.<br>";
                }

            } catch (Exception $e) {
                echo "❌ Error testing tables: " . $e->getMessage() . "<br>";
            }

        } else {
            echo "❌ Database 'staycation_haven' does not exist!<br>";
            echo "Please create the database in phpMyAdmin first.<br>";
        }

    } else {
        echo "❌ MySQL CLI connection failed!<br>";
    }

} catch (Exception $e) {
    echo "❌ MySQL CLI Error: " . $e->getMessage() . "<br>";
}

echo "<hr>";
echo "<h3>Next Steps:</h3>";
echo "<ol>";
echo "<li>Make sure XAMPP MySQL is running</li>";
echo "<li>Open phpMyAdmin (http://localhost/phpmyadmin)</li>";
echo "<li>Create database 'staycation_haven' if it doesn't exist</li>";
echo "<li>Select the database and run the complete_setup.sql script</li>";
echo "<li>Test booking submission again</li>";
echo "</ol>";

echo "<p><strong>Database Setup Script Location:</strong> database/complete_setup.sql</p>";
?>