# Stop minikube
minikube stop

# List all contexts
kubectl config get-contexts

# Switch to docker-desktop
kubectl config use-context docker-desktop

# Verify current context
kubectl config current-context

# Verify connection
kubectl get nodes

kubectl apply -f cicd/kafka-manifest.yaml

# build the docker images
docker compose -f docker-compose.yml build 

# install kompose if not available
if ! command -v kompose &> /dev/null; then
    echo "kompose not found, installing..."
    curl -L https://github.com/kubernetes/kompose/releases/download/v1.31.2/kompose-darwin-amd64 -o kompose
    chmod +x kompose
    sudo mv kompose /usr/local/bin/kompose
fi

# convert from docker compose to kubernetes manifests
kompose convert -f docker-compose.yml -o cicd/kubernetes-manifests.yaml

# apply the manifests to the cluster
kubectl apply -f cicd/kubernetes-manifests.yaml

# apply the HPA configuration
kubectl apply -f cicd/hpa.yaml

# there has to be a simple way to force update
kubectl rollout restart deployment/ms-flash-sale
kubectl rollout restart deployment/ms-users
kubectl rollout restart deployment/ms-transactions
kubectl rollout restart deployment/worker-transactions

# Install metrics-server
kubectl apply -f https://github.com/kubernetes-sigs/metrics-server/releases/latest/download/components.yaml

# For local k8s, disable TLS verification:
kubectl patch deployment metrics-server -n kube-system --type=json \
  -p='[{"op":"add","path":"/spec/template/spec/containers/0/args/-","value":"--kubelet-insecure-tls"}]'

kubectl get pods