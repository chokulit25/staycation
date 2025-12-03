<?php
/**
 * Simple SMTP Mailer for Gmail
 * This uses socket connection to send emails via SMTP
 */

class SMTPMailerSocket {
    private $smtp_host = 'smtp.gmail.com';
    private $smtp_port = 587;
    private $smtp_username = 'hyvercasim12@gmail.com';
    private $smtp_password = 'aivfneloklqrikzm';
    private $from_email = 'hyvercasim12@gmail.com';
    private $from_name = 'Staycation Haven';

    private $socket;

    public function sendEmail($to_email, $to_name, $subject, $body, $is_html = true) {
        try {
            // Connect to SMTP server
            $this->socket = fsockopen($this->smtp_host, $this->smtp_port, $errno, $errstr, 30);

            if (!$this->socket) {
                throw new Exception("Failed to connect to SMTP server: $errstr ($errno)");
            }

            // Read server response
            $this->getResponse();

            // Send EHLO
            $this->sendCommand("EHLO " . $_SERVER['SERVER_NAME'] ?? 'localhost');

            // Start TLS
            $this->sendCommand("STARTTLS");

            // Enable crypto
            stream_socket_enable_crypto($this->socket, true, STREAM_CRYPTO_METHOD_TLS_CLIENT);

            // Send EHLO again after TLS
            $this->sendCommand("EHLO " . $_SERVER['SERVER_NAME'] ?? 'localhost');

            // Authenticate
            $this->sendCommand("AUTH LOGIN");
            $this->sendCommand(base64_encode($this->smtp_username));
            $this->sendCommand(base64_encode($this->smtp_password));

            // Send email
            $this->sendCommand("MAIL FROM: <{$this->from_email}>");
            $this->sendCommand("RCPT TO: <{$to_email}>");
            $this->sendCommand("DATA");

            // Email headers and body with better deliverability
            $content_type = $is_html ? 'text/html' : 'text/plain';
            $message = "From: {$this->from_name} <{$this->from_email}>\r\n";
            $message .= "Reply-To: {$this->from_email}\r\n";
            $message .= "To: {$to_name} <{$to_email}>\r\n";
            $message .= "Subject: {$subject}\r\n";
            $message .= "MIME-Version: 1.0\r\n";
            $message .= "Content-Type: {$content_type}; charset=UTF-8\r\n";
            $message .= "X-Mailer: Staycation Haven Booking System\r\n";
            $message .= "X-Priority: 3\r\n";
            $message .= "Importance: Normal\r\n";
            $message .= "Message-ID: <" . time() . "." . md5($to_email . time()) . "@staycationhaven>\r\n";
            $message .= "\r\n";
            $message .= $body;
            $message .= "\r\n.\r\n";

            fwrite($this->socket, $message);
            $this->getResponse();

            // Quit
            $this->sendCommand("QUIT");

            fclose($this->socket);

            error_log("Email sent successfully to: {$to_email}");
            return ['success' => true, 'message' => 'Email sent successfully'];

        } catch (Exception $e) {
            error_log("Email error: " . $e->getMessage());
            if ($this->socket) {
                fclose($this->socket);
            }
            return ['success' => false, 'message' => 'Failed to send email: ' . $e->getMessage()];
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
        error_log("SMTP Response: " . trim($response));
        return $response;
    }
}
?>
