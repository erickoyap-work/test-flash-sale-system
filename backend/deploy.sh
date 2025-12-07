# build the docker images
docker compose build

# convert from docker compose to kubernetes manifests
kompose convert -f docker-compose.yml -o cicd/kubernetes-manifests.yaml

# apply the manifests to the cluster
kubectl apply -f cicd/kubernetes-manifests.yaml

# apply the HPA configuration
kubectl apply -f cicd/hpa.yaml

# there has to be a simple way to force update
kubectl rollout restart deployment/ms-flash-sale
kubectl rollout restart deployment/ms-users

