import { v2 as cloudinary } from 'cloudinary';
import admin from 'firebase-admin';

function getAdmin() {
  if (!admin.apps.length) {
    const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
    if (!raw) throw new Error('FIREBASE_SERVICE_ACCOUNT is not configured');
    admin.initializeApp({ credential: admin.credential.cert(JSON.parse(raw)) });
  }
  return admin;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  try {
    const authHeader = req.headers.authorization || '';
    const match = authHeader.match(/^Bearer (.+)$/);
    if (!match) return res.status(401).json({ error: 'Authentication required' });
    const decoded = await getAdmin().auth().verifyIdToken(match[1]);
    if (decoded.uid !== 'RyfUXGgsszTKtd9nRTTpomFsgXF2') {
      return res.status(403).json({ error: 'Admin only' });
    }
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
    const apiKey = process.env.CLOUDINARY_API_KEY;
    const apiSecret = process.env.CLOUDINARY_API_SECRET;
    if (!cloudName || !apiKey || !apiSecret) {
      return res.status(500).json({ error: 'Cloudinary server settings are incomplete' });
    }
    cloudinary.config({ cloud_name: cloudName, api_key: apiKey, api_secret: apiSecret, secure: true });
    const timestamp = Math.floor(Date.now() / 1000);
    const signature = cloudinary.utils.api_sign_request({ timestamp }, apiSecret);
    return res.status(200).json({ timestamp, signature, apiKey });
  } catch (error) {
    console.error('sign-upload error:', error.message);
    return res.status(500).json({ error: 'Could not create upload signature' });
  }
}