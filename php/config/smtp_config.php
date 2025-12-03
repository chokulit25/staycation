<?php
/**
 * SMTP Configuration for StaycationHaven
 * This now uses a more robust SMTP implementation
 */

require_once 'phpmailer_simple.php';

class SMTPMailer {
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
        $this->smtp_username = 'rocachoco3@gmail.com';
        $this->smtp_password = 'cpskplohaivxicwo';  // App password (spaces removed)
        $this->from_email = 'rocachoco3@gmail.com';
        $this->from_name = 'Staycation Haven';

        // TO USE REAL EMAIL SERVICE, uncomment and configure one of these:

        // For Gmail (requires App Password):
        // $this->smtp_host = 'smtp.gmail.com';
        // $this->smtp_port = 587;
        // $this->smtp_username = 'your-email@gmail.com';
        // $this->smtp_password = 'your-app-password';
        // $this->from_email = 'your-email@gmail.com';

        // For Outlook:
        // $this->smtp_host = 'smtp-mail.outlook.com';
        // $this->smtp_port = 587;
        // $this->smtp_username = 'your-email@outlook.com';
        // $this->smtp_password = 'your-password';
        // $this->from_email = 'your-email@outlook.com';

        // Alternative configurations for other providers:

        // For Outlook/Hotmail:
        // $this->smtp_host = 'smtp-mail.outlook.com';
        // $this->smtp_port = 587;

        // For Yahoo:
        // $this->smtp_host = 'smtp.mail.yahoo.com';
        // $this->smtp_port = 587;

        // For custom domain (contact your hosting provider):
        // $this->smtp_host = 'mail.yourdomain.com';
        // $this->smtp_port = 587;
    }

    public function sendEmail($to_email, $to_name, $subject, $body, $is_html = true) {
        try {
            // Create email headers
            $headers = [
                'MIME-Version: 1.0',
                'Content-Type: ' . ($is_html ? 'text/html' : 'text/plain') . '; charset=UTF-8',
                'From: ' . $this->from_name . ' <' . $this->from_email . '>',
                'Reply-To: ' . $this->from_email,
                'X-Mailer: PHP/' . phpversion(),
                'X-Priority: 3'
            ];

            // For SMTP authentication, we need to use a more advanced approach
            // This is a simplified version - for production, use PHPMailer or similar

            // Set PHP mail configuration for SMTP
            ini_set('SMTP', $this->smtp_host);
            ini_set('smtp_port', $this->smtp_port);
            ini_set('sendmail_from', $this->from_email);

            // Send the email
            $success = mail(
                $to_email,
                $subject,
                $body,
                implode("\r\n", $headers)
            );

            if ($success) {
                return ['success' => true, 'message' => 'Email sent successfully'];
            } else {
                // Try alternative method with sendmail
                return $this->sendWithSendmail($to_email, $subject, $body, $headers);
            }

        } catch (Exception $e) {
            error_log('Email error: ' . $e->getMessage());
            return ['success' => false, 'message' => 'Failed to send email: ' . $e->getMessage()];
        }
    }

    private function sendWithSendmail($to_email, $subject, $body, $headers) {
        try {
            // Alternative method using sendmail
            $sendmail_params = "-f" . $this->from_email;

            $success = mail(
                $to_email,
                $subject,
                $body,
                implode("\r\n", $headers),
                $sendmail_params
            );

            if ($success) {
                return ['success' => true, 'message' => 'Email sent via sendmail'];
            } else {
                return ['success' => false, 'message' => 'Failed to send email via sendmail'];
            }

        } catch (Exception $e) {
            return ['success' => false, 'message' => 'Sendmail failed: ' . $e->getMessage()];
        }
    }

    // Method to send password reset email
    public function sendPasswordResetEmail($email, $name, $resetToken) {
        // Use the SimplePHPMailer for better SMTP support
        $mailer = new SimplePHPMailer();
        return $mailer->sendPasswordResetEmail($email, $name, $resetToken);
    }

    // Method to send welcome email
    public function sendWelcomeEmail($email, $name) {
        // Use the SimplePHPMailer for better SMTP support
        $mailer = new SimplePHPMailer();
        return $mailer->sendWelcomeEmail($email, $name);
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

        return $this->sendEmail($bookingData['guest_email'], $bookingData['guest_name'], $subject, $body, true);
    }

    // Legacy method for backward compatibility
    public function sendPasswordResetEmailOld($email, $name, $resetToken) {
        $host = isset($_SERVER['HTTP_HOST']) ? $_SERVER['HTTP_HOST'] : 'localhost';
        $reset_link = "http://" . $host . "/reset-password.html?token=" . $resetToken;

        $subject = "Password Reset Request - Staycation Haven";

        $body = "
        <!DOCTYPE html>
        <html>
        <head>
            <style>
                body { font-family: Arial, sans-serif; color: #333; }
                .container { max-width: 600px; margin: 0 auto; padding: 20px; }
                .header { background: linear-gradient(135deg, #B8860B, #DAA520); color: white; padding: 20px; text-align: center; }
                .content { background: #f9f9f9; padding: 30px; }
                .button { display: inline-block; background: #B8860B; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; margin: 20px 0; }
                .footer { background: #333; color: white; padding: 20px; text-align: center; font-size: 12px; }
            </style>
        </head>
        <body>
            <div class='container'>
                <div class='header'>
                    <h1>🏨 Staycation Haven</h1>
                    <h2>Password Reset Request</h2>
                </div>

                <div class='content'>
                    <p>Hello " . htmlspecialchars($name) . ",</p>

                    <p>We received a request to reset your password for your Staycation Haven account.</p>

                    <p>Click the button below to reset your password:</p>

                    <a href='" . $reset_link . "' class='button'>Reset My Password</a>

                    <p>Or copy and paste this link into your browser:</p>
                    <p style='word-break: break-all; background: #eee; padding: 10px;'>" . $reset_link . "</p>

                    <p><strong>Important:</strong></p>
                    <ul>
                        <li>This link will expire in 1 hour for security reasons</li>
                        <li>If you didn't request this reset, please ignore this email</li>
                        <li>Your password will not change until you create a new one</li>
                    </ul>

                    <p>If you have any questions, please contact our support team.</p>

                    <p>Best regards,<br>The Staycation Haven Team</p>
                </div>

                <div class='footer'>
                    <p>© 2024 Staycation Haven. All rights reserved.</p>
                    <p>This is an automated message, please do not reply to this email.</p>
                </div>
            </div>
        </body>
        </html>";

        return $this->sendEmail($email, $name, $subject, $body, true);
    }
}
?>