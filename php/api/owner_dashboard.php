<?php
// Owner Dashboard API
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE');
header('Access-Control-Allow-Headers: Content-Type');

require_once __DIR__ . '/../config/database_mysql.php';

class OwnerDashboard {
    private $db;

    public function __construct() {
        $this->db = new MySQLCLI();
    }

    // Get dashboard statistics
    public function getDashboardStats() {
        try {
            $stats = [];

            // Today's Revenue
            $todayRevenue = $this->getTodayRevenue();
            $stats['todayRevenue'] = $todayRevenue;

            // Occupancy Rate
            $occupancyRate = $this->getOccupancyRate();
            $stats['occupancyRate'] = $occupancyRate;

            // Pending Approvals
            $pendingApprovals = $this->getPendingApprovals();
            $stats['pendingApprovals'] = $pendingApprovals;

            // Monthly Target Progress
            $monthlyTarget = $this->getMonthlyTargetProgress();
            $stats['monthlyTarget'] = $monthlyTarget;

            // Revenue Overview (last 7 months)
            $revenueOverview = $this->getRevenueOverview();
            $stats['revenueOverview'] = $revenueOverview;

            // Unit Occupancy Distribution
            $unitOccupancy = $this->getUnitOccupancy();
            $stats['unitOccupancy'] = $unitOccupancy;

            // Pending Payments
            $pendingPayments = $this->getPendingPayments();
            $stats['pendingPayments'] = $pendingPayments;

            // System Status
            $systemStatus = $this->getSystemStatus();
            $stats['systemStatus'] = $systemStatus;

            return ['success' => true, 'data' => $stats];

        } catch(Exception $e) {
            error_log("Dashboard stats error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Failed to fetch dashboard statistics'];
        }
    }

    private function getTodayRevenue() {
        // Get revenue from downpayments and guest assistance collections
        $query = "
            SELECT COALESCE(SUM(amount), 0) as today_revenue
            FROM (
                SELECT amount FROM payments
                WHERE DATE(verified_at) = CURDATE()
                AND status = 'verified'
                AND payment_type = 'downpayment'
                UNION ALL
                SELECT amount FROM payment_collections
                WHERE DATE(payment_date) = CURDATE()
                AND status = 'verified'
            ) AS combined_revenue
        ";

        $result = $this->db->queryWithColumns($query);
        if (!$result || !isset($result[0])) {
            return 0;
        }
        return isset($result[0]['today_revenue']) ? (float)$result[0]['today_revenue'] : 0;
    }

    // Get occupancy breakdown for today and this month
    public function getOccupancyBreakdown() {
        try {
            $breakdown = [
                'overall' => [
                    'today' => [
                        'occupied' => 0,
                        'total' => 0,
                        'percentage' => 0
                    ],
                    'month' => [
                        'percentage' => 0,
                        'total_occupied_days' => 0
                    ]
                ],
                'per_unit' => []
            ];

            // Get total havens
            $totalHavensQuery = "SELECT COUNT(*) as total FROM havens WHERE status != 'maintenance' AND status != 'deleted'";
            $totalHavens = $this->db->queryWithColumns($totalHavensQuery);
            $totalUnits = ($totalHavens && isset($totalHavens[0]['total'])) ? (int)$totalHavens[0]['total'] : 0;
            $breakdown['overall']['today']['total'] = $totalUnits;

            // Today's overall occupancy
            $todayOccupiedQuery = "
                SELECT COUNT(DISTINCT b.haven_id) as occupied
                FROM bookings b
                WHERE b.status IN ('checked_in', 'approved')
                AND CURDATE() BETWEEN b.check_in_date AND b.check_out_date
            ";
            $todayOccupied = $this->db->queryWithColumns($todayOccupiedQuery);
            $todayOccupiedCount = ($todayOccupied && isset($todayOccupied[0]['occupied'])) ? (int)$todayOccupied[0]['occupied'] : 0;
            $breakdown['overall']['today']['occupied'] = $todayOccupiedCount;
            $breakdown['overall']['today']['percentage'] = $totalUnits > 0 ? round(($todayOccupiedCount / $totalUnits) * 100, 1) : 0;

            // This month's average occupancy
            $daysInMonth = date('t');
            $monthOccupancyQuery = "
                SELECT COUNT(*) as total_occupied_days
                FROM (
                    SELECT DISTINCT b.haven_id, DATE(d.date) as day
                    FROM bookings b
                    CROSS JOIN (
                        SELECT DATE(CONCAT(YEAR(CURDATE()), '-', MONTH(CURDATE()), '-', d)) as date
                        FROM (
                            SELECT 1 as d UNION SELECT 2 UNION SELECT 3 UNION SELECT 4 UNION SELECT 5
                            UNION SELECT 6 UNION SELECT 7 UNION SELECT 8 UNION SELECT 9 UNION SELECT 10
                            UNION SELECT 11 UNION SELECT 12 UNION SELECT 13 UNION SELECT 14 UNION SELECT 15
                            UNION SELECT 16 UNION SELECT 17 UNION SELECT 18 UNION SELECT 19 UNION SELECT 20
                            UNION SELECT 21 UNION SELECT 22 UNION SELECT 23 UNION SELECT 24 UNION SELECT 25
                            UNION SELECT 26 UNION SELECT 27 UNION SELECT 28 UNION SELECT 29 UNION SELECT 30 UNION SELECT 31
                        ) days
                        WHERE d <= DAY(LAST_DAY(CURDATE()))
                    ) d
                    WHERE b.status IN ('checked_in', 'approved', 'checked_out')
                    AND DATE(d.date) BETWEEN b.check_in_date AND b.check_out_date
                    AND YEAR(d.date) = YEAR(CURDATE())
                    AND MONTH(d.date) = MONTH(CURDATE())
                ) as occupied_days
            ";
            $monthOccupancy = $this->db->queryWithColumns($monthOccupancyQuery);
            $totalOccupiedDays = ($monthOccupancy && isset($monthOccupancy[0]['total_occupied_days'])) ? (int)$monthOccupancy[0]['total_occupied_days'] : 0;
            $breakdown['overall']['month']['total_occupied_days'] = $totalOccupiedDays;
            $breakdown['overall']['month']['percentage'] = ($totalUnits * $daysInMonth) > 0 ? round(($totalOccupiedDays / ($totalUnits * $daysInMonth)) * 100, 1) : 0;

            // Per unit occupancy - Get all havens first
            $havensQuery = "SELECT id, name FROM havens WHERE status != 'maintenance' AND status != 'deleted' ORDER BY name";
            $havensResult = $this->db->queryWithColumns($havensQuery);

            if ($havensResult) {
                foreach ($havensResult as $haven) {
                    // Check today's status
                    $todayStatusQuery = "
                        SELECT COUNT(*) as is_occupied
                        FROM bookings
                        WHERE haven_id = ?
                        AND status IN ('checked_in', 'approved')
                        AND CURDATE() BETWEEN check_in_date AND check_out_date
                    ";
                    $todayStatus = $this->db->queryWithColumns($todayStatusQuery, [$haven['id']]);
                    $isOccupiedToday = ($todayStatus && isset($todayStatus[0]['is_occupied']) && $todayStatus[0]['is_occupied'] > 0);

                    // Count days occupied this month
                    $daysOccupiedQuery = "
                        SELECT COUNT(DISTINCT booking_date) as days_count
                        FROM (
                            SELECT DATE_ADD(b.check_in_date, INTERVAL seq.n DAY) as booking_date
                            FROM bookings b
                            CROSS JOIN (
                                SELECT 0 as n UNION SELECT 1 UNION SELECT 2 UNION SELECT 3 UNION SELECT 4
                                UNION SELECT 5 UNION SELECT 6 UNION SELECT 7 UNION SELECT 8 UNION SELECT 9
                                UNION SELECT 10 UNION SELECT 11 UNION SELECT 12 UNION SELECT 13 UNION SELECT 14
                                UNION SELECT 15 UNION SELECT 16 UNION SELECT 17 UNION SELECT 18 UNION SELECT 19
                                UNION SELECT 20 UNION SELECT 21 UNION SELECT 22 UNION SELECT 23 UNION SELECT 24
                                UNION SELECT 25 UNION SELECT 26 UNION SELECT 27 UNION SELECT 28 UNION SELECT 29
                                UNION SELECT 30
                            ) seq
                            WHERE b.haven_id = ?
                            AND b.status IN ('checked_in', 'approved', 'checked_out')
                            AND DATE_ADD(b.check_in_date, INTERVAL seq.n DAY) <= b.check_out_date
                            AND YEAR(DATE_ADD(b.check_in_date, INTERVAL seq.n DAY)) = YEAR(CURDATE())
                            AND MONTH(DATE_ADD(b.check_in_date, INTERVAL seq.n DAY)) = MONTH(CURDATE())
                        ) as occupied_dates
                    ";
                    $daysOccupied = $this->db->queryWithColumns($daysOccupiedQuery, [$haven['id']]);
                    $daysCount = ($daysOccupied && isset($daysOccupied[0]['days_count'])) ? (int)$daysOccupied[0]['days_count'] : 0;
                    $monthPercentage = $daysInMonth > 0 ? round(($daysCount / $daysInMonth) * 100, 1) : 0;

                    $breakdown['per_unit'][] = [
                        'unit_name' => $haven['name'],
                        'today_status' => $isOccupiedToday ? 'Occupied' : 'Available',
                        'days_occupied' => $daysCount,
                        'month_percentage' => $monthPercentage
                    ];
                }
            }

            return ['success' => true, 'data' => $breakdown];
        } catch (Exception $e) {
            error_log("Error getting occupancy breakdown: " . $e->getMessage());
            return ['success' => false, 'message' => 'Failed to get occupancy breakdown'];
        }
    }

    // Get target breakdown - overall and per unit
    public function getTargetBreakdown() {
        try {
            // Get monthly target
            $targetQuery = "
                SELECT target_amount
                FROM monthly_targets
                WHERE year = YEAR(CURDATE()) AND month = MONTH(CURDATE())
                LIMIT 1
            ";
            $targetResult = $this->db->queryWithColumns($targetQuery);
            $monthlyTarget = $targetResult ? (float)$targetResult[0]['target_amount'] : 125000;

            // Get current month revenue
            $revenueQuery = "
                SELECT COALESCE(SUM(amount), 0) as month_revenue
                FROM (
                    SELECT amount FROM payments
                    WHERE YEAR(verified_at) = YEAR(CURDATE())
                    AND MONTH(verified_at) = MONTH(CURDATE())
                    AND status = 'verified'
                    AND payment_type = 'downpayment'
                    UNION ALL
                    SELECT amount FROM payment_collections
                    WHERE YEAR(payment_date) = YEAR(CURDATE())
                    AND MONTH(payment_date) = MONTH(CURDATE())
                    AND status = 'verified'
                ) AS combined_revenue
            ";
            $revenueResult = $this->db->queryWithColumns($revenueQuery);
            $currentRevenue = isset($revenueResult[0]['month_revenue']) ? (float)$revenueResult[0]['month_revenue'] : 0;
            $overallPercentage = $monthlyTarget > 0 ? round(($currentRevenue / $monthlyTarget) * 100, 1) : 0;

            $breakdown = [
                'overall' => [
                    'target' => $monthlyTarget,
                    'current' => $currentRevenue,
                    'percentage' => $overallPercentage
                ],
                'per_unit' => []
            ];

            // Get all havens
            $havensQuery = "SELECT id, name FROM havens WHERE status != 'maintenance' AND status != 'deleted' ORDER BY name";
            $havensResult = $this->db->queryWithColumns($havensQuery);

            if ($havensResult) {
                foreach ($havensResult as $haven) {
                    // Get revenue from bookings for this haven
                    $unitRevenueQuery = "
                        SELECT COALESCE(SUM(p.amount), 0) as unit_revenue, COUNT(DISTINCT b.id) as booking_count
                        FROM bookings b
                        LEFT JOIN payments p ON p.booking_id = b.id AND p.status = 'verified' AND p.payment_type = 'downpayment'
                        WHERE b.haven_id = ?
                        AND YEAR(b.created_at) = YEAR(CURDATE())
                        AND MONTH(b.created_at) = MONTH(CURDATE())
                    ";
                    $unitRevenue = $this->db->queryWithColumns($unitRevenueQuery, [$haven['id']]);
                    $revenue = ($unitRevenue && isset($unitRevenue[0]['unit_revenue'])) ? (float)$unitRevenue[0]['unit_revenue'] : 0;
                    $bookingCount = ($unitRevenue && isset($unitRevenue[0]['booking_count'])) ? (int)$unitRevenue[0]['booking_count'] : 0;

                    // Get collections for this haven
                    $collectionsQuery = "
                        SELECT COALESCE(SUM(pc.amount), 0) as collections
                        FROM payment_collections pc
                        JOIN bookings b ON pc.booking_id = b.id
                        WHERE b.haven_id = ?
                        AND YEAR(pc.payment_date) = YEAR(CURDATE())
                        AND MONTH(pc.payment_date) = MONTH(CURDATE())
                        AND pc.status = 'verified'
                    ";
                    $collections = $this->db->queryWithColumns($collectionsQuery, [$haven['id']]);
                    $collectionAmount = ($collections && isset($collections[0]['collections'])) ? (float)$collections[0]['collections'] : 0;

                    $totalRevenue = $revenue + $collectionAmount;
                    $percentage = $monthlyTarget > 0 ? round(($totalRevenue / $monthlyTarget) * 100, 1) : 0;

                    $breakdown['per_unit'][] = [
                        'unit_name' => $haven['name'],
                        'revenue' => $totalRevenue,
                        'bookings' => $bookingCount,
                        'percentage' => $percentage
                    ];
                }
            }

            return ['success' => true, 'data' => $breakdown];
        } catch (Exception $e) {
            error_log("Error getting target breakdown: " . $e->getMessage());
            return ['success' => false, 'message' => 'Failed to get target breakdown'];
        }
    }

    // Get revenue breakdown for today and this month
    public function getRevenueBreakdown() {
        try {
            $breakdown = [
                'today' => [
                    'downpayments' => 0,
                    'collections' => 0,
                    'total' => 0
                ],
                'month' => [
                    'downpayments' => 0,
                    'collections' => 0,
                    'total' => 0
                ]
            ];

            // Today's downpayments
            $todayDownQuery = "
                SELECT COALESCE(SUM(amount), 0) as total
                FROM payments
                WHERE DATE(verified_at) = CURDATE()
                AND status = 'verified'
                AND payment_type = 'downpayment'
            ";
            $result = $this->db->queryWithColumns($todayDownQuery);
            $breakdown['today']['downpayments'] = isset($result[0]['total']) ? (float)$result[0]['total'] : 0;

            // Today's collections
            $todayCollQuery = "
                SELECT COALESCE(SUM(amount), 0) as total
                FROM payment_collections
                WHERE DATE(payment_date) = CURDATE()
                AND status = 'verified'
            ";
            $result = $this->db->queryWithColumns($todayCollQuery);
            $breakdown['today']['collections'] = isset($result[0]['total']) ? (float)$result[0]['total'] : 0;

            $breakdown['today']['total'] = $breakdown['today']['downpayments'] + $breakdown['today']['collections'];

            // This month's downpayments
            $monthDownQuery = "
                SELECT COALESCE(SUM(amount), 0) as total
                FROM payments
                WHERE YEAR(verified_at) = YEAR(CURDATE())
                AND MONTH(verified_at) = MONTH(CURDATE())
                AND status = 'verified'
                AND payment_type = 'downpayment'
            ";
            $result = $this->db->queryWithColumns($monthDownQuery);
            $breakdown['month']['downpayments'] = isset($result[0]['total']) ? (float)$result[0]['total'] : 0;

            // This month's collections
            $monthCollQuery = "
                SELECT COALESCE(SUM(amount), 0) as total
                FROM payment_collections
                WHERE YEAR(payment_date) = YEAR(CURDATE())
                AND MONTH(payment_date) = MONTH(CURDATE())
                AND status = 'verified'
            ";
            $result = $this->db->queryWithColumns($monthCollQuery);
            $breakdown['month']['collections'] = isset($result[0]['total']) ? (float)$result[0]['total'] : 0;

            $breakdown['month']['total'] = $breakdown['month']['downpayments'] + $breakdown['month']['collections'];

            return ['success' => true, 'data' => $breakdown];
        } catch (Exception $e) {
            error_log("Error getting revenue breakdown: " . $e->getMessage());
            return ['success' => false, 'message' => 'Failed to get revenue breakdown'];
        }
    }

    private function getOccupancyRate() {
        // Get total havens
        $totalHavensQuery = "SELECT COUNT(*) as total FROM havens WHERE status != 'maintenance'";
        $totalHavens = $this->db->queryWithColumns($totalHavensQuery);
        $total = ($totalHavens && isset($totalHavens[0]['total'])) ? $totalHavens[0]['total'] : 0;

        if ($total == 0) return 0;

        // Get occupied havens (bookings for today)
        $occupiedQuery = "
            SELECT COUNT(DISTINCT b.haven_id) as occupied
            FROM bookings b
            WHERE b.status IN ('checked_in', 'approved')
            AND CURDATE() BETWEEN b.check_in_date AND b.check_out_date
        ";

        $occupied = $this->db->queryWithColumns($occupiedQuery);
        $occupiedCount = ($occupied && isset($occupied[0]['occupied'])) ? $occupied[0]['occupied'] : 0;

        return round(($occupiedCount / $total) * 100, 1);
    }

    private function getPendingApprovals() {
        $query = "SELECT COUNT(*) as pending FROM bookings WHERE status = 'pending'";
        $result = $this->db->queryWithColumns($query);
        return !empty($result) && isset($result[0]['pending']) ? (int)$result[0]['pending'] : 0;
    }

    private function getMonthlyTargetProgress() {
        // Get monthly target from database (with fallback if table doesn't exist)
        try {
            $targetQuery = "
                SELECT target_amount
                FROM monthly_targets
                WHERE year = YEAR(CURDATE()) AND month = MONTH(CURDATE())
                LIMIT 1
            ";

            $targetResult = $this->db->queryWithColumns($targetQuery);
            $monthlyTarget = $targetResult ? (float)$targetResult[0]['target_amount'] : 125000; // Default fallback
        } catch (Exception $e) {
            // Table doesn't exist or other error - use default
            error_log("Monthly targets table error: " . $e->getMessage());
            $monthlyTarget = 125000; // Default fallback
        }

        $query = "
            SELECT COALESCE(SUM(p.amount), 0) as month_revenue
            FROM payments p
            WHERE MONTH(p.verified_at) = MONTH(CURDATE())
            AND YEAR(p.verified_at) = YEAR(CURDATE())
            AND p.status = 'verified'
            AND p.payment_type IN ('downpayment', 'balance')
        ";

        $result = $this->db->queryWithColumns($query);
        $monthRevenue = ($result && isset($result[0]['month_revenue'])) ? (float)$result[0]['month_revenue'] : 0;

        return [
            'current' => $monthRevenue,
            'target' => $monthlyTarget,
            'percentage' => $monthlyTarget > 0 ? round(($monthRevenue / $monthlyTarget) * 100, 1) : 0
        ];
    }

    // Get current monthly target
    public function getMonthlyTarget() {
        try {
            // Check if monthly_targets table exists
            $tableCheckQuery = "SHOW TABLES LIKE 'monthly_targets'";
            $tableExists = $this->db->queryWithColumns($tableCheckQuery);

            if (!$tableExists || count($tableExists) == 0) {
                // Table doesn't exist - return default
                return [
                    'success' => true,
                    'target' => 125000.00,
                    'year' => (int)date('Y'),
                    'month' => (int)date('n'),
                    'table_missing' => true
                ];
            }

            $query = "
                SELECT target_amount, year, month
                FROM monthly_targets
                WHERE year = YEAR(CURDATE()) AND month = MONTH(CURDATE())
                LIMIT 1
            ";

            $result = $this->db->queryWithColumns($query);

            if ($result && count($result) > 0) {
                return [
                    'success' => true,
                    'target' => (float)$result[0]['target_amount'],
                    'year' => (int)$result[0]['year'],
                    'month' => (int)$result[0]['month']
                ];
            } else {
                // Return default if no target set
                return [
                    'success' => true,
                    'target' => 125000.00,
                    'year' => (int)date('Y'),
                    'month' => (int)date('n')
                ];
            }
        } catch(Exception $e) {
            error_log("Get monthly target error: " . $e->getMessage());
            // Return default instead of error
            return [
                'success' => true,
                'target' => 125000.00,
                'year' => (int)date('Y'),
                'month' => (int)date('n'),
                'error' => true
            ];
        }
    }

    // Set monthly target
    public function deleteMonthlyTarget($userId = 1) {
        try {
            $year = (int)date('Y');
            $month = (int)date('n');

            // Delete target for current month
            $deleteQuery = "DELETE FROM monthly_targets WHERE year = ? AND month = ?";
            $result = $this->db->execute($deleteQuery, [$year, $month]);

            if ($result) {
                return [
                    'success' => true,
                    'message' => 'Monthly target deleted successfully'
                ];
            } else {
                return ['success' => false, 'message' => 'Failed to delete monthly target'];
            }
        } catch(Exception $e) {
            error_log("Delete monthly target error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Database error: ' . $e->getMessage()];
        }
    }

    public function setMonthlyTarget($targetAmount, $userId = 1) {
        try {
            if ($targetAmount < 1000) {
                return ['success' => false, 'message' => 'Target amount must be at least ₱1,000'];
            }

            // Check if monthly_targets table exists, create it if not
            $tableCheckQuery = "SHOW TABLES LIKE 'monthly_targets'";
            $tableExists = $this->db->queryWithColumns($tableCheckQuery);

            if (!$tableExists || count($tableExists) == 0) {
                // Create the table
                $createTableQuery = "
                    CREATE TABLE `monthly_targets` (
                        `id` int(11) NOT NULL AUTO_INCREMENT,
                        `year` int(4) NOT NULL,
                        `month` int(2) NOT NULL,
                        `target_amount` decimal(10,2) NOT NULL,
                        `created_by` int(11) NOT NULL,
                        `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
                        `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                        PRIMARY KEY (`id`),
                        UNIQUE KEY `year_month` (`year`, `month`)
                    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
                ";

                $this->db->execute($createTableQuery, []);
            }

            $year = (int)date('Y');
            $month = (int)date('n');

            $query = "
                INSERT INTO monthly_targets (year, month, target_amount, created_by)
                VALUES (?, ?, ?, ?)
                ON DUPLICATE KEY UPDATE
                target_amount = VALUES(target_amount),
                updated_at = CURRENT_TIMESTAMP
            ";

            $result = $this->db->execute($query, [$year, $month, $targetAmount, $userId]);

            if ($result) {
                return [
                    'success' => true,
                    'message' => 'Monthly target updated successfully',
                    'target' => (float)$targetAmount
                ];
            } else {
                return ['success' => false, 'message' => 'Failed to update monthly target'];
            }

        } catch(Exception $e) {
            error_log("Set monthly target error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Database error: ' . $e->getMessage()];
        }
    }

    private function getRevenueOverview() {
        // Get revenue data for the last 7 months
        $query = "
            SELECT
                DATE_FORMAT(p.verified_at, '%Y-%m') as month,
                DATE_FORMAT(p.verified_at, '%b') as month_short,
                COALESCE(SUM(p.amount), 0) as revenue
            FROM payments p
            WHERE p.verified_at >= DATE_SUB(CURDATE(), INTERVAL 6 MONTH)
            AND p.status = 'verified'
            AND p.payment_type IN ('downpayment', 'balance')
            GROUP BY DATE_FORMAT(p.verified_at, '%Y-%m'), DATE_FORMAT(p.verified_at, '%b')
            ORDER BY month ASC
        ";

        $result = $this->db->queryWithColumns($query);

        // Create array for last 7 months including current month
        $revenueData = [];
        $months = [];

        // Generate last 7 months labels
        for ($i = 6; $i >= 0; $i--) {
            $month = date('M', strtotime("-$i months"));
            $yearMonth = date('Y-m', strtotime("-$i months"));
            $months[] = $month;
            $revenueData[$month] = 0; // Initialize with 0
        }

        // Fill in actual revenue data
        foreach($result as $row) {
            $revenueData[$row['month_short']] = (float)$row['revenue'];
        }

        return [
            'months' => $months,
            'data' => array_values($revenueData)
        ];
    }

    private function getUnitOccupancy() {
        // Get haven status distribution
        $query = "
            SELECT
                CASE
                    WHEN h.id IN (
                        SELECT DISTINCT b.haven_id
                        FROM bookings b
                        WHERE b.status IN ('checked_in', 'approved')
                        AND CURDATE() BETWEEN b.check_in_date AND b.check_out_date
                    ) THEN 'occupied'
                    WHEN h.status = 'maintenance' THEN 'maintenance'
                    ELSE 'available'
                END as status,
                COUNT(*) as count
            FROM havens h
            GROUP BY status
        ";

        $result = $this->db->queryWithColumns($query);

        // Initialize with zeros
        $occupancy = [
            'occupied' => 0,
            'available' => 0,
            'maintenance' => 0
        ];

        // Fill in actual counts
        if ($result) {
            foreach($result as $row) {
                if (isset($row['status']) && isset($row['count'])) {
                    $occupancy[$row['status']] = (int)$row['count'];
                }
            }
        }

        // Return in format expected by chart (array of values in order)
        return [
            'data' => [
                $occupancy['occupied'],
                $occupancy['available'],
                $occupancy['maintenance']
            ],
            'labels' => ['Occupied', 'Available', 'Maintenance'],
            'counts' => $occupancy
        ];
    }

    private function getPendingPayments() {
        $query = "SELECT COUNT(*) as pending FROM payments WHERE status = 'pending'";
        $result = $this->db->queryWithColumns($query);
        return ($result && isset($result[0]['pending'])) ? (int)$result[0]['pending'] : 0;
    }

    private function getSystemStatus() {
        // Get various system metrics
        $totalUsers = $this->db->queryWithColumns("SELECT COUNT(*) as count FROM users WHERE status = 'active'")[0]['count'];
        $totalBookings = $this->db->queryWithColumns("SELECT COUNT(*) as count FROM bookings WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)")[0]['count'];
        $totalHavens = $this->db->queryWithColumns("SELECT COUNT(*) as count FROM havens")[0]['count'];

        return [
            'totalUsers' => (int)$totalUsers,
            'totalBookings' => (int)$totalBookings,
            'totalHavens' => (int)$totalHavens,
            'uptime' => '99.9%', // This could be calculated based on logs
            'lastBackup' => date('Y-m-d H:i:s') // This could be from backup logs
        ];
    }
}

// Handle API requests
try {
    $dashboard = new OwnerDashboard();
    $action = $_GET['action'] ?? '';

    switch($action) {
        case 'stats':
            $result = $dashboard->getDashboardStats();
            break;

        case 'revenue_breakdown':
            $result = $dashboard->getRevenueBreakdown();
            break;

        case 'occupancy_breakdown':
            $result = $dashboard->getOccupancyBreakdown();
            break;

        case 'target_breakdown':
            $result = $dashboard->getTargetBreakdown();
            break;

        case 'get_target':
            $result = $dashboard->getMonthlyTarget();
            break;

        case 'set_target':
            $data = json_decode(file_get_contents('php://input'), true) ?: $_POST;
            $targetAmount = $data['target_amount'] ?? null;
            $userId = $data['user_id'] ?? 1; // Default to user ID 1 (owner)

            if (!$targetAmount) {
                $result = ['success' => false, 'message' => 'Target amount is required'];
            } else {
                $result = $dashboard->setMonthlyTarget($targetAmount, $userId);
            }
            break;

        case 'delete_target':
            $data = json_decode(file_get_contents('php://input'), true) ?: $_POST;
            $userId = $data['user_id'] ?? 1;
            $result = $dashboard->deleteMonthlyTarget($userId);
            break;

        default:
            $result = ['success' => false, 'message' => 'Invalid action'];
            break;
    }

    echo json_encode($result);

} catch (Exception $e) {
    error_log("Owner Dashboard API error: " . $e->getMessage());
    echo json_encode(['success' => false, 'message' => 'Server error occurred']);
}
?>