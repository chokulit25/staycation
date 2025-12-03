<?php
// Test email functionality

require_once 'config/phpmailer_simple.php';

echo "Testing email functionality...\n\n";

try {
    $mailer = new SimplePHPMailer();

    // Test email credentials
    echo "1. Testing basic email send...\n";
    $result = $mailer->sendMail(
        'admin@staycationhaven.com',  // To email (change this to your email to test)
        'Test User',
        'Test Email from Staycation Haven',
        '<h1>Test Email</h1><p>If you receive this, the email system is working!</p>',
        true
    );

    if ($result['success']) {
        echo "✅ SUCCESS: " . $result['message'] . "\n";
    } else {
        echo "❌ FAILED: " . $result['message'] . "\n";
    }

    echo "\n2. Testing password reset email template...\n";
    $resetResult = $mailer->sendPasswordResetEmail(
        'admin@staycationhaven.com',  // Change this to your email
        'Test User',
        'test-token-123456789'
    );

    if ($resetResult['success']) {
        echo "✅ SUCCESS: Password reset email sent!\n";
    } else {
        echo "❌ FAILED: " . $resetResult['message'] . "\n";
    }

} catch (Exception $e) {
    echo "❌ ERROR: " . $e->getMessage() . "\n";
}

echo "\nDone!\n";
?>