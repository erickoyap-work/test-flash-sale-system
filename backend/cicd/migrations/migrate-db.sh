#!/bin/bash

# source ./_env.sh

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

// add unique index on email field
db.users.createIndex(
    { email: 1 }, 
    { unique: true }
);

// Create app user for users database
db.createUser({
  user: "$APP_USER",
  pwd: "$APP_PASSWORD",
  roles: [
    { role: "readWrite", db: "users" }
  ]
});


print("✓ Created 'users' database and user");

// Create users_test database
use users_test;
db.createCollection('users');
db.createCollection('token_used');

// add unique index on email field
db.users.createIndex(
    { email: 1 }, 
    { unique: true }
);

// Create app user for users_test database
db.createUser({
  user: "$APP_USER",
  pwd: "$APP_PASSWORD",
  roles: [
    { role: "readWrite", db: "users_test" }
  ]
});

print("✓ Created 'users_test' database and user");

// Create transactions database
use transactions;
db.createCollection('transactions');

db.transactions.createIndex(
    { transactionId: 1 }, 
    { unique: true }
);

db.transactions.createIndex(
  { userId: 1, itemId: 1, status: 1 },
  { 
    unique: true,
    partialFilterExpression: { status: "SUCCESS" }
  }
);

db.transactions.createIndex(
  { userId: 1, itemId: 1, remainingStock: 1 },
  { 
    unique: true,
    partialFilterExpression: { status: "SUCCESS" },
    name: 'unique_user_item_success'
  }
);

// Create app user for transactions database
db.createUser({
  user: "$APP_USER",
  pwd: "$APP_PASSWORD",
  roles: [
    { role: "readWrite", db: "transactions" }
  ]
});

print("✓ Created 'transactions' database and user");

// Create transactions_test database
use transactions_test;
db.createCollection('transactions');

db.transactions.createIndex(
    { transactionId: 1 }, 
    { unique: true }
);

db.transactions.createIndex(
  { userId: 1, itemId: 1, status: 1 },
  { 
    unique: true,
    partialFilterExpression: { status: "SUCCESS" }
  }
);

db.transactions.createIndex(
  { userId: 1, itemId: 1, remainingStock: 1 },
  { 
    unique: true,
    partialFilterExpression: { status: "SUCCESS" },
    name: 'unique_user_item_success'
  }
);

// Create app user for transactions_test database
db.createUser({
  user: "$APP_USER",
  pwd: "$APP_PASSWORD",
  roles: [
    { role: "readWrite", db: "transactions_test" }
  ]
});

print("✓ Created 'transactions_test' database and user");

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