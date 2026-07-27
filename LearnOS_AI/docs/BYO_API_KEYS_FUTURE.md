# Future BYO API Key Support

Build Week uses only `OPENAI_API_KEY`, held server-side and never returned to clients. Future support requires an `ApiKeyEncryptionService`, envelope encryption through a KMS, authenticated AES-GCM decryption, server-only key resolution, and audited user-owned API-key use.
