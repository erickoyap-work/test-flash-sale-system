source ./cicd/migrations/_env.sh
echo "Running all migrations..."
echo "----------------------------------------"
source ./cicd/migrations/migrate-db.sh
echo "----------------------------------------"
source ./cicd/migrations/migrate-kafka-topic.sh