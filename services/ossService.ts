import OSS from 'ali-oss';
import { devLogger } from '../utils/logger';

// OSS客户端实例，懒加载
let client: OSS | null = null;

/**
 * 懒加载初始化OSS客户端
 * 只在第一次使用时创建，确保环境变量已经被正确注入
 */
const initializeOSSClient = (): OSS => {
    if (client) {
        return client;
    }

    // 在使用时才读取环境变量
    const accessKeyId = process.env.OSS_ACCESS_KEY_ID as string;
    const accessKeySecret = process.env.OSS_ACCESS_KEY_SECRET as string;
    const region = process.env.OSS_REGION as string;
    const bucket = process.env.OSS_BUCKET as string;

    devLogger.debug('初始化OSS客户端', {
        accessKeyId: accessKeyId ? 'SET' : 'MISSING',
        accessKeySecret: accessKeySecret ? 'SET' : 'MISSING',
        region: region ? 'SET' : 'MISSING',
        bucket: bucket ? 'SET' : 'MISSING'
    });

    // 验证环境变量
    if (!accessKeyId || !accessKeySecret || !region || !bucket) {
        console.error('OSS Environment variables check:', {
            accessKeyId: accessKeyId ? 'SET' : 'MISSING',
            accessKeySecret: accessKeySecret ? 'SET' : 'MISSING',
            region: region ? 'SET' : 'MISSING',
            bucket: bucket ? 'SET' : 'MISSING'
        });
        throw new Error('OSS配置缺失：请检查 .env.local 文件中的 OSS_ACCESS_KEY_ID、OSS_ACCESS_KEY_SECRET、OSS_REGION、OSS_BUCKET 配置是否正确');
    }

    try {
        // 创建OSS客户端
        client = new OSS({
            region,
            accessKeyId,
            accessKeySecret,
            bucket,
            // 添加额外配置以提高稳定性
            timeout: 60000, // 60秒超时
            secure: true, // 使用HTTPS
        });

        devLogger.info('OSS客户端初始化成功', { region, bucket });
        return client;
    } catch (error) {
        devLogger.error('OSS客户端初始化失败', { error: error instanceof Error ? error.message : String(error) });
        throw new Error(`OSS客户端初始化失败: ${error instanceof Error ? error.message : '未知错误'}`);
    }
};

/**
 * 重试函数
 */
const retryOperation = async <T>(
    operation: () => Promise<T>,
    maxRetries: number = 3,
    delay: number = 1000
): Promise<T> => {
    for (let i = 0; i < maxRetries; i++) {
        try {
            return await operation();
        } catch (error) {
            if (i === maxRetries - 1) {
                throw error;
            }
            
            devLogger.warn(`操作失败，准备重试 (${i + 1}/${maxRetries})`, {
                error: error instanceof Error ? error.message : String(error),
                retryDelay: delay
            });
            
            await new Promise(resolve => setTimeout(resolve, delay));
            delay *= 2; // 指数退避
        }
    }
    throw new Error('重试次数已用完');
};

/**
 * 上传文件到阿里云OSS
 * @param file 要上传的文件
 * @param filename 文件名（可选，不提供则自动生成）
 * @returns Promise<string> 返回文件的公网访问URL
 */
export const uploadToOSS = async (file: File, filename?: string): Promise<string> => {
    try {
        devLogger.info('开始上传文件到OSS', { 
            fileName: file.name, 
            fileSize: file.size,
            fileType: file.type 
        });

        // 懒加载初始化客户端
        const ossClient = initializeOSSClient();

        // 生成唯一的文件名
        const timestamp = Date.now();
        const randomStr = Math.random().toString(36).substring(2, 15);
        const fileExtension = file.name.split('.').pop();
        const objectName = filename || `images/${timestamp}_${randomStr}.${fileExtension}`;

        devLogger.debug('OSS上传参数', {
            objectName,
            bucket: ossClient.options.bucket,
            region: ossClient.options.region,
            fileSize: file.size,
            fileType: file.type
        });

        // 使用重试机制上传文件
        const result = await retryOperation(async () => {
            const uploadResult = await ossClient.put(objectName, file, {
                headers: {
                    'Content-Type': file.type,
                },
            });
            return uploadResult;
        });
        
        devLogger.info('文件上传成功', {
            objectName,
            url: result.url,
            size: file.size
        });

        // 验证URL是否有效
        if (!result.url) {
            throw new Error('上传成功但未获取到有效的文件URL');
        }

        // 返回公网访问URL
        return result.url;

    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        
        devLogger.error('OSS上传失败', { 
            error: errorMessage,
            fileName: file.name,
            fileSize: file.size,
            fileType: file.type
        });

        // 根据错误类型提供更友好的错误信息
        if (errorMessage.includes('InvalidAccessKeyId')) {
            throw new Error('OSS访问密钥ID无效，请检查 OSS_ACCESS_KEY_ID 配置');
        } else if (errorMessage.includes('SignatureDoesNotMatch')) {
            throw new Error('OSS访问密钥Secret无效，请检查 OSS_ACCESS_KEY_SECRET 配置');
        } else if (errorMessage.includes('NoSuchBucket')) {
            throw new Error('OSS存储桶不存在，请检查 OSS_BUCKET 配置');
        } else if (errorMessage.includes('timeout')) {
            throw new Error('上传超时，请检查网络连接或稍后重试');
        } else if (errorMessage.includes('XMLHttpRequest') && errorMessage.includes('responseType')) {
            throw new Error('网络请求配置错误，请检查OSS配置和网络环境');
        } else {
            throw new Error(`文件上传失败: ${errorMessage}`);
        }
    }
};

/**
 * 删除OSS中的文件
 * @param objectName 对象名称
 */
export const deleteFromOSS = async (objectName: string): Promise<void> => {
    try {
        // 懒加载初始化客户端
        const ossClient = initializeOSSClient();
        
        await retryOperation(async () => {
            await ossClient.delete(objectName);
        });
        
        devLogger.info('文件删除成功', { objectName });
    } catch (error) {
        devLogger.error('OSS删除失败', { 
            error: error instanceof Error ? error.message : String(error),
            objectName 
        });
        throw new Error(`删除OSS文件失败: ${error instanceof Error ? error.message : '未知错误'}`);
    }
};

/**
 * 获取文件的临时访问URL（带过期时间）
 * @param objectName 对象名称
 * @param expires 过期时间（秒），默认1小时
 */
export const getSignedUrl = async (objectName: string, expires: number = 3600): Promise<string> => {
    try {
        // 懒加载初始化客户端
        const ossClient = initializeOSSClient();
        
        const url = ossClient.signatureUrl(objectName, {
            expires,
            method: 'GET'
        });
        
        devLogger.info('获取签名URL成功', { objectName, expires });
        return url;
    } catch (error) {
        devLogger.error('获取签名URL失败', { 
            error: error instanceof Error ? error.message : String(error),
            objectName 
        });
        throw new Error(`获取签名URL失败: ${error instanceof Error ? error.message : '未知错误'}`);
    }
}; 