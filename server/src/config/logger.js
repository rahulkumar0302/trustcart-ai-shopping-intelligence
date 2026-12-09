const serializeMeta = (meta) => {
  if (!meta || Object.keys(meta).length === 0) return '';
  try {
    return ` ${JSON.stringify(meta)}`;
  } catch {
    return '';
  }
};

export const logger = {
  info(message, meta) {
    console.log(`[INFO] ${new Date().toISOString()} ${message}${serializeMeta(meta)}`);
  },
  warn(message, meta) {
    console.warn(`[WARN] ${new Date().toISOString()} ${message}${serializeMeta(meta)}`);
  },
  error(message, meta) {
    console.error(`[ERROR] ${new Date().toISOString()} ${message}${serializeMeta(meta)}`);
  },
};
