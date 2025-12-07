while true; do
    kubectl port-forward service/ms-flash-sale 3000:3000 &
    kubectl port-forward service/ms-users 3001:3001 &
    kubectl port-forward service/redis 6379:6379 &
    kubectl port-forward service/mongodb 27017:27017
    
    trap 'kill $(jobs -p); break' INT

    # Exit loop if port-forward exits successfully (clean termination)
    if [ $? -eq 0 ]; then
        break
    fi

    echo "Port-forward failed, restarting in 1 second..."
    sleep 1
done