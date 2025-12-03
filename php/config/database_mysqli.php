<?php
/**
 * Database Configuration for StaycationHaven using MySQLi
 * Fallback for when PDO MySQL is not available
 */

class DatabaseMySQLi {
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
            // Check if MySQLi extension is loaded
            if (!extension_loaded('mysqli')) {
                throw new Exception("MySQLi extension is not loaded");
            }

            $this->conn = new mysqli($this->host, $this->username, $this->password, $this->db_name, $this->port);

            // Check connection
            if ($this->conn->connect_error) {
                throw new Exception("Connection failed: " . $this->conn->connect_error);
            }

            // Set charset
            $this->conn->set_charset("utf8mb4");

        } catch(Exception $exception) {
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
        if ($this->conn) {
            $this->conn->close();
        }
    }

    // Prepare statement wrapper for MySQLi
    public function prepare($query) {
        if (!$this->conn) {
            $this->getConnection();
        }
        return $this->conn->prepare($query);
    }

    // Execute query wrapper
    public function query($query) {
        if (!$this->conn) {
            $this->getConnection();
        }
        return $this->conn->query($query);
    }

    // Get last insert ID
    public function lastInsertId() {
        return $this->conn->insert_id;
    }

    // Get affected rows
    public function affectedRows() {
        return $this->conn->affected_rows;
    }

    // Escape string
    public function escape($string) {
        if (!$this->conn) {
            $this->getConnection();
        }
        return $this->conn->real_escape_string($string);
    }
}
?>