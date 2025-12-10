# Uncomment `k6 run ...` to run stress tests separately.
TEST_BASE_DIR=./cicd/stress-tests
RESULTS_DIR=$TEST_BASE_DIR/results
RESULTS_FILE_NAME_SUFFIX=stress-test-results-$(date +"%Y%m%d-%H%M%S")

K6_WEB_DASHBOARD=true
K6_WEB_DASHBOARD_HOST=localhost
K6_WEB_DASHBOARD_PORT=5665
K6_WEB_DASHBOARD_PERIOD=10s
K6_WEB_DASHBOARD_OPEN=true

# ms-flash-sale stress test
# bash $TEST_BASE_DIR/reset-stress-test.sh
# K6_WEB_DASHBOARD_EXPORT=$TEST_BASE_DIR/results-ms-flash-sale/$RESULTS_FILE_NAME_SUFFIX.html \
#   k6 run $TEST_BASE_DIR/ms-flash-sale.spec.js \
#   --env BASE_URL=http://localhost:3000 \
#   --env USERS_URL=http://localhost:3001 \
#   --out json=$TEST_BASE_DIR/results-ms-flash-sale/$RESULTS_FILE_NAME_SUFFIX.json \
#   --out web-dashboard=$K6_WEB_DASHBOARD_EXPORT

# ms-users stress test
# bash $TEST_BASE_DIR/reset-stress-test.sh
# K6_WEB_DASHBOARD_EXPORT=$TEST_BASE_DIR/results-ms-users/$RESULTS_FILE_NAME_SUFFIX.html \
#   k6 run $TEST_BASE_DIR/ms-users.spec.js \
#     --env BASE_URL=http://localhost:3001 \
#     --out json=$TEST_BASE_DIR/results-ms-users/$RESULTS_FILE_NAME_SUFFIX.json \
#     --out web-dashboard=$K6_WEB_DASHBOARD_EXPORT

# ms-transactions stress test
bash $TEST_BASE_DIR/reset-stress-test.sh
K6_WEB_DASHBOARD_EXPORT=$TEST_BASE_DIR/results-ms-transactions/$RESULTS_FILE_NAME_SUFFIX.html \
  k6 run $TEST_BASE_DIR/ms-transactions.spec.js \
    --env BASE_URL=http://localhost:3002 \
    --env USERS_URL=http://localhost:3001 \
    --env TEST_ITEM_ID=flash-item-001 \
    --out json=$TEST_BASE_DIR/results-ms-transactions/$RESULTS_FILE_NAME_SUFFIX.json \
    --out web-dashboard=$K6_WEB_DASHBOARD_EXPORT