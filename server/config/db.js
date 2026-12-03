import dns from 'node:dns';
import mongoose from 'mongoose';

// Some local/ISP DNS resolvers fail or time out on MongoDB Atlas SRV queries.
// Probe the SRV record quickly and fall back to public DNS for Node if needed.
const ensureSrvResolvable = async (uri) => {
  if (!uri.startsWith('mongodb+srv://')) return;
  try {
    const afterScheme = uri.slice('mongodb+srv://'.length);
    const atIdx = afterScheme.lastIndexOf('@');
    const hostPart = (atIdx >= 0 ? afterScheme.slice(atIdx + 1) : afterScheme).split('/')[0].split('?')[0];
    if (!hostPart) return;

    await Promise.race([
      dns.promises.resolveSrv(`_mongodb._tcp.${hostPart}`),
      new Promise((_, reject) => setTimeout(() => reject(new Error('SRV_TIMEOUT')), 3000)),
    ]);
  } catch {
    dns.setServers(['8.8.8.8', '1.1.1.1']);
  }
};

export const connectDB = async () => {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('MONGODB_URI is not set in environment variables');
  }

  await ensureSrvResolvable(uri);
  const conn = await mongoose.connect(uri);
  console.log(`MongoDB connected: ${conn.connection.host}`);
};
