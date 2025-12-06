# build the docker images
docker compose build

# convert from docker compose to kubernetes manifests
kompose convert -f docker-compose.yml -o cicd/kubernetes-manifests.yaml

# apply the manifests to the cluster
kubectl apply -f cicd/kubernetes-manifests.yaml

# there has to be a simple way to force update
kubectl rollout restart deployment/ms-flash-sale

# temporary port-forwarding for testing
kubectl port-forward service/ms-flash-sale 3000:3000

# kubectl port-forward service/ms-flash-sale 3000:3000 & \
# kubectl port-forward service/redis 6379:6379