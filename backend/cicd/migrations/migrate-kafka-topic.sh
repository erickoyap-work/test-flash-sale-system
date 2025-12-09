#!/bin/bash

# source ./_env.sh

echo "📝 Creating Kafka topic..."
kubectl exec -it deployment/kafka-k8s -- \
  /opt/kafka/bin/kafka-topics.sh \
  --bootstrap-server localhost:29092 \
  --create --if-not-exists \
  --topic CREATE-TRANSACTIONS \
  --partitions 3 --replication-factor 1

kubectl exec -it deployment/kafka-k8s -- \
  /opt/kafka/bin/kafka-topics.sh \
  --bootstrap-server localhost:29092 \
  --create --if-not-exists \
  --topic CREATE-TRANSACTIONS-TEST \
  --partitions 3 --replication-factor 1

echo "✅ Topic created! Listing all topics:"
kubectl exec -it deployment/kafka-k8s -- \
  /opt/kafka/bin/kafka-topics.sh --bootstrap-server localhost:29092 --list


# TODO: find a way to restore the code below.

# echo "Migrating Kafka Topics..."

# # Function to create topic
# create_topic() {
#     local topic_name=$1
#     local partitions=$2
#     local replication_factor=$3
#     local retention_ms=$4
#     local description=$5

#     echo "Creating topic: $topic_name"
#     echo "  Description: $description"
#     echo "  Partitions: $partitions"
#     echo "  Replication Factor: $replication_factor"
#     echo "  Retention: $(($retention_ms / 86400000)) days"

#     $KAFKA_CMD $KAFKA_K8S_SH_LOC/kafka-topics.sh --bootstrap-server $BOOTSTRAP_SERVER \
#         --create \
#         --if-not-exists \
#         --topic $topic_name \
#         --partitions $partitions \
#         --replication-factor $replication_factor \
#         --config retention.ms=$retention_ms \
#         --config segment.ms=86400000

#     if [ $? -eq 0 ]; then
#         echo "✓ Topic '$topic_name' created successfully"
#     else
#         echo "✗ Failed to create topic '$topic_name'"
#         return 1
#     fi
#     echo ""
# }

# # Wait for Kafka to be ready
# echo "Waiting for Kafka to be ready..."
# for i in {1..30}; do
#     if $KAFKA_CMD $KAFKA_K8S_SH_LOC/kafka-broker-api-versions.sh --bootstrap-server $BOOTSTRAP_SERVER &> /dev/null; then
#         echo "✓ Kafka is ready"
#         break
#     fi
#     if [ $i -eq 30 ]; then
#         echo "✗ Kafka is not ready after 30 attempts"
#         exit 1
#     fi
#     echo "  Attempt $i/30..."
#     sleep 2
# done
# echo ""

# # Create transaction topic
# echo "Creating Kafka topic for transactions..."
# echo ""

# create_topic \
#     "$KAFKA_TOPIC_CREATE_TRANSACTIONS" \
#     3 \
#     1 \
#     86400000 \
#     "Purchase transactions and order events (1 day retention)"

# echo "✓ Migrate Kafka topics completed!"