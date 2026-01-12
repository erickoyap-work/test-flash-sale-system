set -e

echo "🚀 Setting up Minikube for Flash Sale System"
echo "=============================================="
echo ""

# 1. Check if minikube is installed
if ! command -v minikube &> /dev/null; then
    echo "Installing Minikube..."
    brew install minikube
fi

# 2. Check if minikube is running, start if not
if ! minikube status &>/dev/null; then
    echo "Starting Minikube..."
    minikube start --cpus=8 --memory=12000 --disk-size=20g --driver=docker

    echo "Enabling storage addons..."
    minikube addons enable storage-provisioner
    minikube addons enable default-storageclass
else
    echo "✅ Minikube is already running"
fi

# 3. Use Minikube context
kubectl config use-context minikube

# 4. Point to Minikube's Docker daemon
echo "Configuring Docker to use Minikube..."
eval $(minikube docker-env)


# 4. Pre-load heavy base images from local Docker cache (one-time transfer)
echo "📦 Loading base images into Minikube (if not already present)..."

# Check and load Redis
if ! minikube ssh "docker images redis:latest -q" 2>/dev/null | grep -q .; then
    echo "  Loading redis:latest..."
    docker pull redis:latest 2>/dev/null || echo "  (using cached)"
    minikube image load redis:latest
else
    echo "  ✅ redis:latest already in Minikube"
fi

# Check and load MongoDB
if ! minikube ssh "docker images mongodb/mongodb-community-server:latest -q" 2>/dev/null | grep -q .; then
    echo "  Loading mongodb:latest..."
    docker pull mongodb/mongodb-community-server:latest 2>/dev/null || echo "  (using cached)"
    minikube image load mongodb/mongodb-community-server:latest
else
    echo "  ✅ mongodb:latest already in Minikube"
fi

# Check and load Kafka
if ! minikube ssh "docker images apache/kafka:latest -q" 2>/dev/null | grep -q .; then
    echo "  Loading kafka:latest..."
    docker pull apache/kafka:latest 2>/dev/null || echo "  (using cached)"
    minikube image load apache/kafka:latest
else
    echo "  ✅ kafka:latest already in Minikube"
fi

echo "✅ Base images ready"
echo ""