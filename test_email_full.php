<?php
error_reporting(E_ALL);
ini_set('display_errors', 1);

echo "<h1>Full Email Sending Test</h1>";

$smtp_host = 'smtp.gmail.com';
$smtp_port = 587;
$username = 'rocachoco3@gmail.com';
$password = 'cpskplohaivxicwo';
$from_email = 'rocachoco3@gmail.com';
$from_name = 'Staycation Haven';
$to_email = 'rocachoco3@gmail.com';

echo "<p>Sending test email...</p>";

try {
    $smtp = fsockopen($smtp_host, $smtp_port, $errno, $errstr, 30);
    
    if (!$smtp) {
        die("Connection failed: $errstr ($errno)");
    }
    
    fgets($smtp, 512); // Server greeting
    
    fwrite($smtp, "EHLO localhost\r\n");
    while ($line = fgets($smtp, 512)) {
        if (substr($line, 3, 1) === ' ') break;
    }
    
    fwrite($smtp, "STARTTLS\r\n");
    fgets($smtp, 512);
    
    stream_socket_enable_crypto($smtp, true, STREAM_CRYPTO_METHOD_TLS_CLIENT);
    
    fwrite($smtp, "EHLO localhost\r\n");
    while ($line = fgets($smtp, 512)) {
        if (substr($line, 3, 1) === ' ') break;
    }
    
    fwrite($smtp, "AUTH LOGIN\r\n");
    fgets($smtp, 512);
    
    fwrite($smtp, base64_encode($username) . "\r\n");
    fgets($smtp, 512);
    
    fwrite($smtp, base64_encode($password) . "\r\n");
    $auth_response = fgets($smtp, 512);
    
    if (strpos($auth_response, '235') === false) {
        die("Authentication failed: " . $auth_response);
    }
    
    echo "<p>✅ Authenticated successfully</p>";
    
    // Send MAIL FROM
    fwrite($smtp, "MAIL FROM: <{$from_email}>\r\n");
    $response = fgets($smtp, 512);
    echo "<p>MAIL FROM: " . htmlspecialchars(trim($response)) . "</p>";
    
    // Send RCPT TO
    fwrite($smtp, "RCPT TO: <{$to_email}>\r\n");
    $response = fgets($smtp, 512);
    echo "<p>RCPT TO: " . htmlspecialchars(trim($response)) . "</p>";
    
    // Send DATA
    fwrite($smtp, "DATA\r\n");
    $response = fgets($smtp, 512);
    echo "<p>DATA: " . htmlspecialchars(trim($response)) . "</p>";
    
    // Send email content
    $subject = "Test Email from Staycation Haven";
    $message = "From: {$from_name} <{$from_email}>\r\n";
    $message .= "To: <{$to_email}>\r\n";
    $message .= "Subject: {$subject}\r\n";
    $message .= "MIME-Version: 1.0\r\n";
    $message .= "Content-Type: text/html; charset=UTF-8\r\n";
    $message .= "\r\n";
    $message .= "<html><body>";
    $message .= "<h1 style='color: green;'>✅ Email Test Successful!</h1>";
    $message .= "<p>This is a test email from Staycation Haven.</p>";
    $message .= "<p>If you received this, Gmail SMTP is working correctly!</p>";
    $message .= "</body></html>";
    $message .= "\r\n.\r\n";
    
    fwrite($smtp, $message);
    $response = fgets($smtp, 512);
    echo "<p>Send result: " . htmlspecialchars(trim($response)) . "</p>";
    
    if (strpos($response, '250') !== false) {
        echo "<h2 style='color: green;'>✅ EMAIL SENT SUCCESSFULLY!</h2>";
        echo "<p>Check your inbox at {$to_email}</p>";
    } else {
        echo "<h2 style='color: red;'>❌ Email sending failed</h2>";
    }
    
    fwrite($smtp, "QUIT\r\n");
    fclose($smtp);
    
} catch (Exception $e) {
    echo "<p style='color: red;'>Error: " . $e->getMessage() . "</p>";
}
?>
