<?php
/**
 * File-based Database for StaycationHaven
 * Simulates database operations using JSON files
 * Data persists between requests and updates in real-time
 */

class FileDatabase {
    private $dataDir;

    public function __construct() {
        $this->dataDir = dirname(__DIR__) . '/data/';

        // Create data directory if it doesn't exist
        if (!is_dir($this->dataDir)) {
            mkdir($this->dataDir, 0777, true);
        }

        // Initialize default data files if they don't exist
        $this->initializeData();
    }

    private function initializeData() {
        // Initialize users file with default data
        $usersFile = $this->dataDir . 'users.json';
        if (!file_exists($usersFile)) {
            $defaultUsers = [
                [
                    'id' => 1,
                    'email' => 'admin@staycationhaven.com',
                    'password' => password_hash('password', PASSWORD_DEFAULT),
                    'full_name' => 'System Administrator',
                    'phone' => '+63 912 345 6789',
                    'role' => 'owner',
                    'status' => 'active',
                    'created_at' => date('Y-m-d H:i:s'),
                    'updated_at' => date('Y-m-d H:i:s')
                ],
                [
                    'id' => 2,
                    'email' => 'csr@staycationhaven.com',
                    'password' => password_hash('password', PASSWORD_DEFAULT),
                    'full_name' => 'CSR Team Lead',
                    'phone' => '+63 912 345 6790',
                    'role' => 'csr',
                    'status' => 'active',
                    'created_at' => date('Y-m-d H:i:s'),
                    'updated_at' => date('Y-m-d H:i:s')
                ],
                [
                    'id' => 3,
                    'email' => 'guest@example.com',
                    'password' => password_hash('password', PASSWORD_DEFAULT),
                    'full_name' => 'Test Guest',
                    'phone' => '+63 912 345 6791',
                    'role' => 'guest',
                    'status' => 'active',
                    'created_at' => date('Y-m-d H:i:s'),
                    'updated_at' => date('Y-m-d H:i:s')
                ]
            ];
            $this->saveData('users', $defaultUsers);
        }

        // Initialize user activity file
        $activityFile = $this->dataDir . 'user_activity.json';
        if (!file_exists($activityFile)) {
            $this->saveData('user_activity', []);
        }
    }

    public function loadData($table) {
        $file = $this->dataDir . $table . '.json';
        if (!file_exists($file)) {
            return [];
        }

        $data = file_get_contents($file);
        return json_decode($data, true) ?: [];
    }

    public function saveData($table, $data) {
        $file = $this->dataDir . $table . '.json';
        $json = json_encode($data, JSON_PRETTY_PRINT);
        return file_put_contents($file, $json) !== false;
    }

    // Find user by email
    public function findUserByEmail($email) {
        $users = $this->loadData('users');
        foreach ($users as $user) {
            if ($user['email'] === $email) {
                return $user;
            }
        }
        return null;
    }

    // Find user by ID
    public function findUserById($id) {
        $users = $this->loadData('users');
        foreach ($users as $user) {
            if ($user['id'] == $id) {
                return $user;
            }
        }
        return null;
    }

    // Get all users
    public function getAllUsers() {
        return $this->loadData('users');
    }

    // Update user
    public function updateUser($id, $data) {
        $users = $this->loadData('users');
        $updated = false;

        for ($i = 0; $i < count($users); $i++) {
            if ($users[$i]['id'] == $id) {
                // Update only provided fields
                foreach ($data as $key => $value) {
                    if ($key !== 'id') { // Don't allow ID changes
                        $users[$i][$key] = $value;
                    }
                }
                $users[$i]['updated_at'] = date('Y-m-d H:i:s');
                $updated = true;
                break;
            }
        }

        if ($updated) {
            $this->saveData('users', $users);
            return true;
        }

        return false;
    }

    // Create user
    public function createUser($data) {
        $users = $this->loadData('users');

        // Get next ID
        $maxId = 0;
        foreach ($users as $user) {
            if ($user['id'] > $maxId) {
                $maxId = $user['id'];
            }
        }

        $newUser = $data;
        $newUser['id'] = $maxId + 1;
        $newUser['created_at'] = date('Y-m-d H:i:s');
        $newUser['updated_at'] = date('Y-m-d H:i:s');

        $users[] = $newUser;

        if ($this->saveData('users', $users)) {
            return $newUser['id'];
        }

        return false;
    }

    // Delete user
    public function deleteUser($id) {
        $users = $this->loadData('users');
        $newUsers = [];
        $found = false;

        foreach ($users as $user) {
            if ($user['id'] != $id) {
                $newUsers[] = $user;
            } else {
                $found = true;
            }
        }

        if ($found) {
            $this->saveData('users', $newUsers);
            return true;
        }

        return false;
    }

    // Log activity
    public function logActivity($userId, $action, $details) {
        $activities = $this->loadData('user_activity');

        $newActivity = [
            'id' => count($activities) + 1,
            'user_id' => $userId,
            'action' => $action,
            'details' => $details,
            'created_at' => date('Y-m-d H:i:s')
        ];

        $activities[] = $newActivity;

        // Keep only last 100 activities
        if (count($activities) > 100) {
            $activities = array_slice($activities, -100);
        }

        $this->saveData('user_activity', $activities);
    }

    // Get user activity
    public function getUserActivity($userId, $limit = 50) {
        $activities = $this->loadData('user_activity');
        $userActivities = [];

        foreach ($activities as $activity) {
            if ($activity['user_id'] == $userId) {
                $userActivities[] = $activity;
            }
        }

        // Sort by newest first
        usort($userActivities, function($a, $b) {
            return strtotime($b['created_at']) - strtotime($a['created_at']);
        });

        return array_slice($userActivities, 0, $limit);
    }
}
?>