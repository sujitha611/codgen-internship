import mongoose from 'mongoose';
import { getMongoUri } from './env.js';

/**
 * Connect to MongoDB Atlas using MONGO_URI or MONGODB_URI.
 */
export async function connectDB(uri = getMongoUri()) {
  if (!uri) {
    throw new Error(
      'MONGO_URI (or MONGODB_URI) is not defined. Configure week-3/SplitEasy/server/.env.'
    );
  }

  mongoose.set('strictQuery', true);
  await mongoose.connect(uri);
  return mongoose.connection;
}
