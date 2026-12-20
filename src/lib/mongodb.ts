import mongoose from 'mongoose';

// Défense contre l'injection NoSQL : tout objet contenant un opérateur ($gt, $ne, $where…) dans un filtre
// de requête est neutralisé (traité comme une valeur littérale). Les opérateurs voulus passent par mongoose.trusted().
mongoose.set('sanitizeFilter', true);
mongoose.set('strictQuery', true);

interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
}

const globalForMongoose = globalThis as unknown as { mongoose?: MongooseCache };
const cached: MongooseCache = (globalForMongoose.mongoose ??= { conn: null, promise: null });

function getUri(): string {
  const uri = process.env.MONGODB_URI;
  if (uri) return uri;
  if (process.env.NODE_ENV === 'production') {
    throw new Error('MONGODB_URI manquant');
  }
  return 'mongodb://localhost:27017/candle-ecommerce';
}

async function dbConnect() {
  if (cached.conn) return cached.conn;

  if (!cached.promise) {
    cached.promise = mongoose.connect(getUri(), { bufferCommands: false }).catch(err => {
      cached.promise = null;
      throw err;
    });
  }
  cached.conn = await cached.promise;
  return cached.conn;
}

export default dbConnect;
