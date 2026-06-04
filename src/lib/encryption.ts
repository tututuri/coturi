import CryptoJS from 'crypto-js';

const ENCRYPTION_KEY = (import.meta as any).env?.VITE_ENCRYPTION_KEY || 'default-turi-socials-key-32chars';

export function encryptData(data: string): string {
  return CryptoJS.AES.encrypt(data, ENCRYPTION_KEY).toString();
}

export function decryptData(encryptedData: string): string {
  try {
    const bytes = CryptoJS.AES.decrypt(encryptedData, ENCRYPTION_KEY);
    return bytes.toString(CryptoJS.enc.Utf8);
  } catch (error) {
    console.error('Failed to decrypt data', error);
    return 'Decryption failed';
  }
}
