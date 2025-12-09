
# MongoDB connection details
MONGO_CONTAINER="mongodb"
MONGO_USER="admin"
MONGO_PASSWORD="password"
MONGO_AUTH_DB="admin"

# Database names to create
DB_USERS="users"
DB_TRANSACTIONS="transactions"

# App user credentials
APP_USER="flash-sale-admin"
APP_PASSWORD="flash-sale-password"

# Kafka connection details
BOOTSTRAP_SERVER="172.18.0.5:9092"
KAFKA_TOPIC_CREATE_TRANSACTIONS="CREATE-TRANSACTIONS"
KAFKA_DEPLOYMENT_NAME="kafka-k8s"
KAFKA_CMD="kubectl exec -i deployment/$KAFKA_DEPLOYMENT_NAME --" # Kafka is running in Kubernetes
KAFKA_K8S_SH_LOC="/opt/kafka/bin"
