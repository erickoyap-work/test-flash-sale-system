# Uncomment `k6 run ...` to run load tests separately.
TEST_BASE_DIR=./cicd/load-tests
RESULTS_DIR=$TEST_BASE_DIR/results
# RESULTS_FILE_NAME_SUFFIX=load-test-results-$(date +"%Y%m%d-%H%M%S").json

# Run tests on ms-flash-sale only
k6 run $TEST_BASE_DIR/ms-flash-sale.spec.js \
  --env BASE_URL=http://localhost:3000 \
  --env USERS_URL=http://localhost:3001

# k6 run $TEST_BASE_DIR/ms-users.spec.js \
#   --env BASE_URL=http://localhost:3001

# k6 run $TEST_BASE_DIR/ms-transactions.spec.js \
#   --env BASE_URL=http://localhost:3002 \
#   --env USERS_URL=http://localhost:3001 \
#   --env TEST_ITEM_ID=flash-item-001