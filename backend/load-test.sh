# Uncomment `k6 run ...` to run load tests separately.
TEST_BASE_DIR=./cicd/load-tests
RESULTS_DIR=$TEST_BASE_DIR/results
# RESULTS_FILE_NAME_SUFFIX=load-test-results-$(date +"%Y%m%d-%H%M%S").json

# Run tests on ms-flash-sale only
k6 run $TEST_BASE_DIR/ms-flash-sale.spec.js
