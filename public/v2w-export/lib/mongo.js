import { MongoClient } from 'mongodb';

let cached = global._mongoClient;
if (!cached) cached = global._mongoClient = { client: null, promise: null };

export async function getDb() {
  if (!cached.client) {
    if (!cached.promise) {
      cached.promise = MongoClient.connect(process.env.MONGO_URL).then((c) => {
        cached.client = c;
        return c;
      });
    }
    await cached.promise;
  }
  const dbName = process.env.DB_NAME || 'voicetowebsite';
  return cached.client.db(dbName);
}
