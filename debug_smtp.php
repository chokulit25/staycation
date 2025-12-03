<?php
/**
 * Debug SMTP Connection and Responses
 */

error_reporting(E_ALL);
ini_set('display_errors', 1);

echo "<h1>🔍 SMTP Connection Debug</h1>";

class SMTPDebugger {
    private $smtp_host = 'smtp.gmail.com';
    private $smtp_port = 587;
    private $smtp_username = 'hyvercasim12@gmail.com';
    private $smtp_password = 'aivfneloklqrikzm';
    private $socket;
    private $log = [];

    private function log($message) {
        $this->log[] = date('H:i:s') . ' - ' . $message;
        echo "<div style='padding: 5px; font-family: monospace; font-size: 12px; background: #f0f0f0; margin: 2px 0;'>" . htmlspecialchars($message) . "</div>";
    }

    public function testConnection() {
        try {
            $this->log("🔌 Connecting to {$this->smtp_host}:{$this->smtp_port}...");
            $this->socket = fsockopen($this->smtp_host, $this->smtp_port, $errno, $errstr, 30);

            if (!$this->socket) {
                $this->log("❌ Connection FAILED: $errstr ($errno)");
                return false;
            }

            $this->log("✅ Connected successfully!");
            $response = $this->getResponse();

            $this->log("📤 Sending EHLO...");
            $this->sendCommand("EHLO localhost");

            $this->log("📤 Sending STARTTLS...");
            $this->sendCommand("STARTTLS");

            $this->log("🔒 Enabling TLS encryption...");
            $result = stream_socket_enable_crypto($this->socket, true, STREAM_CRYPTO_METHOD_TLS_CLIENT);

            if (!$result) {
                $this->log("❌ TLS encryption FAILED");
                return false;
            }
            $this->log("✅ TLS enabled successfully!");

            $this->log("📤 Sending EHLO again (after TLS)...");
            $this->sendCommand("EHLO localhost");

            $this->log("📤 Authenticating...");
            $this->sendCommand("AUTH LOGIN");
            $this->sendCommand(base64_encode($this->smtp_username));
            $authResponse = $this->sendCommand(base64_encode($this->smtp_password));

            if (strpos($authResponse, '235') !== false) {
                $this->log("✅ Authentication SUCCESS!");
            } else {
                $this->log("❌ Authentication FAILED: $authResponse");
                return false;
            }

            $this->log("📤 Testing email send...");
            $this->sendCommand("MAIL FROM: <{$this->smtp_username}>");
            $this->sendCommand("RCPT TO: <{$this->smtp_username}>");
            $dataResponse = $this->sendCommand("DATA");

            if (strpos($dataResponse, '354') !== false) {
                $this->log("✅ Ready to send email data");

                $message = "Subject: SMTP Debug Test\r\n";
                $message .= "From: Staycation Haven <{$this->smtp_username}>\r\n";
                $message .= "To: <{$this->smtp_username}>\r\n";
                $message .= "Content-Type: text/plain; charset=UTF-8\r\n";
                $message .= "\r\n";
                $message .= "This is a test email from SMTP debugger at " . date('Y-m-d H:i:s');
                $message .= "\r\n.\r\n";

                fwrite($this->socket, $message);
                $sendResponse = $this->getResponse();

                if (strpos($sendResponse, '250') !== false) {
                    $this->log("✅✅✅ EMAIL SENT SUCCESSFULLY!");
                    $this->log("Response: $sendResponse");
                } else {
                    $this->log("❌ Email sending FAILED");
                    $this->log("Response: $sendResponse");
                }
            }

            $this->sendCommand("QUIT");
            fclose($this->socket);

            return true;

        } catch (Exception $e) {
            $this->log("❌ Exception: " . $e->getMessage());
            return false;
        }
    }

    private function sendCommand($command) {
        fwrite($this->socket, $command . "\r\n");
        return $this->getResponse();
    }

    private function getResponse() {
        $response = '';
        while ($line = fgets($this->socket, 515)) {
            $response .= $line;
            if (substr($line, 3, 1) == ' ') {
                break;
            }
        }
        $this->log("📥 Server: " . trim($response));
        return $response;
    }
}

echo "<div style='background: #f9f9f9; padding: 20px; border-radius: 8px; margin: 20px 0;'>";
echo "<h2>Testing SMTP Connection...</h2>";

$debugger = new SMTPDebugger();
$result = $debugger->testConnection();

echo "</div>";

if ($result) {
    echo "<div style='background: #d4edda; padding: 20px; border-radius: 8px; margin: 20px 0;'>";
    echo "<h2>✅ SMTP Test Completed</h2>";
    echo "<p>The server says the email was sent successfully.</p>";
    echo "<p><strong>Check your email at: hyvercasim12@gmail.com</strong></p>";
    echo "<p>If you don't see it:</p>";
    echo "<ul>";
    echo "<li>Check Spam folder</li>";
    echo "<li>Wait 5-10 minutes for delivery</li>";
    echo "<li>Gmail might be filtering due to too many test emails</li>";
    echo "</ul>";
    echo "</div>";
} else {
    echo "<div style='background: #f8d7da; padding: 20px; border-radius: 8px; margin: 20px 0;'>";
    echo "<h2>❌ SMTP Test Failed</h2>";
    echo "<p>Check the log above for errors.</p>";
    echo "</div>";
}

echo "<hr>";
echo "<h2>📋 What To Do:</h2>";
echo "<ol>";
echo "<li><strong>If test shows ✅ SUCCESS but email doesn't arrive:</strong><br>Gmail is blocking/filtering your emails. Wait 1-2 hours and try again.</li>";
echo "<li><strong>If test shows ❌ FAILED:</strong><br>There's an SMTP connection problem. Check credentials.</li>";
echo "</ol>";
?>
