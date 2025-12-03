<?php
// Detailed SMTP test
error_reporting(E_ALL);
ini_set('display_errors', 1);

echo "<h1>Detailed SMTP Connection Test</h1>";

$smtp_host = 'smtp.gmail.com';
$smtp_port = 587;
$username = 'rocachoco3@gmail.com';
$password = 'cpskplohaivxicwo';

echo "<h2>Step 1: Testing fsockopen connection</h2>";
echo "<p>Attempting to connect to {$smtp_host}:{$smtp_port}...</p>";

$errno = 0;
$errstr = '';
$smtp = @fsockopen($smtp_host, $smtp_port, $errno, $errstr, 30);

if (!$smtp) {
    echo "<p style='color: red;'>❌ Connection failed!</p>";
    echo "<p>Error Number: {$errno}</p>";
    echo "<p>Error Message: {$errstr}</p>";
    echo "<h3>Possible causes:</h3>";
    echo "<ul>";
    echo "<li>Firewall blocking outgoing connections on port 587</li>";
    echo "<li>Internet connection issue</li>";
    echo "<li>PHP openssl extension not enabled</li>";
    echo "</ul>";
    exit;
}

echo "<p style='color: green;'>✅ Connection established!</p>";

echo "<h2>Step 2: Reading server greeting</h2>";
$response = fgets($smtp, 512);
echo "<pre>Server: " . htmlspecialchars($response) . "</pre>";

echo "<h2>Step 3: Sending EHLO</h2>";
fwrite($smtp, "EHLO localhost\r\n");
$response = '';
while ($line = fgets($smtp, 512)) {
    $response .= $line;
    if (substr($line, 3, 1) === ' ') break;
}
echo "<pre>Server: " . htmlspecialchars($response) . "</pre>";

echo "<h2>Step 4: Starting TLS</h2>";
fwrite($smtp, "STARTTLS\r\n");
$response = fgets($smtp, 512);
echo "<pre>Server: " . htmlspecialchars($response) . "</pre>";

if (strpos($response, '220') === false) {
    echo "<p style='color: red;'>❌ Server doesn't support STARTTLS</p>";
    fclose($smtp);
    exit;
}

echo "<h2>Step 5: Enabling TLS encryption</h2>";
$crypto = @stream_socket_enable_crypto($smtp, true, STREAM_CRYPTO_METHOD_TLS_CLIENT);

if (!$crypto) {
    echo "<p style='color: red;'>❌ Failed to enable TLS!</p>";
    echo "<p>Your PHP might not have OpenSSL support</p>";
    fclose($smtp);
    exit;
}

echo "<p style='color: green;'>✅ TLS enabled successfully!</p>";

echo "<h2>Step 6: Sending EHLO after TLS</h2>";
fwrite($smtp, "EHLO localhost\r\n");
$response = '';
while ($line = fgets($smtp, 512)) {
    $response .= $line;
    if (substr($line, 3, 1) === ' ') break;
}
echo "<pre>Server: " . htmlspecialchars($response) . "</pre>";

echo "<h2>Step 7: Attempting AUTH LOGIN</h2>";
fwrite($smtp, "AUTH LOGIN\r\n");
$response = fgets($smtp, 512);
echo "<pre>Server: " . htmlspecialchars($response) . "</pre>";

echo "<h2>Step 8: Sending username</h2>";
fwrite($smtp, base64_encode($username) . "\r\n");
$response = fgets($smtp, 512);
echo "<pre>Server: " . htmlspecialchars($response) . "</pre>";

echo "<h2>Step 9: Sending password</h2>";
fwrite($smtp, base64_encode($password) . "\r\n");
$response = fgets($smtp, 512);
echo "<pre>Server: " . htmlspecialchars($response) . "</pre>";

if (strpos($response, '235') !== false) {
    echo "<h1 style='color: green;'>✅ AUTHENTICATION SUCCESSFUL!</h1>";
    echo "<p>Gmail SMTP is working correctly!</p>";
} else {
    echo "<h1 style='color: red;'>❌ AUTHENTICATION FAILED!</h1>";
    echo "<p>Check your credentials</p>";
}

fwrite($smtp, "QUIT\r\n");
fclose($smtp);
?>
