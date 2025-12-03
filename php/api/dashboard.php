<?php
session_start();
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

require_once __DIR__ . '/../config/database.php';

class DashboardAPI {
    private $conn;

    public function __construct() {
        $database = new Database();
        $this->conn = $database->getConnection();
    }

    public function getDashboardStats() {
        try {
            $today = date('Y-m-d');
            $currentMonth = date('Y-m');

            // Today's Revenue - Downpayments (CSR/website) + Guest assistance collections (balance payments)
            $revenueQuery = "
                SELECT COALESCE(SUM(amount), 0) as today_revenue
                FROM (
                    SELECT amount FROM payments
                    WHERE DATE(created_at) = ?
                    AND status = 'verified'
                    AND payment_type = 'downpayment'
                    UNION ALL
                    SELECT amount FROM payment_collections
                    WHERE DATE(payment_date) = ?
                    AND status = 'verified'
                ) AS combined_revenue
            ";
            $stmt = $this->conn->prepare($revenueQuery);
            $stmt->execute([$today, $today]);
            $todayRevenue = $stmt->fetch()['today_revenue'];

            // Occupancy Rate
            $occupancyQuery = "
                SELECT
                    COUNT(CASE WHEN h.status = 'occupied' THEN 1 END) as occupied,
                    COUNT(*) as total
                FROM havens h
                WHERE h.status IN ('available', 'occupied')
            ";
            $stmt = $this->conn->prepare($occupancyQuery);
            $stmt->execute();
            $occupancyData = $stmt->fetch();
            $occupancyRate = $occupancyData['total'] > 0 ?
                round(($occupancyData['occupied'] / $occupancyData['total']) * 100) : 0;

            // Pending Approvals
            $pendingQuery = "
                SELECT COUNT(*) as pending_count
                FROM bookings
                WHERE status = 'pending'
            ";
            $stmt = $this->conn->prepare($pendingQuery);
            $stmt->execute();
            $pendingCount = $stmt->fetch()['pending_count'];

            // Monthly Revenue - Downpayments (CSR/website) + Guest assistance collections (balance payments)
            $monthlyQuery = "
                SELECT COALESCE(SUM(amount), 0) as monthly_revenue
                FROM (
                    SELECT amount FROM payments
                    WHERE DATE_FORMAT(created_at, '%Y-%m') = ?
                    AND status = 'verified'
                    AND payment_type = 'downpayment'
                    UNION ALL
                    SELECT amount FROM payment_collections
                    WHERE DATE_FORMAT(payment_date, '%Y-%m') = ?
                    AND status = 'verified'
                ) AS combined_monthly_revenue
            ";
            $stmt = $this->conn->prepare($monthlyQuery);
            $stmt->execute([$currentMonth, $currentMonth]);
            $monthlyRevenue = $stmt->fetch()['monthly_revenue'];

            // Assuming monthly target of ₱125,000
            $monthlyTarget = 125000;
            $monthlyPercentage = round(($monthlyRevenue / $monthlyTarget) * 100);

            return [
                'success' => true,
                'data' => [
                    'todayRevenue' => floatval($todayRevenue),
                    'occupancyRate' => intval($occupancyRate),
                    'pendingApprovals' => intval($pendingCount),
                    'monthlyTarget' => intval($monthlyPercentage),
                    'monthlyRevenue' => floatval($monthlyRevenue),
                    'monthlyGoal' => floatval($monthlyTarget)
                ]
            ];

        } catch(Exception $e) {
            error_log("Dashboard stats error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Failed to fetch dashboard stats'];
        }
    }

    public function getRevenueChart() {
        try {
            // Get last 7 months of revenue data
            $query = "
                SELECT
                    DATE_FORMAT(p.created_at, '%Y-%m') as month,
                    MONTHNAME(p.created_at) as month_name,
                    COALESCE(SUM(p.amount), 0) as revenue
                FROM payments p
                WHERE p.created_at >= DATE_SUB(NOW(), INTERVAL 7 MONTH)
                AND p.status = 'verified'
                AND p.payment_type IN ('downpayment', 'balance')
                GROUP BY DATE_FORMAT(p.created_at, '%Y-%m'), MONTHNAME(p.created_at)
                ORDER BY month ASC
            ";

            $stmt = $this->conn->prepare($query);
            $stmt->execute();
            $results = $stmt->fetchAll();

            $chartData = [];
            foreach ($results as $row) {
                $chartData[] = [
                    'month' => substr($row['month_name'], 0, 3), // Short month name
                    'revenue' => floatval($row['revenue'])
                ];
            }

            return [
                'success' => true,
                'data' => $chartData
            ];

        } catch(Exception $e) {
            error_log("Revenue chart error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Failed to fetch revenue chart data'];
        }
    }

    public function getOccupancyChart() {
        try {
            $query = "
                SELECT
                    h.status,
                    COUNT(*) as count
                FROM havens h
                GROUP BY h.status
            ";

            $stmt = $this->conn->prepare($query);
            $stmt->execute();
            $results = $stmt->fetchAll();

            $occupancyData = [
                'occupied' => 0,
                'available' => 0,
                'maintenance' => 0
            ];

            foreach ($results as $row) {
                if (isset($occupancyData[$row['status']])) {
                    $occupancyData[$row['status']] = intval($row['count']);
                }
            }

            return [
                'success' => true,
                'data' => $occupancyData
            ];

        } catch(Exception $e) {
            error_log("Occupancy chart error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Failed to fetch occupancy chart data'];
        }
    }

    public function getRecentBookings() {
        try {
            $query = "
                SELECT
                    b.booking_id,
                    b.guest_name,
                    h.name as haven_name,
                    b.total_amount,
                    b.status,
                    b.payment_status,
                    b.check_in_date,
                    b.check_in_time,
                    b.created_at
                FROM bookings b
                JOIN havens h ON b.haven_id = h.id
                ORDER BY b.created_at DESC
                LIMIT 10
            ";

            $stmt = $this->conn->prepare($query);
            $stmt->execute();
            $results = $stmt->fetchAll();

            $bookings = [];
            foreach ($results as $row) {
                $bookings[] = [
                    'booking_id' => $row['booking_id'],
                    'guest_name' => $row['guest_name'],
                    'haven_name' => $row['haven_name'],
                    'amount' => floatval($row['total_amount']),
                    'status' => $row['status'],
                    'payment_status' => $row['payment_status'],
                    'check_in' => $row['check_in_date'] . ' ' . $row['check_in_time'],
                    'created_at' => $row['created_at']
                ];
            }

            return [
                'success' => true,
                'data' => $bookings
            ];

        } catch(Exception $e) {
            error_log("Recent bookings error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Failed to fetch recent bookings'];
        }
    }

    public function getPaymentApprovals() {
        try {
            $query = "
                SELECT
                    p.id,
                    p.booking_id,
                    b.guest_name,
                    p.payment_type,
                    p.amount,
                    p.payment_method,
                    p.reference_number,
                    p.created_at,
                    p.status
                FROM payments p
                JOIN bookings b ON p.booking_id = b.booking_id
                WHERE p.status = 'pending'
                ORDER BY p.created_at DESC
                LIMIT 5
            ";

            $stmt = $this->conn->prepare($query);
            $stmt->execute();
            $results = $stmt->fetchAll();

            $payments = [];
            foreach ($results as $row) {
                $payments[] = [
                    'id' => $row['id'],
                    'booking_id' => $row['booking_id'],
                    'guest_name' => $row['guest_name'],
                    'payment_type' => $row['payment_type'],
                    'amount' => floatval($row['amount']),
                    'payment_method' => $row['payment_method'],
                    'reference_number' => $row['reference_number'],
                    'created_at' => $row['created_at'],
                    'status' => $row['status']
                ];
            }

            return [
                'success' => true,
                'data' => $payments
            ];

        } catch(Exception $e) {
            error_log("Payment approvals error: " . $e->getMessage());
            return ['success' => false, 'message' => 'Failed to fetch payment approvals'];
        }
    }
}

// Handle API requests
try {
    $dashboardAPI = new DashboardAPI();
    $action = $_GET['action'] ?? '';

    switch ($action) {
        case 'stats':
            $result = $dashboardAPI->getDashboardStats();
            echo json_encode($result);
            break;

        case 'revenue_chart':
            $result = $dashboardAPI->getRevenueChart();
            echo json_encode($result);
            break;

        case 'occupancy_chart':
            $result = $dashboardAPI->getOccupancyChart();
            echo json_encode($result);
            break;

        case 'recent_bookings':
            $result = $dashboardAPI->getRecentBookings();
            echo json_encode($result);
            break;

        case 'payment_approvals':
            $result = $dashboardAPI->getPaymentApprovals();
            echo json_encode($result);
            break;

        default:
            echo json_encode(['success' => false, 'message' => 'Invalid action']);
            break;
    }

} catch(Exception $e) {
    error_log("Dashboard API error: " . $e->getMessage());
    echo json_encode(['success' => false, 'message' => 'Server error occurred']);
}
?>