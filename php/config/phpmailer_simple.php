<?php
/**
 * Simple PHPMailer Implementation for StaycationHaven
 * This is a simplified version that handles SMTP authentication properly
 */

class SimplePHPMailer {
    private $smtp_host;
    private $smtp_port;
    private $smtp_username;
    private $smtp_password;
    private $from_email;
    private $from_name;

    public function __construct() {
        // Gmail SMTP Configuration - LIVE
        $this->smtp_host = 'smtp.gmail.com';
        $this->smtp_port = 587;

        // Gmail credentials configured
        $this->smtp_username = 'rocachoco3@gmail.com';
        $this->smtp_password = 'cpskplohaivxicwo';  // App password

        $this->from_email = 'rocachoco3@gmail.com';
        $this->from_name = 'Staycation Haven';
    }

    public function sendMail($to_email, $to_name, $subject, $body, $is_html = true) {
        try {
            error_log("📧 sendMail called: to=$to_email, subject=$subject");

            // Create a unique boundary for multipart message
            $boundary = md5(time());

            // Prepare headers
            $headers = [
                "MIME-Version: 1.0",
                "Content-Type: multipart/alternative; boundary=\"{$boundary}\"",
                "From: {$this->from_name} <{$this->from_email}>",
                "Reply-To: {$this->from_email}",
                "X-Mailer: PHP/" . phpversion(),
                "X-Priority: 3"
            ];

            // Create the email body
            $email_body = "--{$boundary}\r\n";

            if ($is_html) {
                // Add plain text version
                $plain_body = strip_tags(str_replace(['<br>', '<br/>', '<br />', '</p>', '</div>'], "\n", $body));
                $email_body .= "Content-Type: text/plain; charset=UTF-8\r\n";
                $email_body .= "Content-Transfer-Encoding: 7bit\r\n\r\n";
                $email_body .= $plain_body . "\r\n\r\n";
                $email_body .= "--{$boundary}\r\n";

                // Add HTML version
                $email_body .= "Content-Type: text/html; charset=UTF-8\r\n";
                $email_body .= "Content-Transfer-Encoding: 7bit\r\n\r\n";
                $email_body .= $body . "\r\n\r\n";
            } else {
                $email_body .= "Content-Type: text/plain; charset=UTF-8\r\n";
                $email_body .= "Content-Transfer-Encoding: 7bit\r\n\r\n";
                $email_body .= $body . "\r\n\r\n";
            }

            $email_body .= "--{$boundary}--";

            // Try to send using socket connection for better SMTP support
            error_log("📧 Calling sendViaSMTP...");
            $result = $this->sendViaSMTP($to_email, $subject, $email_body, $headers);
            error_log("📧 sendViaSMTP result: " . json_encode($result));

            if ($result['success']) {
                error_log("📧 SMTP successful, returning");
                return $result;
            }

            error_log("📧 SMTP failed, falling back to mail()");

            // Fallback to PHP mail() with proper headers
            $header_string = implode("\r\n", $headers);

            $success = mail($to_email, $subject, $email_body, $header_string);

            if ($success) {
                return ['success' => true, 'message' => 'Email sent successfully via mail()'];
            } else {
                return ['success' => false, 'message' => 'Failed to send email'];
            }

        } catch (Exception $e) {
            return ['success' => false, 'message' => 'Email error: ' . $e->getMessage()];
        }
    }

    private function sendViaSMTP($to_email, $subject, $body, $headers) {
        try {
            error_log("📧 sendViaSMTP called for: $to_email");

            // Connect to SMTP server
            $smtp = @fsockopen($this->smtp_host, $this->smtp_port, $errno, $errstr, 30);

            if (!$smtp) {
                $error = "Cannot connect to SMTP server: $errstr ($errno)";
                error_log("📧 Connection failed: $error");
                return ['success' => false, 'message' => $error];
            }

            error_log("📧 Connected to SMTP server");

            // Read initial response
            $response = fgets($smtp, 512);

            // Send EHLO
            fwrite($smtp, "EHLO localhost\r\n");
            // Read all EHLO response lines
            while ($line = fgets($smtp, 512)) {
                if (substr($line, 3, 1) === ' ') break;
            }

            // Start TLS
            fwrite($smtp, "STARTTLS\r\n");
            $response = fgets($smtp, 512);

            // Enable crypto
            if (!stream_socket_enable_crypto($smtp, true, STREAM_CRYPTO_METHOD_TLS_CLIENT)) {
                fclose($smtp);
                return ['success' => false, 'message' => 'Failed to enable TLS'];
            }

            // Send EHLO again after TLS
            fwrite($smtp, "EHLO localhost\r\n");
            // Read all EHLO response lines
            while ($line = fgets($smtp, 512)) {
                if (substr($line, 3, 1) === ' ') break;
            }

            // Authenticate
            fwrite($smtp, "AUTH LOGIN\r\n");
            $response = fgets($smtp, 512);

            fwrite($smtp, base64_encode($this->smtp_username) . "\r\n");
            $response = fgets($smtp, 512);

            fwrite($smtp, base64_encode($this->smtp_password) . "\r\n");
            $response = fgets($smtp, 512);

            // Check if authentication successful
            if (strpos($response, '235') === false) {
                fclose($smtp);
                return ['success' => false, 'message' => 'SMTP authentication failed: ' . trim($response)];
            }

            // Send email
            fwrite($smtp, "MAIL FROM: <{$this->from_email}>\r\n");
            $response = fgets($smtp, 512);

            fwrite($smtp, "RCPT TO: <{$to_email}>\r\n");
            $response = fgets($smtp, 512);

            fwrite($smtp, "DATA\r\n");
            $response = fgets($smtp, 512);

            // Send headers and body
            $email_data = implode("\r\n", $headers) . "\r\n";
            $email_data .= "To: {$to_email}\r\n";
            $email_data .= "Subject: {$subject}\r\n\r\n";
            $email_data .= $body . "\r\n.\r\n";

            fwrite($smtp, $email_data);
            $response = fgets($smtp, 512);

            // Quit
            fwrite($smtp, "QUIT\r\n");
            fclose($smtp);

            return ['success' => true, 'message' => 'Email sent via SMTP'];

        } catch (Exception $e) {
            return ['success' => false, 'message' => 'SMTP error: ' . $e->getMessage()];
        }
    }

    // Method to send password reset email
    public function sendPasswordResetEmail($email, $name, $resetToken) {
        $host = isset($_SERVER['HTTP_HOST']) ? $_SERVER['HTTP_HOST'] : 'localhost';
        $reset_link = "http://" . $host . "/reset-password.html?token=" . $resetToken;

        $subject = "Password Reset Request - Staycation Haven";

        $body = "
        <!DOCTYPE html>
        <html>
        <head>
            <style>
                body { font-family: Arial, sans-serif; color: #333; line-height: 1.6; }
                .container { max-width: 600px; margin: 0 auto; padding: 20px; }
                .header { background: linear-gradient(135deg, #B8860B, #DAA520); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
                .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
                .button { display: inline-block; background: #B8860B; color: white; padding: 15px 30px; text-decoration: none; border-radius: 5px; margin: 20px 0; font-weight: bold; }
                .footer { background: #333; color: white; padding: 20px; text-align: center; font-size: 12px; margin-top: 20px; border-radius: 5px; }
                .warning { background: #fff3cd; border: 1px solid #ffeaa7; padding: 15px; border-radius: 5px; margin: 15px 0; }
            </style>
        </head>
        <body>
            <div class='container'>
                <div class='header'>
                    <h1>🏨 Staycation Haven</h1>
                    <h2>Password Reset Request</h2>
                </div>

                <div class='content'>
                    <p>Hello <strong>" . htmlspecialchars($name) . "</strong>,</p>

                    <p>We received a request to reset your password for your Staycation Haven account.</p>

                    <p>Click the button below to reset your password:</p>

                    <div style='text-align: center;'>
                        <a href='" . $reset_link . "' class='button'>🔑 Reset My Password</a>
                    </div>

                    <p>Or copy and paste this link into your browser:</p>
                    <div style='background: #eee; padding: 15px; border-radius: 5px; word-break: break-all; font-family: monospace;'>" . $reset_link . "</div>

                    <div class='warning'>
                        <h3>⚠️ Important Security Information:</h3>
                        <ul>
                            <li><strong>This link will expire in 1 hour</strong> for your security</li>
                            <li>If you didn't request this reset, please ignore this email</li>
                            <li>Your password will not change until you create a new one</li>
                            <li>Never share this link with anyone</li>
                        </ul>
                    </div>

                    <p>If you have any questions or need assistance, please contact our support team.</p>

                    <p>Best regards,<br><strong>The Staycation Haven Team</strong></p>
                </div>

                <div class='footer'>
                    <p>© 2024 Staycation Haven. All rights reserved.</p>
                    <p>This is an automated security message, please do not reply to this email.</p>
                </div>
            </div>
        </body>
        </html>";

        return $this->sendMail($email, $name, $subject, $body, true);
    }

    // Method to send welcome email
    public function sendWelcomeEmail($email, $name) {
        $subject = "Welcome to Staycation Haven! 🏨";

        $body = "
        <!DOCTYPE html>
        <html>
        <head>
            <style>
                body { font-family: Arial, sans-serif; color: #333; line-height: 1.6; }
                .container { max-width: 600px; margin: 0 auto; padding: 20px; }
                .header { background: linear-gradient(135deg, #B8860B, #DAA520); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
                .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
                .feature { background: white; padding: 15px; margin: 10px 0; border-radius: 5px; border-left: 4px solid #B8860B; }
                .footer { background: #333; color: white; padding: 20px; text-align: center; font-size: 12px; margin-top: 20px; border-radius: 5px; }
            </style>
        </head>
        <body>
            <div class='container'>
                <div class='header'>
                    <h1>🏨 Welcome to Staycation Haven!</h1>
                    <p>Your gateway to luxury staycations</p>
                </div>

                <div class='content'>
                    <p>Hello <strong>" . htmlspecialchars($name) . "</strong>,</p>

                    <p>🎉 <strong>Congratulations!</strong> Your Staycation Haven account has been successfully created.</p>

                    <h3>What you can do now:</h3>

                    <div class='feature'>
                        <strong>🏡 Browse Premium Units</strong><br>
                        Explore our collection of luxury staycation units with stunning views and modern amenities.
                    </div>

                    <div class='feature'>
                        <strong>📅 Easy Booking</strong><br>
                        Book your perfect staycation with our simple online reservation system.
                    </div>

                    <div class='feature'>
                        <strong>👤 Manage Your Account</strong><br>
                        Update your profile, view booking history, and manage your preferences.
                    </div>

                    <div class='feature'>
                        <strong>🎁 Exclusive Benefits</strong><br>
                        Access member-only deals, early booking privileges, and special promotions.
                    </div>

                    <div class='feature'>
                        <strong>🛎️ 24/7 Support</strong><br>
                        Our dedicated support team is always here to help with any questions.
                    </div>

                    <p><strong>Ready to start your staycation journey?</strong> Log in to your account and discover what awaits you!</p>

                    <p>Welcome aboard!</p>
                    <p><strong>The Staycation Haven Team</strong></p>
                </div>

                <div class='footer'>
                    <p>© 2024 Staycation Haven. All rights reserved.</p>
                    <p>You received this email because you created an account with us.</p>
                </div>
            </div>
        </body>
        </html>";

        return $this->sendMail($email, $name, $subject, $body, true);
    }

    // Method to send booking confirmation email
    public function sendBookingConfirmationEmail($bookingData) {
        $subject = "Booking Confirmation - Staycation Haven";

        $body = "
        <!DOCTYPE html>
        <html>
        <head>
            <style>
                body { font-family: Arial, sans-serif; color: #333; }
                .container { max-width: 600px; margin: 0 auto; padding: 20px; }
                .header { background: linear-gradient(135deg, #B8860B, #DAA520); color: white; padding: 20px; text-align: center; }
                .content { background: #f9f9f9; padding: 30px; }
                .booking-details { background: white; padding: 20px; margin: 20px 0; border-radius: 5px; }
                .detail-row { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #eee; }
                .detail-label { font-weight: bold; }
                .footer { background: #333; color: white; padding: 20px; text-align: center; font-size: 12px; }
                .status-badge { background: #FFA500; color: white; padding: 5px 15px; border-radius: 20px; display: inline-block; margin: 10px 0; }
            </style>
        </head>
        <body>
            <div class='container'>
                <div class='header'>
                    <h1>🏨 Booking Confirmation</h1>
                    <p style='margin: 0; font-size: 16px;'>Staycation Haven</p>
                </div>

                <div class='content'>
                    <p>Dear " . htmlspecialchars($bookingData['guest_name']) . ",</p>

                    <p>Thank you for your booking! Your reservation has been received and is currently pending verification.</p>

                    <div class='status-badge'>⏳ PENDING VERIFICATION</div>

                    <div class='booking-details'>
                        <h3 style='margin-top: 0; color: #B8860B;'>Booking Details</h3>

                        <div class='detail-row'>
                            <span class='detail-label'>Booking ID:</span>
                            <span>" . htmlspecialchars($bookingData['booking_id']) . "</span>
                        </div>

                        <div class='detail-row'>
                            <span class='detail-label'>Haven:</span>
                            <span>" . htmlspecialchars($bookingData['haven_name']) . "</span>
                        </div>

                        <div class='detail-row'>
                            <span class='detail-label'>Check-in:</span>
                            <span>" . htmlspecialchars($bookingData['check_in_date']) . " at " . htmlspecialchars($bookingData['check_in_time']) . "</span>
                        </div>

                        <div class='detail-row'>
                            <span class='detail-label'>Check-out:</span>
                            <span>" . htmlspecialchars($bookingData['check_out_date']) . " at " . htmlspecialchars($bookingData['check_out_time']) . "</span>
                        </div>

                        <div class='detail-row'>
                            <span class='detail-label'>Duration:</span>
                            <span>" . htmlspecialchars($bookingData['duration_type']) . "</span>
                        </div>

                        <div class='detail-row'>
                            <span class='detail-label'>Number of Guests:</span>
                            <span>" . htmlspecialchars($bookingData['guest_count']) . "</span>
                        </div>

                        <div class='detail-row' style='border-bottom: none; font-size: 18px; color: #B8860B;'>
                            <span class='detail-label'>Total Amount:</span>
                            <span>₱" . number_format($bookingData['total_amount'], 2) . "</span>
                        </div>

                        <div class='detail-row' style='border-bottom: none;'>
                            <span class='detail-label'>Down Payment:</span>
                            <span>₱" . number_format($bookingData['downpayment'], 2) . "</span>
                        </div>
                    </div>

                    <p><strong>What's Next?</strong></p>
                    <ol>
                        <li>Our Customer Service team will verify your payment proof</li>
                        <li>You will receive a confirmation email once approved</li>
                        <li>Please ensure you arrive on time for check-in</li>
                    </ol>

                    <p><strong>Important Notes:</strong></p>
                    <ul>
                        <li>Down payments are non-refundable if you cancel your booking</li>
                        <li>Please keep your booking ID for reference</li>
                        <li>Contact us if you need to make any changes</li>
                    </ul>

                    <p>If you have any questions, please contact our support team.</p>

                    <p>We look forward to welcoming you!</p>
                    <p><strong>The Staycation Haven Team</strong></p>
                </div>

                <div class='footer'>
                    <p>© 2024 Staycation Haven. All rights reserved.</p>
                    <p>This is an automated confirmation email.</p>
                </div>
            </div>
        </body>
        </html>";

        return $this->sendMail($bookingData['guest_email'], $bookingData['guest_name'], $subject, $body, true);
    }

    // Method to send booking status update email (approved/rejected)
    public function sendBookingStatusEmail($bookingData, $status) {
        if ($status === 'approved') {
            $subject = "Booking Approved - Staycation Haven";
            $statusBadge = "<div class='status-badge' style='background: #28a745;'>✅ APPROVED</div>";
            $statusMessage = "<p><strong>Great news!</strong> Your booking has been approved and confirmed.</p>";
            $nextSteps = "
                <p><strong>What's Next?</strong></p>
                <ol>
                    <li>Please arrive at the haven on your check-in date and time</li>
                    <li>Bring a valid ID for verification</li>
                    <li>Complete the remaining balance payment upon check-in</li>
                    <li>Enjoy your stay!</li>
                </ol>";
        } else {
            $subject = "Booking Update - Staycation Haven";
            $statusBadge = "<div class='status-badge' style='background: #dc3545;'>❌ REJECTED</div>";
            $statusMessage = "<p>Unfortunately, your booking could not be approved at this time.</p>";
            $nextSteps = "
                <p><strong>What's Next?</strong></p>
                <ul>
                    <li>Your down payment will be refunded according to our policy</li>
                    <li>You can try booking again with different dates</li>
                    <li>Contact our support team if you have questions</li>
                </ul>";
        }

        $body = "
        <!DOCTYPE html>
        <html>
        <head>
            <style>
                body { font-family: Arial, sans-serif; color: #333; }
                .container { max-width: 600px; margin: 0 auto; padding: 20px; }
                .header { background: linear-gradient(135deg, #B8860B, #DAA520); color: white; padding: 20px; text-align: center; }
                .content { background: #f9f9f9; padding: 30px; }
                .booking-details { background: white; padding: 20px; margin: 20px 0; border-radius: 5px; }
                .detail-row { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #eee; }
                .detail-label { font-weight: bold; }
                .footer { background: #333; color: white; padding: 20px; text-align: center; font-size: 12px; }
                .status-badge { color: white; padding: 5px 15px; border-radius: 20px; display: inline-block; margin: 10px 0; }
            </style>
        </head>
        <body>
            <div class='container'>
                <div class='header'>
                    <h1>🏨 Booking Update</h1>
                    <p style='margin: 0; font-size: 16px;'>Staycation Haven</p>
                </div>

                <div class='content'>
                    <p>Dear " . htmlspecialchars($bookingData['guest_name']) . ",</p>

                    $statusMessage

                    $statusBadge

                    <div class='booking-details'>
                        <h3 style='margin-top: 0; color: #B8860B;'>Booking Details</h3>

                        <div class='detail-row'>
                            <span class='detail-label'>Booking ID:</span>
                            <span>" . htmlspecialchars($bookingData['booking_id']) . "</span>
                        </div>

                        <div class='detail-row'>
                            <span class='detail-label'>Haven:</span>
                            <span>" . htmlspecialchars($bookingData['haven_name']) . "</span>
                        </div>

                        <div class='detail-row'>
                            <span class='detail-label'>Check-in:</span>
                            <span>" . htmlspecialchars($bookingData['check_in_date']) . " at " . htmlspecialchars($bookingData['check_in_time']) . "</span>
                        </div>

                        <div class='detail-row'>
                            <span class='detail-label'>Check-out:</span>
                            <span>" . htmlspecialchars($bookingData['check_out_date']) . " at " . htmlspecialchars($bookingData['check_out_time']) . "</span>
                        </div>

                        <div class='detail-row' style='border-bottom: none; font-size: 18px; color: #B8860B;'>
                            <span class='detail-label'>Total Amount:</span>
                            <span>₱" . number_format($bookingData['total_amount'], 2) . "</span>
                        </div>
                    </div>

                    $nextSteps

                    <p>If you have any questions, please contact our support team.</p>

                    <p>Thank you for choosing Staycation Haven!</p>
                    <p><strong>The Staycation Haven Team</strong></p>
                </div>

                <div class='footer'>
                    <p>© 2024 Staycation Haven. All rights reserved.</p>
                    <p>This is an automated notification email.</p>
                </div>
            </div>
        </body>
        </html>";

        return $this->sendMail($bookingData['guest_email'], $bookingData['guest_name'], $subject, $body, true);
    }
}
?>