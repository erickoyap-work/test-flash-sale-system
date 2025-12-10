import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate, Trend } from 'k6/metrics';

// Custom metrics
const errorRate = new Rate('errors');
const loginDuration = new Trend('login_duration');
const refreshDuration = new Trend('refresh_duration');

// Test configuration
export const options = {
  stages: [
    { duration: '30s', target: 50 },   // Ramp up to 50 users
    { duration: '1m', target: 100 },   // Ramp up to 100 users
    { duration: '2m', target: 100 },   // Stay at 100 users
    { duration: '1m', target: 200 },   // Spike to 200 users
    { duration: '30s', target: 0 },    // Ramp down
  ],
  thresholds: {
    http_req_duration: ['p(95)<500'],   // 95% of requests should be below 500ms
    http_req_failed: ['rate<0.05'],     // Error rate should be below 5%
    errors: ['rate<0.05'],
    login_duration: ['p(95)<400'],
    refresh_duration: ['p(95)<300'],
  },
};

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3001';

// Generate unique user email
function generateUserEmail() {
  const timestamp = Date.now();
  const randomId = Math.floor(Math.random() * 1000000);
  return `loadtest${timestamp}_${randomId}@example.com`;
}

// Test scenario 1: User Login (creates user if doesn't exist)
export function testLogin(email) {
  const payload = JSON.stringify({
    email: email,
  });

  const params = {
    headers: { 'Content-Type': 'application/json' },
    tags: { name: 'Login' },
  };

  const startTime = Date.now();
  const res = http.post(`${BASE_URL}/login`, payload, params);
  loginDuration.add(Date.now() - startTime);

  const success = check(res, {
    'login: status is 200': (r) => r.status === 200,
    'login: has accessToken': (r) => {
      try {
        return JSON.parse(r.body).accessToken !== undefined;
      } catch {
        return false;
      }
    },
    'login: has refreshToken': (r) => {
      try {
        return JSON.parse(r.body).refreshToken !== undefined;
      } catch {
        return false;
      }
    },
  });

  errorRate.add(!success);

  if (success) {
    try {
      return JSON.parse(res.body);
    } catch {
      return null;
    }
  }
  
  return null;
}

// Test scenario 2: Token Refresh
export function testTokenRefresh(refreshToken) {
  const payload = JSON.stringify({
    refreshToken: refreshToken,
  });

  const params = {
    headers: { 'Content-Type': 'application/json' },
    tags: { name: 'TokenRefresh' },
  };

  const startTime = Date.now();
  const res = http.post(`${BASE_URL}/token/refresh`, payload, params);
  refreshDuration.add(Date.now() - startTime);

  const success = check(res, {
    'refresh: status is 200': (r) => r.status === 200,
    'refresh: has accessToken': (r) => {
      try {
        return JSON.parse(r.body).accessToken !== undefined;
      } catch {
        return false;
      }
    },
    'refresh: has refreshToken': (r) => {
      try {
        return JSON.parse(r.body).refreshToken !== undefined;
      } catch {
        return false;
      }
    },
  });

  errorRate.add(!success);

  if (success) {
    try {
      return JSON.parse(res.body);
    } catch {
      return null;
    }
  }
  
  return null;
}

// Main test execution
export default function () {
  // Scenario distribution:
  // 60% Login (new and existing users)
  // 40% Token refresh

  const scenario = Math.random();

  if (scenario < 0.6) {
    // SCENARIO 1: Login
    // Mix of new users and existing test users
    let email;
    
    if (Math.random() < 0.3) {
      // 30% use pre-created test users
      const testUsers = [
        'test1@example.com',
        'test2@example.com',
        'test3@example.com',
        'test4@example.com',
        'test5@example.com',
      ];
      email = testUsers[Math.floor(Math.random() * testUsers.length)];
    } else {
      // 70% create new users
      email = generateUserEmail();
    }
    
    const loginResult = testLogin(email);
    
    if (loginResult) {
      sleep(0.5);
      
      // Test token refresh after login
      testTokenRefresh(loginResult.refreshToken);
    }
    
  } else {
    // SCENARIO 2: Token refresh cycle
    // Login first, then perform multiple refreshes
    const email = generateUserEmail();
    const loginResult = testLogin(email);
    
    if (loginResult) {
      sleep(0.3);
      
      let currentRefreshToken = loginResult.refreshToken;
      
      // Perform 2-4 refresh cycles
      const refreshCycles = Math.floor(Math.random() * 3) + 2;
      
      for (let i = 0; i < refreshCycles; i++) {
        const refreshResult = testTokenRefresh(currentRefreshToken);
        
        if (refreshResult) {
          currentRefreshToken = refreshResult.refreshToken;
          sleep(0.2);
        } else {
          break;
        }
      }
    }
  }

  sleep(Math.random() * 2 + 1); // Random sleep between 1-3 seconds
}

// Setup function - runs once before test
export function setup() {
  console.log('=== MS-USERS LOAD TEST STARTING ===');
  console.log(`Target: ${BASE_URL}`);
  console.log('Creating test users...');
  
  // Create some pre-existing users for login tests
  const testUsers = [
    'test1@example.com',
    'test2@example.com',
    'test3@example.com',
    'test4@example.com',
    'test5@example.com',
  ];

  testUsers.forEach(email => {
    const payload = JSON.stringify({ email });
    const params = { headers: { 'Content-Type': 'application/json' } };
    
    const res = http.post(`${BASE_URL}/login`, payload, params);
    
    if (res.status === 200) {
      console.log(`✅ Test user ready: ${email}`);
    } else {
      console.log(`⚠️  Failed to create test user: ${email} (${res.status})`);
    }
  });

  console.log('Setup complete!\n');
  
  return { baseUrl: BASE_URL };
}

// Teardown function - runs once after test
export function teardown(data) {
  console.log('\n=== MS-USERS LOAD TEST COMPLETE ===');
  console.log(`Base URL: ${data.baseUrl}`);
  console.log('Check metrics above for detailed results.');
}