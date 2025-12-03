<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Activity Logs Test - StaycationHaven</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 40px; background: #f0f0f0; }
        .container { background: white; padding: 30px; border-radius: 10px; max-width: 800px; margin: 0 auto; }
        .test-section { margin: 20px 0; padding: 20px; border: 1px solid #ddd; border-radius: 5px; }
        .success { background: #d4edda; border-color: #c3e6cb; color: #155724; }
        .error { background: #f8d7da; border-color: #f5c6cb; color: #721c24; }
        .info { background: #d1ecf1; border-color: #bee5eb; color: #0c5460; }
        button { background: #007bff; color: white; padding: 10px 20px; border: none; border-radius: 5px; cursor: pointer; margin: 5px; }
        button:hover { background: #0056b3; }
        pre { background: #f8f9fa; padding: 15px; border-radius: 5px; overflow-x: auto; }
        table { width: 100%; border-collapse: collapse; margin-top: 10px; }
        th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
        th { background: #f2f2f2; }
    </style>
</head>
<body>
    <div class="container">
        <h1>StaycationHaven Activity Logs Test</h1>

        <div class="test-section info">
            <h3>Instructions:</h3>
            <ol>
                <li>First, run the SQL file: <code>database/add_activity_logs.sql</code> in phpMyAdmin</li>
                <li>Then test the API endpoints below</li>
                <li>Check the Owner Dashboard Activity Logs tab</li>
            </ol>
        </div>

        <div class="test-section">
            <h3>1. Test Activity Logger API Connection</h3>
            <button onclick="testAPIConnection()">Test API Connection</button>
            <div id="apiResult"></div>
        </div>

        <div class="test-section">
            <h3>2. Add Test Activity Log</h3>
            <button onclick="addTestLog()">Add Test Log</button>
            <div id="addLogResult"></div>
        </div>

        <div class="test-section">
            <h3>3. Get Activity Statistics</h3>
            <button onclick="getStats()">Get Stats</button>
            <div id="statsResult"></div>
        </div>

        <div class="test-section">
            <h3>4. View Recent Activity Logs</h3>
            <button onclick="getRecentLogs()">Get Recent Logs</button>
            <div id="logsResult"></div>
        </div>

        <div class="test-section">
            <h3>5. Database Connection Test</h3>
            <button onclick="testDatabase()">Test Database</button>
            <div id="dbResult"></div>
        </div>
    </div>

    <script>
        async function testAPIConnection() {
            const resultDiv = document.getElementById('apiResult');
            resultDiv.innerHTML = '<p>Testing API connection...</p>';

            try {
                const response = await fetch('/php/api/activity_logger.php?action=stats');
                const result = await response.json();

                if (result.success) {
                    resultDiv.innerHTML = '<div class="success"><h4>✅ API Connection Successful!</h4><pre>' + JSON.stringify(result, null, 2) + '</pre></div>';
                } else {
                    resultDiv.innerHTML = '<div class="error"><h4>❌ API Error:</h4><p>' + result.message + '</p></div>';
                }
            } catch (error) {
                resultDiv.innerHTML = '<div class="error"><h4>❌ Connection Failed:</h4><p>' + error.message + '</p></div>';
            }
        }

        async function addTestLog() {
            const resultDiv = document.getElementById('addLogResult');
            resultDiv.innerHTML = '<p>Adding test log...</p>';

            try {
                const response = await fetch('/php/api/activity_logger.php?action=log', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        user_id: 1,
                        action_type: 'user_management',
                        description: 'Test activity log from test script',
                        target_type: 'system',
                        target_id: 'test'
                    })
                });

                const result = await response.json();

                if (result.success) {
                    resultDiv.innerHTML = '<div class="success"><h4>✅ Test Log Added Successfully!</h4><pre>' + JSON.stringify(result, null, 2) + '</pre></div>';
                } else {
                    resultDiv.innerHTML = '<div class="error"><h4>❌ Failed to Add Log:</h4><p>' + result.message + '</p></div>';
                }
            } catch (error) {
                resultDiv.innerHTML = '<div class="error"><h4>❌ Error:</h4><p>' + error.message + '</p></div>';
            }
        }

        async function getStats() {
            const resultDiv = document.getElementById('statsResult');
            resultDiv.innerHTML = '<p>Getting statistics...</p>';

            try {
                const response = await fetch('/php/api/activity_logger.php?action=stats');
                const result = await response.json();

                if (result.success) {
                    const stats = result.stats;
                    resultDiv.innerHTML = `
                        <div class="success">
                            <h4>✅ Statistics Retrieved!</h4>
                            <table>
                                <tr><th>Metric</th><th>Value</th></tr>
                                <tr><td>Today's Activities</td><td>${stats.todayActivities}</td></tr>
                                <tr><td>This Week's Activities</td><td>${stats.weekActivities}</td></tr>
                                <tr><td>Active Users Today</td><td>${stats.activeUsers}</td></tr>
                                <tr><td>Most Active Action</td><td>${stats.mostActiveAction}</td></tr>
                            </table>
                        </div>
                    `;
                } else {
                    resultDiv.innerHTML = '<div class="error"><h4>❌ Failed to Get Stats:</h4><p>' + result.message + '</p></div>';
                }
            } catch (error) {
                resultDiv.innerHTML = '<div class="error"><h4>❌ Error:</h4><p>' + error.message + '</p></div>';
            }
        }

        async function getRecentLogs() {
            const resultDiv = document.getElementById('logsResult');
            resultDiv.innerHTML = '<p>Getting recent logs...</p>';

            try {
                const response = await fetch('/php/api/activity_logger.php?action=logs&limit=10');
                const result = await response.json();

                if (result.success && result.logs) {
                    let tableHtml = `
                        <div class="success">
                            <h4>✅ Recent Activity Logs (${result.logs.length} entries):</h4>
                            <table>
                                <tr>
                                    <th>Time</th>
                                    <th>User</th>
                                    <th>Action</th>
                                    <th>Description</th>
                                    <th>IP</th>
                                </tr>
                    `;

                    result.logs.forEach(log => {
                        const date = new Date(log.created_at).toLocaleString();
                        tableHtml += `
                            <tr>
                                <td>${date}</td>
                                <td>${log.user_name || 'Unknown'}</td>
                                <td>${log.action_type}</td>
                                <td>${log.action_description}</td>
                                <td>${log.ip_address || 'N/A'}</td>
                            </tr>
                        `;
                    });

                    tableHtml += '</table></div>';
                    resultDiv.innerHTML = tableHtml;
                } else {
                    resultDiv.innerHTML = '<div class="error"><h4>❌ No logs found or error:</h4><p>' + (result.message || 'No data') + '</p></div>';
                }
            } catch (error) {
                resultDiv.innerHTML = '<div class="error"><h4>❌ Error:</h4><p>' + error.message + '</p></div>';
            }
        }

        async function testDatabase() {
            const resultDiv = document.getElementById('dbResult');
            resultDiv.innerHTML = '<p>Testing database connection...</p>';

            try {
                // Test by trying to fetch users (this should work if database is connected)
                const response = await fetch('/php/api/csr.php?action=users');
                const result = await response.json();

                if (result.success) {
                    resultDiv.innerHTML = `
                        <div class="success">
                            <h4>✅ Database Connection Working!</h4>
                            <p>Found ${result.users ? result.users.length : 0} users in the database.</p>
                            <p>Now test the activity logs API above.</p>
                        </div>
                    `;
                } else {
                    resultDiv.innerHTML = '<div class="error"><h4>❌ Database Error:</h4><p>' + result.message + '</p></div>';
                }
            } catch (error) {
                resultDiv.innerHTML = '<div class="error"><h4>❌ Database Connection Failed:</h4><p>' + error.message + '</p></div>';
            }
        }

        // Auto-test on page load
        window.addEventListener('load', function() {
            setTimeout(() => {
                testDatabase();
            }, 1000);
        });
    </script>
</body>
</html>