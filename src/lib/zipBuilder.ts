export interface ZipFileEntry {
  path: string;
  content: string;
}

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

export function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC32_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function writeUint16(view: DataView, offset: number, value: number): void {
  view.setUint16(offset, value & 0xffff, true);
}

function writeUint32(view: DataView, offset: number, value: number): void {
  view.setUint32(offset, value >>> 0, true);
}

/**
 * Builds a valid uncompressed (STORE, method 0) PKZIP archive with UTF-8 flag.
 * Compatible with macOS Archive Utility, Windows Explorer, and Linux unzip.
 */
export function buildZipArchive(entries: ZipFileEntry[], rootFolder = 'timebucks_selenium_scraper'): Uint8Array<ArrayBuffer> {
  const encoder = new TextEncoder();
  const localChunks: Uint8Array[] = [];
  const centralChunks: Uint8Array[] = [];

  let offset = 0;

  for (const entry of entries) {
    const cleanPath = rootFolder
      ? `${rootFolder.replace(/\/+$/, '')}/${entry.path.replace(/^\/+/, '')}`
      : entry.path.replace(/^\/+/, '');
    const nameBytes = encoder.encode(cleanPath);
    const dataBytes = encoder.encode(entry.content);
    const crc = crc32(dataBytes);
    const size = dataBytes.length;

    // Local file header (30 bytes + filename)
    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    writeUint32(lv, 0, 0x04034b50); // Local file header signature
    writeUint16(lv, 4, 20); // Version needed to extract (2.0)
    writeUint16(lv, 6, 0x0800); // General purpose bit flag (UTF-8)
    writeUint16(lv, 8, 0); // Compression method (0 = store)
    writeUint16(lv, 10, 0); // Mod time
    writeUint16(lv, 12, 0x5421); // Mod date
    writeUint32(lv, 14, crc);
    writeUint32(lv, 18, size);
    writeUint32(lv, 22, size);
    writeUint16(lv, 26, nameBytes.length);
    writeUint16(lv, 28, 0); // Extra field length
    localHeader.set(nameBytes, 30);

    localChunks.push(localHeader, dataBytes);

    // Central directory header (46 bytes + filename)
    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    writeUint32(cv, 0, 0x02014b50); // Central directory signature
    writeUint16(cv, 4, 20); // Version made by
    writeUint16(cv, 6, 20); // Version needed
    writeUint16(cv, 8, 0x0800); // UTF-8 flag
    writeUint16(cv, 10, 0); // Compression method (store)
    writeUint16(cv, 12, 0); // Mod time
    writeUint16(cv, 14, 0x5421); // Mod date
    writeUint32(cv, 16, crc);
    writeUint32(cv, 20, size);
    writeUint32(cv, 24, size);
    writeUint16(cv, 28, nameBytes.length);
    writeUint16(cv, 30, 0); // Extra field length
    writeUint16(cv, 32, 0); // Comment length
    writeUint16(cv, 34, 0); // Disk number start
    writeUint16(cv, 36, 0); // Internal file attributes
    writeUint32(cv, 38, 0); // External file attributes
    writeUint32(cv, 42, offset); // Relative offset of local header
    centralHeader.set(nameBytes, 46);

    centralChunks.push(centralHeader);
    offset += localHeader.length + dataBytes.length;
  }

  const centralDirSize = centralChunks.reduce((sum, chunk) => sum + chunk.length, 0);
  const centralDirOffset = offset;

  // End of central directory record (22 bytes)
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  writeUint32(ev, 0, 0x06054b50);
  writeUint16(ev, 4, 0);
  writeUint16(ev, 6, 0);
  writeUint16(ev, 8, entries.length);
  writeUint16(ev, 10, entries.length);
  writeUint32(ev, 12, centralDirSize);
  writeUint32(ev, 16, centralDirOffset);
  writeUint16(ev, 20, 0);

  const totalSize = centralDirOffset + centralDirSize + eocd.length;
  const archive = new Uint8Array(totalSize);
  let cursor = 0;

  for (const chunk of localChunks) {
    archive.set(chunk, cursor);
    cursor += chunk.length;
  }
  for (const chunk of centralChunks) {
    archive.set(chunk, cursor);
    cursor += chunk.length;
  }
  archive.set(eocd, cursor);

  return archive;
}
