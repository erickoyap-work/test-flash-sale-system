#!/bin/bash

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

echo "Starting MongoDB migration..."

# Wait for MongoDB to be ready
echo "Waiting for MongoDB to be ready..."
sleep 5

# Check if mongosh is installed, if not install it via brew
if ! command -v mongosh &> /dev/null; then
    echo "mongosh not found. Installing via Homebrew..."
    if ! command -v brew &> /dev/null; then
        echo "Error: Homebrew is not installed. Please install Homebrew first."
        exit 1
    fi
    brew install mongosh
    echo "✓ mongosh installed successfully"
else
    echo "✓ mongosh is already installed"
fi

# Connect to MongoDB and create databases if they don't exist
mongosh --host $MONGO_HOST --port $MONGO_PORT -u $MONGO_USER -p $MONGO_PASSWORD --authenticationDatabase $MONGO_AUTH_DB <<EOF

// Create users database
use users;
db.createCollection('users');
db.createCollection('token_used');

// Create app user for users database
db.createUser({
  user: "$APP_USER",
  pwd: "$APP_PASSWORD",
  roles: [
    { role: "readWrite", db: "users" }
  ]
});

print("✓ Created 'users' database and user");

// Create transactions database
use transactions;
db.createCollection('transactions');

// Create app user for transactions database
db.createUser({
  user: "$APP_USER",
  pwd: "$APP_PASSWORD",
  roles: [
    { role: "readWrite", db: "transactions" }
  ]
});

print("✓ Created 'transactions' database and user");

// List all databases
print("\nExisting databases:");
db.adminCommand('listDatabases').databases.forEach(function(db) {
  print("  - " + db.name);
});

print("\n✓ Migration completed successfully");

EOF

echo ""
echo "Migration script finished!"
echo ""
echo "Connection strings:"
echo "  Users DB:        mongodb://$APP_USER:$APP_PASSWORD@localhost:27017/users?authSource=users"
echo "  Transactions DB: mongodb://$APP_USER:$APP_PASSWORD@localhost:27017/transactions?authSource=transactions"