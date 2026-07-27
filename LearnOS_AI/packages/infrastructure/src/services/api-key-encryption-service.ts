import { createCipheriv, createDecipheriv, createHmac, randomBytes } from "node:crypto";

export type EncryptedApiKey = {
  authTag: string;
  ciphertext: string;
  iv: string;
};

export class ApiKeyEncryptionService {
  private readonly key: Buffer;

  constructor(masterKey: string) {
    const key = Buffer.from(masterKey, "base64");
    if (key.byteLength !== 32) {
      throw new Error("API_KEY_ENCRYPTION_KEY must be a base64-encoded 32-byte key.");
    }
    this.key = key;
  }

  encrypt(plaintext: string): EncryptedApiKey {
    const iv = randomBytes(12);
    const cipher = createCipheriv("aes-256-gcm", this.key, iv);
    const ciphertext = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);

    return {
      ciphertext: ciphertext.toString("base64"),
      iv: iv.toString("base64"),
      authTag: cipher.getAuthTag().toString("base64"),
    };
  }

  decrypt(encrypted: EncryptedApiKey): string {
    const decipher = createDecipheriv("aes-256-gcm", this.key, Buffer.from(encrypted.iv, "base64"));
    decipher.setAuthTag(Buffer.from(encrypted.authTag, "base64"));
    const plaintext = Buffer.concat([
      decipher.update(Buffer.from(encrypted.ciphertext, "base64")),
      decipher.final(),
    ]);

    return plaintext.toString("utf8");
  }

  fingerprint(value: string): string {
    return createHmac("sha256", this.key).update(value, "utf8").digest("hex");
  }
}
