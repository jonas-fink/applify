export const MAX_FILE_BYTES = 50 * 1024 * 1024;

const FILE_TYPES: Record<string, string> = {
    pdf: 'application/pdf',
    png: 'image/png',
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    gif: 'image/gif',
    webp: 'image/webp',
    txt: 'text/plain',
    csv: 'text/csv',
    md: 'text/markdown',
    json: 'application/json',
    zip: 'application/zip',
    doc: 'application/msword',
    docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    xls: 'application/vnd.ms-excel',
    xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    ppt: 'application/vnd.ms-powerpoint',
    pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
};

const BLOCKED = new Set([
    'exe',
    'bat',
    'cmd',
    'com',
    'msi',
    'dll',
    'sh',
    'ps1',
    'app',
    'scr',
    'jar',
]);

// Only these render in the browser. Everything else downloads.
export const isPreviewable = (contentType: string) =>
    contentType.startsWith('image/') || contentType === 'application/pdf';

export const FILE_ACCEPT = Object.keys(FILE_TYPES)
    .map((ext) => `.${ext}`)
    .join(',');

export const describeFile = (
    filename: string,
): { filename: string; contentType: string } | null => {
    const base = filename.split(/[/\\]/).pop()?.trim() ?? '';
    if (!base || base === '.' || base === '..' || base.length > 200) return null;
    if (/[\0\r\n"]/.test(base)) return null;
    const ext = base.includes('.') ? (base.split('.').pop()?.toLowerCase() ?? '') : '';
    if (!ext || BLOCKED.has(ext)) return null;
    const contentType = FILE_TYPES[ext];
    if (!contentType) return null;
    return { filename: base, contentType };
};
