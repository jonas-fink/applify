import {
    DeleteObjectCommand,
    DeleteObjectsCommand,
    GetObjectCommand,
    HeadObjectCommand,
    ListObjectsV2Command,
    PutObjectCommand,
    S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

const UPLOAD_SECONDS = 300;
const DOWNLOAD_SECONDS = 60;

type Store = { client: S3Client; bucket: string };

let cached: Store | null = null;

const store = (): Store | null => {
    const endpoint = process.env.S3_ENDPOINT;
    const bucket = process.env.S3_BUCKET;
    const accessKeyId = process.env.S3_ACCESS_KEY_ID;
    const secretAccessKey = process.env.S3_SECRET_ACCESS_KEY;
    if (!endpoint || !bucket || !accessKeyId || !secretAccessKey) return null;
    if (!cached) {
        cached = {
            bucket,
            client: new S3Client({
                region: process.env.S3_REGION || 'auto',
                endpoint,
                credentials: { accessKeyId, secretAccessKey },
                requestChecksumCalculation: 'WHEN_REQUIRED',
                responseChecksumValidation: 'WHEN_REQUIRED',
            }),
        };
    }
    return cached;
};

export const storageConfigured = () => store() !== null;

export const presignUpload = async (key: string, contentType: string) => {
    const bucket = store();
    if (!bucket) return null;
    const url = await getSignedUrl(
        bucket.client,
        new PutObjectCommand({
            Bucket: bucket.bucket,
            Key: key,
            ContentType: contentType,
        }),
        { expiresIn: UPLOAD_SECONDS },
    );
    return url;
};

export const presignDownload = async (
    key: string,
    filename: string,
    contentType: string,
    disposition: 'inline' | 'attachment' = 'attachment',
) => {
    const bucket = store();
    if (!bucket) return null;
    const ascii = filename.replace(/[^\x20-\x7E]/g, '_').replace(/"/g, '');
    const url = await getSignedUrl(
        bucket.client,
        new GetObjectCommand({
            Bucket: bucket.bucket,
            Key: key,
            ResponseContentType: contentType,
            ResponseContentDisposition: `${disposition}; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(filename)}`,
        }),
        { expiresIn: DOWNLOAD_SECONDS },
    );
    return url;
};

export const inspectObject = async (key: string) => {
    const bucket = store();
    if (!bucket) return null;
    try {
        const head = await bucket.client.send(
            new HeadObjectCommand({ Bucket: bucket.bucket, Key: key }),
        );
        return {
            size: head.ContentLength ?? null,
            contentType: head.ContentType?.split(';')[0]?.trim().toLowerCase() ?? null,
        };
    } catch {
        return { size: null, contentType: null };
    }
};

export const deleteObject = async (key: string) => {
    const bucket = store();
    if (!bucket) throw new Error('Object storage is not configured.');
    await bucket.client.send(
        new DeleteObjectCommand({ Bucket: bucket.bucket, Key: key }),
    );
};

export const deleteProjectObjects = async (projectId: string) => {
    const bucket = store();
    if (!bucket) throw new Error('Object storage is not configured.');
    const prefix = `projects/${projectId}/`;
    let token: string | undefined;
    do {
        const listed = await bucket.client.send(
            new ListObjectsV2Command({
                Bucket: bucket.bucket,
                Prefix: prefix,
                ContinuationToken: token,
            }),
        );
        const objects = (listed.Contents ?? []).flatMap((item) =>
            item.Key ? [{ Key: item.Key }] : [],
        );
        if (objects.length > 0) {
            await bucket.client.send(
                new DeleteObjectsCommand({
                    Bucket: bucket.bucket,
                    Delete: { Objects: objects },
                }),
            );
        }
        token = listed.IsTruncated ? listed.NextContinuationToken : undefined;
    } while (token);
};
