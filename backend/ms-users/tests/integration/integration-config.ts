import { MongoClient, Db } from 'mongodb';

let mongoClient: MongoClient;
let db: Db;

// Set environment variables

export const setupTestDB = async () => {
  const mongoUrl = process.env.MONGO_URL!;
  const dbName = process.env.MONGO_DB_NAME!;

  mongoClient = new MongoClient(mongoUrl);
  await mongoClient.connect();
  db = mongoClient.db(dbName);

  return { client: mongoClient, db };
};

export const teardownTestDB = async () => {
  if (db) {
    // Clean up all collections
    const collections = await db.listCollections().toArray();
    for (const collection of collections) {
      await db.collection(collection.name).deleteMany({});
    }
  }
  
  if (mongoClient) {
    await mongoClient.close();
  }
};

export const getTestDB = () => db;
export const getMongoClient = () => mongoClient;