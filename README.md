# ⚡ Flash Sale System

> A production-ready, Kubernetes-native flash sale platform handling **500+ concurrent users** with **zero overselling guarantees** and **sub-100ms response times**.

**Built by:** Ericko Yaputro  
**Status:** ✅ Production Ready (Validated with 192,438+ test requests)

---

## 📋 Table of Contents

- [System Overview](#-system-overview)
- [Architecture](#-architecture)
- [Stress Test Results](#-stress-test-results)
- [Quick Start](#-quick-start)
- [How to Run Manually (After Deployment)](#-how-to-run-manually-after-deployment)
- [Service URLs](#-service-urls)
- [Testing Guide](#-testing-guide)
- [Troubleshooting](#-troubleshooting)

---

## 🎯 System Overview

A Kubernetes-native flash sale platform handling **500+ concurrent users** with **zero overselling guarantees** and **sub-100ms response times**. Designed for horizontal auto-scaling with proven resilience under extreme load.

### Key Capabilities

- **500 concurrent browsers** (641 RPS sustained)
- **200 concurrent purchases** (108 TPS)
- **0% overselling** under race conditions
- **Auto-scaling** 1→8 pods automatically

### 🏗️ Architecture Diagram

![Flash Sale Architecture](flash-sale-architecture-ey.png)

### 🛠️ Technology Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Frontend** | React + Vite | Modern UI with fast HMR |
| **Backend** | Node.js + Express | Event-driven, non-blocking |
| **Cache** | Redis | Sub-ms atomic operations |
| **Database** | MongoDB | Flexible schema + unique indexes |
| **Queue** | Kafka | High-throughput async processing |
| **Orchestration** | Kubernetes | Auto-scaling + self-healing |
| **Testing** | Jest + k6 | Unit + integration + stress tests

### 📋 System Assumptions
1. Flash sale items are set manually via Postman (simulates external system)
2. Status updates (UPCOMING → ACTIVE) handled by external scheduler, but the system can scan if time has ended.
3. Time in system is UTC +0.
4. No API Gateway yet - frontend connects directly to services
5. Single Kubernetes node for local testing (production uses multi-node cluster)

---

## 🏛️ Architecture

### Core Architecture Decisions

1. **Event-Driven Microservices**
2. **Redis-First Stock Management**
3. **Kafka Async Processing**
4. **Dual-Layer Safety: Redis + MongoDB**
5. **JWT Stateless Auth**
6. **Kubernetes Horizontal Pod Autoscaling**

### Why This Architecture Works

| Decision | Impact |
|----------|--------|
| **Redis atomicity** | Zero race conditions |
| **Kafka async** | Fast user feedback, reliable processing |
| **HPA auto-scaling** | Handles 10x spikes automatically |
| **Dual-layer safety** | Even if Redis fails, MongoDB prevents duplicates |
| **Stateless services** | Infinite horizontal scaling |

---

## 📈 Stress Test Results

### Performance Summary

| Service | Concurrent Users | RPS | P95 Latency | Error Rate | Auto-Scaling |
|---------|-----------------|-----|-------------|------------|--------------|
| **ms-flash-sale** | 500 | 641 | **0.92ms** | 0.60% | 1→8 pods ✅ |
| **ms-transactions** | 200 | 108 | **73.71ms** | 0.19% | 1→8 pods ✅ |
| **ms-users** | 200 | 39 | **7.85ms** | 0.00% | 1→3 pods ✅ |

### Critical Achievements

- ✅ **Zero overselling** (200 buyers, 100 items → exactly 100 success)
- ✅ **Zero duplicate purchases** (MongoDB unique constraint validated)
- ✅ **Auto-scaling validated** (1→8 pods under load, back to 1 on idle)
- ✅ **192,438 total HTTP requests** processed successfully

### 📊 Detailed Reports

- [ms-flash-sale Results](./backend/cicd/stress-tests/results-ms-flash-sale/MS_FLASH_SALE_STRESS_TEST_RESULTS.md)
- [ms-transactions Results](./backend/cicd/stress-tests/results-ms-transactions/MS_TRANSACTIONS_STRESS_TEST_RESULTS.md)
- [ms-users Results](./backend/cicd/stress-tests/results-ms-users/MS_USERS_STRESS_TEST_RESULTS.md)

---

## 🚀 Quick Start

### Prerequisites

- **Docker Desktop** (with Kubernetes enabled)
- **8GB RAM minimum** for local deployment
- **Node.js** v18+ (for frontend)
- **kubectl** CLI
- **Kompose** (`brew install kompose`)

### Step 1: Enable Kubernetes in Docker Desktop

1. Open **Docker Desktop** → **Settings**
2. Go to **Kubernetes** tab
3. ✅ Check **"Enable Kubernetes"**
4. Configure:
   - **Cluster Type:** `kind`
   - **Nodes:** `1`
   - **Version:** `1.34.0`
5. Click **Apply & Restart**
6. Wait for "Kubernetes is running" ✅

### Step 2: Deploy All Services

```bash
# Navigate to backend directory
cd backend

# Deploy all microservices + dependencies
bash deploy.sh

# Wait for all pods to be ready
kubectl get pods --watch
```

**Expected output:**
```bash
NAME                                READY   STATUS              AGE
kafka-k8s-xxxxxxxxxx-xxxxx          0/1     ContainerCreating   5s
mongodb-k8s-xxxxxxxxxx-xxxxx        0/1     ContainerCreating   5s
redis-k8s-xxxxxxxxxx-xxxxx          0/1     ContainerCreating   5s

# After ~30-60 seconds:
NAME                                READY   STATUS    AGE
kafka-k8s-xxxxxxxxxx-xxxxx          1/1     Running   45s
mongodb-k8s-xxxxxxxxxx-xxxxx        1/1     Running   45s
redis-k8s-xxxxxxxxxx-xxxxx          1/1     Running   45s
ms-flash-sale-xxxxxxxxxx-xxxxx      1/1     Running   30s
ms-users-xxxxxxxxxx-xxxxx           1/1     Running   30s
ms-transactions-xxxxxxxxxx-xxxxx    0/1     CrashLoopBackOff   30s  ⚠️ Expected
worker-transactions-xxxxxxxxxx-xxxxx 0/1    CrashLoopBackOff   30s  ⚠️ Expected
```

> **Important Notes:**
> - ms-transactions and worker-transactions will fail initially with CrashLoopBackOff status
> - This is expected behavior - they require database migrations to be run first
> - Ensure kafka-k8s shows READY 1/1 and STATUS Running before proceeding to Step 3
> - Total deployment time: ~1-2 minutes

### Step 3: Start Proxy & Run Migrations

**Terminal 1 (keep running):**
```bash
cd backend
bash proxy-k8s-local.sh
```
**Expected output:**
```bash
Starting port forwarding for all services...

Forwarding from 127.0.0.1:3000 -> 3000
Forwarding from [::1]:3000 -> 3000

Forwarding from 127.0.0.1:3001 -> 3001
Forwarding from [::1]:3001 -> 3001

Forwarding from 127.0.0.1:3002 -> 3002
Forwarding from [::1]:3002 -> 3002

Forwarding from 127.0.0.1:27017 -> 27017
Forwarding from [::1]:27017 -> 27017

Forwarding from 127.0.0.1:6379 -> 6379
Forwarding from [::1]:6379 -> 6379

Forwarding from 127.0.0.1:30092 -> 9092
Forwarding from [::1]:30092 -> 9092
```

> Note: Keep this terminal running. Do not close it.

**Terminal 2:**
```bash
cd backend
bash migrate.sh
```
**Expected output:**
```bash
test> // Create users database

test> use users;
switched to db users
users> db.createCollection('users');
{ ok: 1 }
users> db.createCollection('token_used');
{ ok: 1 }
users> 
...
...
transactions_test> print("\n✓ Migration completed successfully");

✓ Migration completed successfully
transactions_test> 

transactions_test> 
Migration script finished!
...
...
----------------------------------------
📝 Creating Kafka topic...
...
...
✅ Topic created! Listing all topics:
CREATE-TRANSACTIONS
CREATE-TRANSACTIONS-TEST
```

**Verify all services are now healthy:**
```bash
kubectl get pods
```

**Expected output (all pods should now be Running):**
```bash
NAME                                READY   STATUS    RESTARTS   AGE
kafka-k8s-xxxxxxxxxx-xxxxx          1/1     Running   0          3m
mongodb-k8s-xxxxxxxxxx-xxxxx        1/1     Running   0          3m
redis-k8s-xxxxxxxxxx-xxxxx          1/1     Running   0          3m
ms-flash-sale-xxxxxxxxxx-xxxxx      1/1     Running   0          2m
ms-users-xxxxxxxxxx-xxxxx           1/1     Running   0          2m
ms-transactions-xxxxxxxxxx-xxxxx    1/1     Running   2          2m  ✅ Now Running
worker-transactions-xxxxxxxxxx-xxxxx 1/1    Running   2          2m  ✅ Now Running
```

> Success Indicators:
> - All pods show READY 1/1
> - All pods show STATUS Running
> - ms-transactions and worker-transactions may show RESTARTS 1-3 (this is normal - they restarted after migrations)
> - If any pod still shows CrashLoopBackOff, wait 30 seconds and check again

### Step 4: Start Frontend

```bash
cd frontend
npm install
npm run dev
```

**Expected output:**
```bash
> frontend@0.0.0 dev
> vite

  VITE v5.4.10  ready in 523 ms

  ➜  Local:   http://localhost:5173/
  ➜  Network: use --host to expose
  ➜  press h + enter to show help
```

**Access the application:**

Open browser and navigate to: `http://localhost:5173`.  

**What you should see:**

- Flash Sale homepage
- Login/Register buttons
- Active flash sale items (if any are registered)
- Clean, responsive UI

> Note: Keep this terminal running to keep the frontend server active.

### Step 5: Import Postman Collection

**Files to import:**
1. `backend/Flash Sale Test.postman_collection.json` - API endpoints collection
2. `backend/local-k8s.postman_environment.json` - Environment variables

---

**Import Steps:**

1. **Open Postman**

2. **Import Collection:**
   - Click **Import** button (top-left)
   - Click **Choose Files** or drag & drop
   - Select: `backend/Flash Sale Test.postman_collection.json`
   - Click **Import**

3. **Import Environment:**
   - Click **Import** button again
   - Select: `backend/local-k8s.postman_environment.json`
   - Click **Import**

4. **Activate Environment:**
   - Click environment dropdown (top-right)
   - Select: **local-k8s**
   - Verify variables are loaded:
     - `ms-flash-sale-url`: `http://localhost:3000`
     - `ms-users-url`: `http://localhost:3001`
     - `ms-transactions-url`: `http://localhost:3002`

---

## 🔄 How to Run Manually (After Deployment)

### Quick Start Commands

**1. Start Frontend:**
```bash
cd frontend
npm run dev
```
- Access: http://localhost:5173

**2. Register Flash Sale Item (Postman):**

- Endpoint: {{ms-flash-sale-url}}/flash-sale-item/register
- URL: http://localhost:3000/flash-sale-item/register (after proxy is running)
- Open the **ACTIVE** case to trigger easier

**Test Cases to Validate:**

- ✅ UPCOMING - Flash sale starts in the future
- ✅ ACTIVE - Flash sale currently running
- ✅ ENDED - Stock depleted
- ✅ EXPIRED - Time expired

**3. Complete Purchase Flow:**

- Register/login user via Postman or Frontend
- Browse active flash sale items
- Create transaction
- Check transaction status

> Note: Ensure proxy is running (bash proxy-k8s-local.sh) before testing.

---

## 🌐 Service URLs

After starting the proxy (`bash proxy-k8s-local.sh`), access services at:

| Service | URL | Purpose |
|---------|-----|---------|
| **ms-flash-sale** | `http://localhost:3000` | Flash sale catalog API |
| **ms-users** | `http://localhost:3001` | Authentication API |
| **ms-transactions** | `http://localhost:3002` | Transaction/Purchase API |
| **Kafka Broker** | `localhost:9092` | Message queue |
| **MongoDB** | `localhost:27017` | Database |
| **Redis** | `localhost:6379` | Cache & stock management |
| **Frontend** | `http://localhost:5173` | User interface |

> **Note:** Proxy must be running for these URLs to work. Start proxy with: `bash proxy-k8s-local.sh`

---
## 🧪 Testing Guide

### 1. Unit Tests

```bash
cd backend/ms-<service-name>
npm run test:unit
```

### 2. Integration Tests
**Prerequisites:**

```bash
# Ensure all pods are running
kubectl get pods  # All should be READY 1/1, STATUS Running

# Start proxy
cd backend
bash proxy-k8s-local.sh
```

Run tests:
```bash
cd backend/ms-<service-name>
npm run test:integration
```

### 3. Load/Stress Tests
**Setup**
```bash
# Install k6
brew install k6

# Install watch for live monitoring
brew install watch
```

**Run tests**
```bash
# 1. Choose test to run
cd backend
# Edit load-test.sh and uncomment desired test:
# - TEST_MS_FLASH_SALE
# - TEST_MS_TRANSACTIONS
# - TEST_MS_USERS

# 2. Run stress test
bash stress-test.sh

# 3. Monitor auto-scaling (in another terminal)
watch kubectl get hpa
```

**View results:**

- **Live dashboard:** http://localhost:5665 (Grafana)  
- **HTML reports:** backend/cicd/stress-tests/results-<ms-name>/stress-test-results-*.html

>Note: Restart the proxy if you did any redeployment: `bash proxy-k8s-local.sh`
