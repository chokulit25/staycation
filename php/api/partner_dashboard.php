<?php
// Partner Dashboard API
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE');
header('Access-Control-Allow-Headers: Content-Type');

require_once __DIR__ . '/../config/database_mysql.php';

class PartnerDashboard {
    private $db;

    public function __construct() {
        $this->db = new MySQLCLI();
    }

    // Get profit statistics for partner's havens
    public function getProfitStats($partnerId) {
        try {
            $stats = [];

            // Get partner's havens
            $havens = $this->getPartnerHavens($partnerId);
            $havenIds = array_column($havens, 'id');

            if (empty($havenIds)) {
                return [
                    'success' => true,
                    'data' => [
                        'todayProfit' => 0,
                        'monthProfit' => 0,
                        'totalProfit' => 0,
                        'havenCount' => 0,
                        'profitPerHaven' => [],
                        'monthlyTrend' => []
                    ]
                ];
            }

            $havenIdsStr = implode(',', $havenIds);

            // Today's profit
            $todayProfit = $this->getTodayProfit($havenIdsStr);
            $stats['todayProfit'] = $todayProfit;

            // This month's profit
            $monthProfit = $this->getMonthProfit($havenIdsStr);
            $stats['monthProfit'] = $monthProfit;

            // Total profit (all time)
            $totalProfit = $this->getTotalProfit($havenIdsStr);
            $stats['totalProfit'] = $totalProfit;

            // Haven count
            $stats['havenCount'] = count($havens);

            // Profit per haven (this month)
            $profitPerHaven = $this->getProfitPerHaven($havenIdsStr);
            $stats['profitPerHaven'] = $profitPerHaven;

            // Monthly trend (last 6 months)
            $monthlyTrend = $this->getMonthlyTrend($havenIdsStr);
            $stats['monthlyTrend'] = $monthlyTrend;

            return ['success' => true, 'data' => $stats];

        } catch(Exception $e) {
            error_log("Partner profit stats error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Failed to fetch profit statistics'];
        }
    }

    // Get havens owned by partner
    private function getPartnerHavens($partnerId) {
        $query = "SELECT id, name FROM havens WHERE owner_id = ? AND status != 'deleted'";
        $result = $this->db->queryWithColumns($query, [$partnerId]);
        return $result ?: [];
    }

    // Get today's profit
    private function getTodayProfit($havenIdsStr) {
        $query = "
            SELECT COALESCE(SUM(amount), 0) as today_profit
            FROM (
                SELECT p.amount
                FROM payments p
                JOIN bookings b ON p.booking_id = b.id
                WHERE b.haven_id IN ($havenIdsStr)
                AND DATE(p.verified_at) = CURDATE()
                AND p.status = 'verified'
                AND p.payment_type = 'downpayment'
                UNION ALL
                SELECT pc.amount
                FROM payment_collections pc
                JOIN bookings b ON pc.booking_id = b.id
                WHERE b.haven_id IN ($havenIdsStr)
                AND DATE(pc.payment_date) = CURDATE()
                AND pc.status = 'verified'
            ) AS combined_profit
        ";

        $result = $this->db->queryWithColumns($query);
        if (!$result || !isset($result[0])) {
            return 0;
        }
        return isset($result[0]['today_profit']) ? (float)$result[0]['today_profit'] : 0;
    }

    // Get this month's profit
    private function getMonthProfit($havenIdsStr) {
        $query = "
            SELECT COALESCE(SUM(amount), 0) as month_profit
            FROM (
                SELECT p.amount
                FROM payments p
                JOIN bookings b ON p.booking_id = b.id
                WHERE b.haven_id IN ($havenIdsStr)
                AND YEAR(p.verified_at) = YEAR(CURDATE())
                AND MONTH(p.verified_at) = MONTH(CURDATE())
                AND p.status = 'verified'
                AND p.payment_type = 'downpayment'
                UNION ALL
                SELECT pc.amount
                FROM payment_collections pc
                JOIN bookings b ON pc.booking_id = b.id
                WHERE b.haven_id IN ($havenIdsStr)
                AND YEAR(pc.payment_date) = YEAR(CURDATE())
                AND MONTH(pc.payment_date) = MONTH(CURDATE())
                AND pc.status = 'verified'
            ) AS combined_profit
        ";

        $result = $this->db->queryWithColumns($query);
        if (!$result || !isset($result[0])) {
            return 0;
        }
        return isset($result[0]['month_profit']) ? (float)$result[0]['month_profit'] : 0;
    }

    // Get total profit (all time)
    private function getTotalProfit($havenIdsStr) {
        $query = "
            SELECT COALESCE(SUM(amount), 0) as total_profit
            FROM (
                SELECT p.amount
                FROM payments p
                JOIN bookings b ON p.booking_id = b.id
                WHERE b.haven_id IN ($havenIdsStr)
                AND p.status = 'verified'
                AND p.payment_type IN ('downpayment', 'balance')
                UNION ALL
                SELECT pc.amount
                FROM payment_collections pc
                JOIN bookings b ON pc.booking_id = b.id
                WHERE b.haven_id IN ($havenIdsStr)
                AND pc.status = 'verified'
            ) AS combined_profit
        ";

        $result = $this->db->queryWithColumns($query);
        if (!$result || !isset($result[0])) {
            return 0;
        }
        return isset($result[0]['total_profit']) ? (float)$result[0]['total_profit'] : 0;
    }

    // Get profit per haven for this month
    private function getProfitPerHaven($havenIdsStr) {
        $query = "
            SELECT
                h.id,
                h.name,
                COALESCE(SUM(revenue.amount), 0) as profit
            FROM havens h
            LEFT JOIN (
                SELECT b.haven_id, p.amount
                FROM payments p
                JOIN bookings b ON p.booking_id = b.id
                WHERE YEAR(p.verified_at) = YEAR(CURDATE())
                AND MONTH(p.verified_at) = MONTH(CURDATE())
                AND p.status = 'verified'
                AND p.payment_type = 'downpayment'
                UNION ALL
                SELECT b.haven_id, pc.amount
                FROM payment_collections pc
                JOIN bookings b ON pc.booking_id = b.id
                WHERE YEAR(pc.payment_date) = YEAR(CURDATE())
                AND MONTH(pc.payment_date) = MONTH(CURDATE())
                AND pc.status = 'verified'
            ) AS revenue ON h.id = revenue.haven_id
            WHERE h.id IN ($havenIdsStr)
            GROUP BY h.id, h.name
            ORDER BY profit DESC
        ";

        $result = $this->db->queryWithColumns($query);
        return $result ?: [];
    }

    // Get monthly trend for last 6 months
    private function getMonthlyTrend($havenIdsStr) {
        $query = "
            SELECT
                DATE_FORMAT(date_col, '%Y-%m') as month,
                DATE_FORMAT(date_col, '%b') as month_short,
                COALESCE(SUM(amount), 0) as profit
            FROM (
                SELECT p.verified_at as date_col, p.amount
                FROM payments p
                JOIN bookings b ON p.booking_id = b.id
                WHERE b.haven_id IN ($havenIdsStr)
                AND p.verified_at >= DATE_SUB(CURDATE(), INTERVAL 5 MONTH)
                AND p.status = 'verified'
                AND p.payment_type IN ('downpayment', 'balance')
                UNION ALL
                SELECT pc.payment_date as date_col, pc.amount
                FROM payment_collections pc
                JOIN bookings b ON pc.booking_id = b.id
                WHERE b.haven_id IN ($havenIdsStr)
                AND pc.payment_date >= DATE_SUB(CURDATE(), INTERVAL 5 MONTH)
                AND pc.status = 'verified'
            ) AS combined_revenue
            GROUP BY DATE_FORMAT(date_col, '%Y-%m'), DATE_FORMAT(date_col, '%b')
            ORDER BY month ASC
        ";

        $result = $this->db->queryWithColumns($query);

        // Create array for last 6 months including current month
        $months = [];
        $profitData = [];

        for ($i = 5; $i >= 0; $i--) {
            $month = date('M', strtotime("-$i months"));
            $yearMonth = date('Y-m', strtotime("-$i months"));
            $months[] = $month;
            $profitData[$month] = 0;
        }

        // Fill in actual profit data
        if ($result) {
            foreach($result as $row) {
                $profitData[$row['month_short']] = (float)$row['profit'];
            }
        }

        return [
            'months' => $months,
            'data' => array_values($profitData)
        ];
    }

    // Get detailed profit breakdown
    public function getProfitBreakdown($partnerId) {
        try {
            $havens = $this->getPartnerHavens($partnerId);
            $havenIds = array_column($havens, 'id');

            if (empty($havenIds)) {
                return [
                    'success' => true,
                    'data' => [
                        'today' => ['downpayments' => 0, 'collections' => 0, 'total' => 0],
                        'month' => ['downpayments' => 0, 'collections' => 0, 'total' => 0]
                    ]
                ];
            }

            $havenIdsStr = implode(',', $havenIds);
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
            $query = "
                SELECT COALESCE(SUM(p.amount), 0) as total
                FROM payments p
                JOIN bookings b ON p.booking_id = b.id
                WHERE b.haven_id IN ($havenIdsStr)
                AND DATE(p.verified_at) = CURDATE()
                AND p.status = 'verified'
                AND p.payment_type = 'downpayment'
            ";
            $result = $this->db->queryWithColumns($query);
            $breakdown['today']['downpayments'] = isset($result[0]['total']) ? (float)$result[0]['total'] : 0;

            // Today's collections
            $query = "
                SELECT COALESCE(SUM(pc.amount), 0) as total
                FROM payment_collections pc
                JOIN bookings b ON pc.booking_id = b.id
                WHERE b.haven_id IN ($havenIdsStr)
                AND DATE(pc.payment_date) = CURDATE()
                AND pc.status = 'verified'
            ";
            $result = $this->db->queryWithColumns($query);
            $breakdown['today']['collections'] = isset($result[0]['total']) ? (float)$result[0]['total'] : 0;
            $breakdown['today']['total'] = $breakdown['today']['downpayments'] + $breakdown['today']['collections'];

            // This month's downpayments
            $query = "
                SELECT COALESCE(SUM(p.amount), 0) as total
                FROM payments p
                JOIN bookings b ON p.booking_id = b.id
                WHERE b.haven_id IN ($havenIdsStr)
                AND YEAR(p.verified_at) = YEAR(CURDATE())
                AND MONTH(p.verified_at) = MONTH(CURDATE())
                AND p.status = 'verified'
                AND p.payment_type = 'downpayment'
            ";
            $result = $this->db->queryWithColumns($query);
            $breakdown['month']['downpayments'] = isset($result[0]['total']) ? (float)$result[0]['total'] : 0;

            // This month's collections
            $query = "
                SELECT COALESCE(SUM(pc.amount), 0) as total
                FROM payment_collections pc
                JOIN bookings b ON pc.booking_id = b.id
                WHERE b.haven_id IN ($havenIdsStr)
                AND YEAR(pc.payment_date) = YEAR(CURDATE())
                AND MONTH(pc.payment_date) = MONTH(CURDATE())
                AND pc.status = 'verified'
            ";
            $result = $this->db->queryWithColumns($query);
            $breakdown['month']['collections'] = isset($result[0]['total']) ? (float)$result[0]['total'] : 0;
            $breakdown['month']['total'] = $breakdown['month']['downpayments'] + $breakdown['month']['collections'];

            return ['success' => true, 'data' => $breakdown];
        } catch (Exception $e) {
            error_log("Error getting profit breakdown: " . $e->getMessage());
            return ['success' => false, 'message' => 'Failed to get profit breakdown'];
        }
    }
}

// Handle API requests
try {
    $dashboard = new PartnerDashboard();
    $action = $_GET['action'] ?? '';

    // Get partner ID from request
    $data = json_decode(file_get_contents('php://input'), true) ?: $_POST;
    $partnerId = $data['partner_id'] ?? ($_GET['partner_id'] ?? null);

    if (!$partnerId) {
        echo json_encode(['success' => false, 'message' => 'Partner ID is required']);
        exit;
    }

    switch($action) {
        case 'profit_stats':
            $result = $dashboard->getProfitStats($partnerId);
            break;

        case 'profit_breakdown':
            $result = $dashboard->getProfitBreakdown($partnerId);
            break;

        default:
            $result = ['success' => false, 'message' => 'Invalid action'];
            break;
    }

    echo json_encode($result);

} catch (Exception $e) {
    error_log("Partner Dashboard API error: " . $e->getMessage());
    echo json_encode(['success' => false, 'message' => 'Server error occurred']);
}
?>
