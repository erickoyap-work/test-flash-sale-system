#!/bin/bash

MONGODB_URI="mongodb://flash-sale-admin:flash-sale-password@localhost:27017"
MS_FLASH_SALE_ITEM_URI="http://localhost:3000"

echo "=========================================="
echo "Resetting system for load tests..."
echo "=========================================="
echo ""

# 1. Clear Redis (flash sale data, user purchase records)
echo "[1/6] Clearing Redis..."
kubectl exec -it $(kubectl get pod -l io.kompose.service=redis -o jsonpath='{.items[0].metadata.name}') -- redis-cli FLUSHALL
echo "✓ Redis cleared"
echo ""

# 2. Clear MongoDB transactions collection
echo "[2/6] Clearing MongoDB transactions..."
kubectl exec -it $(kubectl get pod -l io.kompose.service=mongodb -o jsonpath='{.items[0].metadata.name}') -- \
  mongosh $MONGODB_URI/transactions --quiet --eval "db.transactions.deleteMany({})"
echo "✓ Transactions cleared"
echo ""

# 3. Clear MongoDB users collection (optional - clears test users)
echo "[3/6] Clearing MongoDB users..."
kubectl exec -it $(kubectl get pod -l io.kompose.service=mongodb -o jsonpath='{.items[0].metadata.name}') -- \
  mongosh $MONGODB_URI/users \
  --quiet --eval "db.users.deleteMany({}); db.token_used.deleteMany({});"
echo "✓ Users cleared"
echo ""

# 4. Re-register flash sale item
echo "[4/6] Re-registering flash sale item..."
sleep 2 # Wait for Redis to be ready

# Create temp file with item data
cat > /tmp/flash-sale-item.json <<EOF
{
  "id": "flash-item-001",
  "image": "/headphone.webp",
  "name": "Load Test Wireless Headphones",
  "description": "Premium wireless headphones for load testing",
  "salePrice": 99.99,
  "price": 599.99,
  "quantity": 5000,
  "status": "ACTIVE",
  "timeStart": "$(date -u -v-10M +%Y-%m-%dT%H:%M:%S.000Z)",
  "timeEnd": "$(date -u -v+50M +%Y-%m-%dT%H:%M:%S.000Z)"
}
EOF

# Register via API
HTTP_STATUS=$(curl -X POST $MS_FLASH_SALE_ITEM_URI/flash-sale-item/register \
  -H "Content-Type: application/json" \
  -d @/tmp/flash-sale-item.json \
  -s -o /dev/null -w "%{http_code}")

rm /tmp/flash-sale-item.json

if [ "$HTTP_STATUS" = "200" ]; then
  echo "✓ Flash sale item registered (HTTP $HTTP_STATUS)"
  echo "  - Item ID: flash-item-001"
  echo "  - Stock: 5000 items"
  echo "  - Status: ACTIVE"
else
  echo "✗ Failed to register flash sale item (HTTP $HTTP_STATUS)"
  echo "  Make sure proxy is running: bash proxy-k8s-local.sh"
fi
echo ""

# 5. Verify reset
echo "[5/6] Verifying reset..."
REDIS_KEYS=$(kubectl exec -it $(kubectl get pod -l io.kompose.service=redis -o jsonpath='{.items[0].metadata.name}') -- redis-cli KEYS "*" | wc -l | tr -d ' ')
echo "  - Redis keys: $REDIS_KEYS (should be > 0 for flash sale item)"

MONGO_TXNS=$(kubectl exec -it $(kubectl get pod -l io.kompose.service=mongodb -o jsonpath='{.items[0].metadata.name}') -- \
  mongosh $MONGODB_URI/transactions \
  --quiet --eval "db.transactions.countDocuments({})" | tail -1)
echo "  - MongoDB transactions: $MONGO_TXNS (should be 0)"

MONGO_USERS=$(kubectl exec -it $(kubectl get pod -l io.kompose.service=mongodb -o jsonpath='{.items[0].metadata.name}') -- \
  mongosh $MONGODB_URI/users \
  --quiet --eval "db.users.countDocuments({})" | tail -1)
echo "  - MongoDB users: $MONGO_USERS (should be 0)"

# 6. Scale all deployments to 1 pod
echo "[6/6] Scaling all ms- deployments to 1 replica..."
DEPLOYMENTS=$(kubectl get deployments -o jsonpath='{.items[*].metadata.name}')
for DEPLOY in $DEPLOYMENTS; do
  if [[ $DEPLOY == ms-* ]]; then
    kubectl scale deployment "$DEPLOY" --replicas=1
  fi
done
# echo "✓ All ms- deployments scaled to 1 replica"

echo ""
echo "=========================================="
echo "System reset complete!"
echo "=========================================="
echo ""
echo "Next steps:"
echo "  1. Ensure proxy is running:"
echo "     bash proxy-k8s-local.sh"
echo ""
echo "  2. Run load tests:"
echo "     k6 run cicd/load-tests/ms-users.spec.js"
echo "     k6 run cicd/load-tests/ms-flash-sale.spec.js"
echo "     k6 run cicd/load-tests/ms-transactions.spec.js"
echo ""