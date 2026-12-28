import mongoose from 'mongoose';

/**
 * Connect to MongoDB using the configured MONGODB_URI.
 */
export async function connectDB(
  uri = process.env.MONGO_URI || process.env.MONGODB_URI
) {
  if (!uri) {
    throw new Error(
      'MONGO_URI (or MONGODB_URI) is not defined. Add it to server/.env or week-2/SplitEasy/.env.'
    );
  }

  mongoose.set('strictQuery', true);
  await mongoose.connect(uri);
  return mongoose.connection;
}
