import crypto from 'crypto';

// AES-256-GCM encryption for secrets stored in the database (e.g. the SMTP
// password). The key comes from EMAIL_ENCRYPTION_KEY, falling back to
// JWT_SECRET. If that secret changes, stored secrets must be re-entered.
const getKey = () => {
  const secret = process.env.EMAIL_ENCRYPTION_KEY || process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('EMAIL_ENCRYPTION_KEY or JWT_SECRET must be set to store encrypted secrets');
  }
  return crypto.createHash('sha256').update(secret).digest();
};

export const encrypt = (plainText) => {
  if (!plainText) return '';
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', getKey(), iv);
  const encrypted = Buffer.concat([cipher.update(plainText, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return [iv, tag, encrypted].map((b) => b.toString('base64')).join(':');
};

export const decrypt = (payload) => {
  if (!payload) return '';
  const [iv, tag, encrypted] = payload.split(':').map((p) => Buffer.from(p, 'base64'));
  const decipher = crypto.createDecipheriv('aes-256-gcm', getKey(), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(encrypted), decipher.final()]).toString('utf8');
};

export default { encrypt, decrypt };
