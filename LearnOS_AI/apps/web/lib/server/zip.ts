import { deflateRawSync } from "node:zlib";

type ZipEntry = { content: string; name: string };

const fallbackEntryName = "artifact.md";

export function sanitizeZipEntryName(name: string, usedNames: Set<string>): string {
  const leafName = name.replaceAll("\\", "/").split("/").filter(Boolean).at(-1) ?? "";
  const normalized = leafName.replace(/[^A-Za-z0-9._-]/g, "_").replace(/^\.+/, "").slice(0, 180);
  const baseName = normalized && normalized !== "." && normalized !== ".." ? normalized : fallbackEntryName;
  const extensionIndex = baseName.lastIndexOf(".");
  const stem = extensionIndex > 0 ? baseName.slice(0, extensionIndex) : baseName;
  const extension = extensionIndex > 0 ? baseName.slice(extensionIndex) : "";
  let candidate = baseName;
  let suffix = 2;
  while (usedNames.has(candidate.toLowerCase())) {
    candidate = `${stem}-${suffix}${extension}`;
    suffix += 1;
  }
  usedNames.add(candidate.toLowerCase());
  return candidate;
}

function crc32(bytes: Uint8Array): number {
  let value = 0xffffffff;
  for (const byte of bytes) {
    value ^= byte;
    for (let bit = 0; bit < 8; bit += 1) value = (value >>> 1) ^ (0xedb88320 & -(value & 1));
  }
  return (value ^ 0xffffffff) >>> 0;
}

function writeUint16(target: number[], value: number): void { target.push(value & 0xff, (value >>> 8) & 0xff); }
function writeUint32(target: number[], value: number): void { target.push(value & 0xff, (value >>> 8) & 0xff, (value >>> 16) & 0xff, (value >>> 24) & 0xff); }

export function createZip(entries: readonly ZipEntry[]): Uint8Array {
  const encoder = new TextEncoder();
  const output: number[] = [];
  const centralDirectory: number[] = [];
  const usedNames = new Set<string>();
  let offset = 0;

  for (const entry of entries) {
    const name = encoder.encode(sanitizeZipEntryName(entry.name, usedNames));
    const source = encoder.encode(entry.content);
    const compressed = deflateRawSync(source);
    const checksum = crc32(source);
    writeUint32(output, 0x04034b50); writeUint16(output, 20); writeUint16(output, 0); writeUint16(output, 8);
    writeUint16(output, 0); writeUint16(output, 0); writeUint32(output, checksum); writeUint32(output, compressed.length); writeUint32(output, source.length); writeUint16(output, name.length); writeUint16(output, 0);
    output.push(...name, ...compressed);
    writeUint32(centralDirectory, 0x02014b50); writeUint16(centralDirectory, 20); writeUint16(centralDirectory, 20); writeUint16(centralDirectory, 0); writeUint16(centralDirectory, 8);
    writeUint16(centralDirectory, 0); writeUint16(centralDirectory, 0); writeUint32(centralDirectory, checksum); writeUint32(centralDirectory, compressed.length); writeUint32(centralDirectory, source.length); writeUint16(centralDirectory, name.length); writeUint16(centralDirectory, 0); writeUint16(centralDirectory, 0); writeUint16(centralDirectory, 0); writeUint16(centralDirectory, 0); writeUint32(centralDirectory, 0); writeUint32(centralDirectory, offset);
    centralDirectory.push(...name);
    offset = output.length;
  }

  const centralOffset = output.length;
  output.push(...centralDirectory);
  writeUint32(output, 0x06054b50); writeUint16(output, 0); writeUint16(output, 0); writeUint16(output, entries.length); writeUint16(output, entries.length); writeUint32(output, centralDirectory.length); writeUint32(output, centralOffset); writeUint16(output, 0);
  return Uint8Array.from(output);
}
