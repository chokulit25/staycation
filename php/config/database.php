<?php
/**
 * Database Configuration for StaycationHaven
 * Configure these settings according to your XAMPP setup
 */

if (!class_exists('Database')) {
class Database {
    // Database credentials for XAMPP (default settings)
    private $host = "localhost";
    private $db_name = "staycation_haven";
    private $username = "root";
    private $password = ""; // XAMPP default has no password
    private $port = "3306"; // Default MySQL port
    public $conn;

    // Get database connection
    public function getConnection() {
        $this->conn = null;

        try {
            $this->conn = new PDO(
                "mysql:host=" . $this->host . ";port=" . $this->port . ";dbname=" . $this->db_name,
                $this->username,
                $this->password
            );

            // Set PDO attributes
            $this->conn->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
            $this->conn->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
            $this->conn->exec("set names utf8mb4");

        } catch(PDOException $exception) {
            error_log("Database connection error: " . $exception->getMessage());
            throw new Exception("Database connection failed. Please check your configuration.");
        }

        return $this->conn;
    }

    // Test database connection
    public function testConnection() {
        try {
            $connection = $this->getConnection();
            return $connection !== null;
        } catch(Exception $e) {
            return false;
        }
    }

    // Close database connection
    public function closeConnection() {
        $this->conn = null;
    }
}
}

// Global database configuration constants
if (!defined('DB_HOST')) define('DB_HOST', 'localhost');
if (!defined('DB_NAME')) define('DB_NAME', 'staycation_haven');
if (!defined('DB_USER')) define('DB_USER', 'root');
if (!defined('DB_PASS')) define('DB_PASS', '');
if (!defined('DB_PORT')) define('DB_PORT', '3306');

// Application configuration
if (!defined('APP_NAME')) define('APP_NAME', 'Staycation Haven');
if (!defined('APP_VERSION')) define('APP_VERSION', '1.0.0');
if (!defined('APP_ENV')) define('APP_ENV', 'development'); // development, production

// Security configuration
if (!defined('JWT_SECRET')) define('JWT_SECRET', 'your-secret-key-change-this-in-production');
if (!defined('JWT_ALGORITHM')) define('JWT_ALGORITHM', 'HS256');
if (!defined('SESSION_TIMEOUT')) define('SESSION_TIMEOUT', 7200); // 2 hours in seconds

// File upload configuration
if (!defined('UPLOAD_MAX_SIZE')) define('UPLOAD_MAX_SIZE', 10 * 1024 * 1024); // 10MB
if (!defined('UPLOAD_PATH')) define('UPLOAD_PATH', '../uploads/');
if (!defined('ALLOWED_IMAGE_TYPES')) define('ALLOWED_IMAGE_TYPES', ['jpg', 'jpeg', 'png', 'gif']);

// API configuration
if (!defined('API_VERSION')) define('API_VERSION', 'v1');
if (!defined('API_RATE_LIMIT')) define('API_RATE_LIMIT', 100); // requests per hour per IP

// Email configuration (for notifications)
define('SMTP_HOST', 'localhost');
define('SMTP_PORT', 587);
define('SMTP_USERNAME', '');
define('SMTP_PASSWORD', '');
define('FROM_EMAIL', 'noreply@staycationhaven.com');
define('FROM_NAME', 'Staycation Haven');

// Timezone
date_default_timezone_set('Asia/Manila');

// Error reporting (disable in production)
if (APP_ENV === 'development') {
    error_reporting(E_ALL);
    ini_set('display_errors', 1);
} else {
    error_reporting(0);
    ini_set('display_errors', 0);
}
?>