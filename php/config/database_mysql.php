<?php
/**
 * MySQL Database wrapper using command line tools
 * Works when PHP MySQL extensions are not available
 */

class MySQLCLI {
    private $host = "localhost";
    private $port = "3306";
    private $database = "staycation_haven";
    private $username = "root";
    private $password = "";
    private $mysqlPath = "C:\\xampppp\\mysql\\bin\\mysql.exe";

    public function __construct() {
        // Check if MySQL executable exists
        if (!file_exists($this->mysqlPath)) {
            throw new Exception("MySQL executable not found at: " . $this->mysqlPath);
        }
    }

    /**
     * Execute a MySQL query and return results
     */
    public function query($sql, $params = []) {
        // Escape parameters to prevent SQL injection
        $escapedParams = [];
        foreach ($params as $param) {
            $escapedParams[] = $this->escapeString($param);
        }

        // Replace placeholders with escaped values
        // Use a safer approach: replace each ? one at a time, preventing re-replacement
        $query = '';
        $sqlParts = explode('?', $sql);

        for ($i = 0; $i < count($sqlParts); $i++) {
            $query .= $sqlParts[$i];

            // Add parameter if we have one for this position
            if ($i < count($escapedParams)) {
                $query .= "'" . $escapedParams[$i] . "'";
            }
        }

        // Log the final query for debugging
        error_log("=== FINAL SQL QUERY ===");
        error_log(substr($query, 0, 500)); // Log first 500 chars
        if (strlen($query) > 500) {
            error_log("... (query truncated, total length: " . strlen($query) . ")");
        }

        // Create temporary SQL file
        $tempFile = tempnam(sys_get_temp_dir(), 'mysql_query_');
        file_put_contents($tempFile, $query . ';');

        // Execute MySQL command
        $command = sprintf(
            '"%s" --host=%s --port=%s --user=%s --password=%s --database=%s --batch --raw --skip-column-names < "%s" 2>&1',
            $this->mysqlPath,
            $this->host,
            $this->port,
            $this->username,
            $this->password ? $this->password : '""',
            $this->database,
            $tempFile
        );

        $output = shell_exec($command);
        unlink($tempFile);

        if ($output && strpos($output, 'ERROR') !== false) {
            error_log("=== MySQL ERROR OUTPUT ===");
            error_log($output);
            throw new Exception("MySQL Error: " . $output);
        }

        return $this->parseOutput($output);
    }

    /**
     * Parse MySQL output into array format
     */
    private function parseOutput($output) {
        if (empty($output) || empty(trim($output))) {
            return [];
        }

        $lines = explode("\n", trim($output));
        $results = [];

        foreach ($lines as $line) {
            if (empty(trim($line))) continue;

            $fields = explode("\t", $line);
            $results[] = $fields;
        }

        return $results;
    }

    /**
     * Get column names for a query
     */
    public function queryWithColumns($sql, $params = []) {
        // Extract column names from the SELECT statement
        $columnNames = $this->extractColumnNames($sql);

        $results = $this->query($sql, $params);
        $formattedResults = [];

        foreach ($results as $row) {
            $assocRow = [];
            for ($i = 0; $i < count($columnNames) && $i < count($row); $i++) {
                $assocRow[$columnNames[$i]] = $row[$i];
            }
            $formattedResults[] = $assocRow;
        }

        return $formattedResults;
    }

    /**
     * Extract column names from SELECT statement
     */
    private function extractColumnNames($sql) {
        // Improved regex to handle JOIN clauses - extract everything between SELECT and FROM
        if (preg_match('/SELECT\s+(.*?)\s+FROM\s+/is', $sql, $matches)) {
            $columnsPart = trim($matches[1]);

            if (trim($columnsPart) === '*') {
                // Determine table from FROM clause
                if (preg_match('/FROM\s+`?(\w+)`?/i', $sql, $tableMatches)) {
                    $tableName = $tableMatches[1];
                    switch ($tableName) {
                        case 'password_resets':
                            return ['id', 'email', 'token', 'expires_at', 'created_at'];
                        case 'havens':
                            return ['id', 'name', 'tower', 'floor', 'view_type', 'weekday_rate_6h', 'weekday_rate_10h', 'weekday_rate_21h', 'weekend_rate_21h', 'amenities', 'status', 'owner_id', 'owner_name', 'images', 'video_url', 'created_at', 'updated_at', 'checkin_6h', 'checkin_10h', 'checkin_21h', 'color', 'needs_cleaning', 'assigned_by_csr_id', 'promo_active', 'promo_original_price', 'promo_end_time'];
                        case 'monthly_targets':
                            return ['id', 'year', 'month', 'target_amount', 'created_by', 'created_at', 'updated_at'];
                        case 'activity_logs':
                            return ['id', 'user_id', 'action_type', 'action_description', 'target_type', 'target_id', 'ip_address', 'created_at'];
                        case 'bookings':
                            return ['id', 'booking_id', 'user_id', 'haven_id', 'guest_name', 'guest_email', 'guest_phone', 'check_in_date', 'check_in_time', 'check_out_date', 'check_out_time', 'duration_type', 'guest_count', 'base_amount', 'extra_guest_fee', 'security_deposit', 'total_amount', 'downpayment', 'remaining_balance', 'special_requests', 'payment_proof', 'status', 'created_at', 'updated_at', 'cleaning_status', 'assigned_cleaner_id'];
                        case 'payment_collections':
                            return ['id', 'collection_id', 'booking_id', 'guest_name', 'amount', 'payment_mode', 'payment_time', 'payment_date', 'photo_path', 'notes', 'collected_by', 'status', 'created_at', 'updated_at'];
                        case 'assistance_entries':
                            return ['id', 'entry_id', 'user_id', 'start_time', 'end_time', 'total_hours', 'guest_events', 'notes', 'entry_date', 'status', 'created_at', 'updated_at'];
                        case 'deliverables':
                            return ['id', 'booking_id', 'item_name', 'item_price', 'quantity', 'status', 'completed_at', 'created_at', 'updated_at'];
                        case 'inventory':
                            return ['id', 'item_name', 'category', 'current_stock', 'minimum_stock', 'unit_type', 'status', 'last_restocked', 'created_at', 'updated_at'];
                        case 'inventory_transactions':
                            return ['id', 'inventory_id', 'transaction_type', 'quantity', 'previous_stock', 'new_stock', 'notes', 'performed_by', 'created_at'];
                        case 'users':
                        default:
                            return ['id', 'email', 'password', 'full_name', 'phone', 'role', 'status', 'created_at', 'updated_at'];
                    }
                }
                // Default fallback
                return ['id', 'email', 'full_name', 'phone', 'role', 'status', 'created_at', 'updated_at'];
            }

            // Remove line breaks and extra spaces from columns part
            $columnsPart = preg_replace('/\s+/', ' ', $columnsPart);

            // Split by comma and clean up
            $columns = explode(',', $columnsPart);
            $columnNames = [];

            foreach ($columns as $col) {
                $col = trim($col);

                // Skip empty columns
                if (empty($col)) continue;

                // Handle aliases (AS keyword) - take the alias name
                if (preg_match('/\s+AS\s+(\w+)$/i', $col, $matches)) {
                    $col = $matches[1];
                } elseif (preg_match('/\s+as\s+(\w+)$/i', $col, $matches)) {
                    $col = $matches[1];
                }
                // Remove table prefixes if no alias (e.g., b.booking_id -> booking_id)
                elseif (preg_match('/^[a-z]+\.(\w+)$/i', $col, $matches)) {
                    $col = $matches[1];
                }
                // Handle functions with aliases like COALESCE(...) as column_name
                elseif (preg_match('/\)\s+as\s+(\w+)$/i', $col, $matches)) {
                    $col = $matches[1];
                }
                // Handle functions with aliases like COALESCE(...) AS column_name
                elseif (preg_match('/\)\s+AS\s+(\w+)$/i', $col, $matches)) {
                    $col = $matches[1];
                }
                // Handle functions without aliases
                elseif (preg_match('/(\w+)\([^)]*\)$/', $col, $matches)) {
                    // Extract function name as column name if no alias
                    $col = strtolower($matches[1]);
                }

                $columnNames[] = trim($col);
            }

            return $columnNames;
        }

        return ['col1', 'col2', 'col3', 'col4', 'col5']; // fallback
    }

    /**
     * Execute INSERT and return last insert ID
     */
    public function insert($sql, $params = []) {
        $this->query($sql, $params);

        // Get last insert ID
        $result = $this->query("SELECT LAST_INSERT_ID()");
        return isset($result[0][0]) ? (int)$result[0][0] : 0;
    }

    /**
     * Execute UPDATE/DELETE and return affected rows
     */
    public function execute($sql, $params = []) {
        $this->query($sql, $params);

        // Get affected rows (this is approximate)
        return 1; // MySQL CLI doesn't easily return affected rows
    }

    /**
     * Simple string escaping
     */
    public function escapeString($string) {
        // Handle NULL values
        if ($string === null) {
            return '';
        }

        // Convert to string if not already
        $string = (string)$string;

        // Escape backslashes first
        $string = str_replace('\\', '\\\\', $string);

        // Escape single quotes
        $string = str_replace("'", "\\'", $string);

        // Escape double quotes
        $string = str_replace('"', '\\"', $string);

        // Escape null bytes
        $string = str_replace("\0", "\\0", $string);

        return $string;
    }

    /**
     * Extract table name from SQL (simple implementation)
     */
    private function extractTableName($sql) {
        if (preg_match('/FROM\s+`?(\w+)`?/i', $sql, $matches)) {
            return $matches[1];
        }
        if (preg_match('/INTO\s+`?(\w+)`?/i', $sql, $matches)) {
            return $matches[1];
        }
        if (preg_match('/UPDATE\s+`?(\w+)`?/i', $sql, $matches)) {
            return $matches[1];
        }
        return 'users'; // fallback
    }

    /**
     * Test database connection
     */
    public function testConnection() {
        try {
            $result = $this->query("SELECT 1");
            return true;
        } catch (Exception $e) {
            return false;
        }
    }

    /**
     * Check if database exists
     */
    public function databaseExists() {
        try {
            $result = $this->query("SELECT DATABASE()");
            return !empty($result);
        } catch (Exception $e) {
            return false;
        }
    }
}

// Create alias for compatibility
class_alias('MySQLCLI', 'Database');
?>