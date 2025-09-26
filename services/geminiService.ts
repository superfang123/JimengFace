
import CryptoJS from 'crypto-js';
import { devLogger } from '../utils/logger';

// API 状态事件分发
const dispatchApiStatus = (status: 'idle' | 'loading' | 'success' | 'error') => {
    window.dispatchEvent(new CustomEvent('api-status-change', { detail: { status } }));
};

// 火山引擎 API 配置
const accessKey = process.env.VOLC_ACCESS_KEY as string;
const secretKey = process.env.VOLC_SECRET_KEY as string;
console.log('火山引擎 API 配置', process.env);

// 验证环境变量
if (!accessKey || !secretKey) {
    console.error('Environment variables check:', {
        accessKey: accessKey ? 'SET' : 'MISSING',
        secretKey: secretKey ? 'SET' : 'MISSING'
    });
    throw new Error('Missing required environment variables: VOLC_ACCESS_KEY and VOLC_SECRET_KEY must be set in .env.local file');
}

devLogger.info('使用crypto-js进行签名计算，严格按照Node.js示例');

const method = 'POST';
const host = 'visual.volcengineapi.com';
const endpoint = 'https://visual.volcengineapi.com';
const service = 'cv';
const region = 'cn-north-1';

const handleError = (error: unknown, context: string): never => {
    console.error(`Error in ${context}:`, error);
    if (error instanceof Error) {
        throw new Error(`An error occurred with the API: ${error.message}`);
    }
    throw new Error("An unknown error occurred while communicating with the API.");
};

// 签名函数（完全按照Node.js示例）
function sign(key: CryptoJS.lib.WordArray, msg: string): CryptoJS.lib.WordArray {
    return CryptoJS.HmacSHA256(msg, key);
}

// 获取签名密钥（完全按照Node.js示例）
function getSignatureKey(key: string, dateStamp: string, regionName: string, serviceName: string): CryptoJS.lib.WordArray {
    // Node.js: const kDate = sign(Buffer.from(key, 'utf8'), dateStamp);
    const kDate = sign(CryptoJS.enc.Utf8.parse(key), dateStamp);
    const kRegion = sign(kDate, regionName);
    const kService = sign(kRegion, serviceName);
    const kSigning = sign(kService, 'request');
    return kSigning;
}

// 格式化查询参数（完全按照Node.js示例）
export function formatQuery(parameters: Record<string, string>): string {
    const sortedKeys = Object.keys(parameters).sort();
    const queryParts: string[] = [];

    for (const key of sortedKeys) {
        queryParts.push(`${key}=${parameters[key]}`);
    }

    return queryParts.join('&');
}

// SHA256哈希函数（完全按照Node.js示例）
function sha256Hex(data: string): string {
    return CryptoJS.SHA256(data).toString(CryptoJS.enc.Hex);
}

// 签名V4请求（完全按照Node.js示例）
export async function signV4Request(
    access_key: string,
    secret_key: string,
    service: string,
    req_query: string,
    req_body: string
): Promise<{ url: string, headers: Record<string, string> }> {
    if (!access_key || !secret_key) {
        throw new Error('No access key is available.');
    }

    const t = new Date();
    // 完全按照Node.js示例的时间格式
    const current_date = t.toISOString().replace(/\.\d{3}Z$/, 'Z').replace(/[-:]/g, '');
    const datestamp = t.toISOString().slice(0, 10).replace(/-/g, '');

    devLogger.debug('时间格式', {
        current_date,
        datestamp,
        originalISO: t.toISOString()
    });

    const canonical_uri = '/';
    const canonical_querystring = req_query;
    const signed_headers = 'content-type;host;x-content-sha256;x-date';
    const payload_hash = sha256Hex(req_body);
    const content_type = 'application/json';

    const canonical_headers = `content-type:${content_type}\nhost:${host}\nx-content-sha256:${payload_hash}\nx-date:${current_date}\n`;

    const canonical_request = `${method}\n${canonical_uri}\n${canonical_querystring}\n${canonical_headers}\n${signed_headers}\n${payload_hash}`;

    console.log('Canonical Request:');
    console.log(canonical_request);
    console.log('');

    const algorithm = 'HMAC-SHA256';
    const credential_scope = `${datestamp}/${region}/${service}/request`;
    const string_to_sign = `${algorithm}\n${current_date}\n${credential_scope}\n${sha256Hex(canonical_request)}`;

    console.log('String to Sign:');
    console.log(string_to_sign);
    console.log('');

    const signing_key = getSignatureKey(secret_key, datestamp, region, service);
    // Node.js: const signature = crypto.createHmac('sha256', signing_key).update(string_to_sign, 'utf8').digest('hex');
    const signature = CryptoJS.HmacSHA256(string_to_sign, signing_key).toString(CryptoJS.enc.Hex);

    console.log('Signature:', signature);
    console.log('');

    const authorization_header = `${algorithm} Credential=${access_key}/${credential_scope}, SignedHeaders=${signed_headers}, Signature=${signature}`;

    const headers = {
        'X-Date': current_date,
        'Authorization': authorization_header,
        'X-Content-Sha256': payload_hash,
        'Content-Type': content_type
    };

    const request_url = `${endpoint}?${canonical_querystring}`;

    console.log('BEGIN REQUEST++++++++++++++++++++++++++++++++++++');
    console.log('Request URL = ' + request_url);
    console.log('Headers:', JSON.stringify(headers, null, 2));
    console.log('Body:', req_body.substring(0, 500) + (req_body.length > 500 ? '...' : ''));
    console.log('');

    return { url: request_url, headers };
}

export const generatePortrait = async (prompt: string): Promise<string> => {
    try {
        devLogger.info('开始生成图像', { prompt: prompt.substring(0, 100) + '...' });
        
        // 添加密钥调试信息（显示更多信息用于调试）
        console.log('=== 密钥调试信息 ===');
        console.log('Access Key:', accessKey ? accessKey : 'MISSING');
        console.log('Secret Key:', secretKey ? secretKey : 'MISSING');
        console.log('Access Key Length:', accessKey ? accessKey.length : 0);
        console.log('Secret Key Length:', secretKey ? secretKey.length : 0);
        console.log('Access Key starts with AK:', accessKey ? accessKey.startsWith('AK') : false);
        console.log('========================');
        
        dispatchApiStatus('loading');
        
        // 请求Query参数
        const queryParams = {
            'Action': 'CVSync2AsyncSubmitTask',
            'Version': '2022-08-31',
        };
        
        // 请求Body参数（使用新的格式）
        const bodyParams = {
            "req_key": "jimeng_t2i_v40",
            "prompt": prompt,
            "seed": -1,
            "scale": 0.5
        };
        const formattedBody = JSON.stringify(bodyParams);
        const formattedQuery = formatQuery(queryParams);
        
        devLogger.debug('请求参数', {
            queryParams,
            bodyLength: formattedBody.length,
            bodyPreview: formattedBody.substring(0, 200) + '...'
        });
        
        // 签名并准备请求
        const { url, headers } = await signV4Request(accessKey, secretKey, service, formattedQuery, formattedBody);
        
        // 发送请求
        const response = await fetch(url, {
            method: 'POST',
            headers: headers,
            body: formattedBody
        });
        
        console.log('RESPONSE++++++++++++++++++++++++++++++++++++');
        console.log(`Response code: ${response.status}`);
        console.log('');
        
        if (!response.ok) {
            const errorText = await response.text();
            const resp_str = errorText.replace(/\\u0026/g, "&");
            console.log(`Response body: ${resp_str}`);
            console.log('');
            throw new Error(`HTTP error! status: ${response.status}, body: ${errorText}`);
        }
        
        const data = await response.json();
        
        // 添加响应数据调试
        console.log('API Response Data:');
        console.log(JSON.stringify(data, null, 2));
        console.log('');
        
        if (data.ResponseMetadata?.Error) {
            throw new Error(`API Error: ${data.ResponseMetadata.Error.Message}`);
        }
        
        // 处理返回的数据
        if (data.code === 10000) {
            // 检查是否有直接的图片结果
            if (data.data && data.data.status === "done") {
                if (data.data.image_urls && data.data.image_urls.length > 0) {
                    const imageUrl = data.data.image_urls[0];
                    const imageResponse = await fetch(imageUrl);
                    const imageBlob = await imageResponse.blob();
                    const base64 = await blobToBase64(imageBlob);
                    return base64.split(',')[1];
                } else if (data.data.binary_data_base64 && data.data.binary_data_base64.length > 0) {
                    return data.data.binary_data_base64[0];
                } else {
                    throw new Error("No image data found in response");
                }
            } 
            // 检查是否有task_id需要轮询
            else if (data.data && data.data.task_id) {
                console.log('Task submitted successfully, starting polling for task_id:', data.data.task_id);
                return await pollTaskResult(data.data.task_id);
            }
            // 处理其他状态
            else if (data.data && (data.data.status === "generating" || data.data.status === "in_queue")) {
                if (data.data.task_id) {
                    return await pollTaskResult(data.data.task_id);
                } else {
                    throw new Error("No task ID found for polling");
                }
            } else if (data.data && data.data.status === "not_found") {
                throw new Error("Task not found");
            } else if (data.data && data.data.status === "expired") {
                throw new Error("Task expired");
            } else {
                console.log('Unexpected data structure in generatePortrait:');
                console.log('data.data:', data.data);
                console.log('data.data.status:', data.data?.status);
                console.log('Full data object keys:', Object.keys(data));
                if (data.data) {
                    console.log('data.data keys:', Object.keys(data.data));
                }
                throw new Error(`Unexpected response structure. data.data: ${JSON.stringify(data.data)}`);
            }
        } else {
            throw new Error(`API returned error code: ${data.code}, message: ${data.message || 'No message'}`);
        }

    } catch (error) {
        devLogger.error('图像生成失败', { error: error instanceof Error ? error.message : String(error) });
        dispatchApiStatus('error');
        return handleError(error, "generatePortrait");
    }
};

// 辅助函数：将Blob转换为Base64
const blobToBase64 = (blob: Blob): Promise<string> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
    });
};

// 轮询任务结果的函数
const pollTaskResult = async (taskId: string): Promise<string> => {
    const maxRetries = 30;
    const retryInterval = 2000; // 2秒
    
    for (let i = 0; i < maxRetries; i++) {
        try {
            console.log(`Polling attempt ${i + 1}/${maxRetries} for task_id: ${taskId}`);
            
            // 请求Query参数（使用新的API接口）
            const queryParams = {
                'Action': 'CVSync2AsyncGetResult',
                'Version': '2022-08-31',
            };
            
            // 请求Body参数（按照新的接口规范）
            const bodyParams = {
                "req_key": "jimeng_t2i_v40",
                "task_id": taskId,
                "req_json": JSON.stringify({
                    "logo_info": {
                        "add_logo": true,
                        "position": 0,
                        "language": 0,
                        "opacity": 1,
                        "logo_text_content": "@陶人超有料"
                    },
                    "return_url": true
                })
            };
            const formattedBody = JSON.stringify(bodyParams);
            const formattedQuery = formatQuery(queryParams);
            
            // 签名并准备请求
            const { url, headers } = await signV4Request(accessKey, secretKey, service, formattedQuery, formattedBody);
            
            // 发送请求
            const response = await fetch(url, {
                method: 'POST',
                headers: headers,
                body: formattedBody
            });
            
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            
            const data = await response.json();
            
            // 添加轮询响应调试
            console.log(`Polling response for attempt ${i + 1}:`, JSON.stringify(data, null, 2));
            
            if (data.ResponseMetadata?.Error) {
                throw new Error(`API Error: ${data.ResponseMetadata.Error.Message}`);
            }
            
            if (data.code === 10000) {
                if (data.data && data.data.status === "done") {
                    console.log('Task completed successfully!');
                    
                    // 优先使用 image_urls
                    if (data.data.image_urls && data.data.image_urls.length > 0) {
                        console.log('Using image_urls, fetching from:', data.data.image_urls[0]);
                        const imageUrl = data.data.image_urls[0];
                        const imageResponse = await fetch(imageUrl);
                        const imageBlob = await imageResponse.blob();
                        const base64 = await blobToBase64(imageBlob);
                        return base64.split(',')[1];
                    } 
                    // 备选使用 binary_data_base64
                    else if (data.data.binary_data_base64 && data.data.binary_data_base64.length > 0) {
                        console.log('Using binary_data_base64');
                        return data.data.binary_data_base64[0];
                    } 
                    else {
                        throw new Error("No image data found in response");
                    }
                } 
                else if (data.data && (data.data.status === "generating" || data.data.status === "in_queue" || data.data.status === "processing")) {
                    console.log(`Task still processing, status: ${data.data.status}, waiting ${retryInterval/1000}s...`);
                } 
                else if (data.data && data.data.status === "not_found") {
                    throw new Error("Task not found");
                } 
                else if (data.data && data.data.status === "expired") {
                    throw new Error("Task expired");
                } 
                else if (data.data && data.data.status === "failed") {
                    throw new Error(`Task failed: ${JSON.stringify(data.data)}`);
                }
                else {
                    console.log('Unknown task status, full data:', JSON.stringify(data.data));
                    throw new Error(`Unknown task status: ${data.data?.status || 'undefined'}`);
                }
            } else {
                throw new Error(`API returned error code: ${data.code}, message: ${data.message || 'No message'}`);
            }
            
            // 等待后再次尝试
            await new Promise(resolve => setTimeout(resolve, retryInterval));
        } catch (error) {
            console.error(`Error polling task result (attempt ${i+1}/${maxRetries}):`, error);
            if (i === maxRetries - 1) {
                throw error;
            }
        }
    }
    
    throw new Error("Max polling retries reached. Task result not available.");
};

export const editPortrait = async (imageUrl: string, prompt: string): Promise<string> => {
    try {
        devLogger.info('开始图生图处理', { imageUrl: imageUrl.substring(0, 100) + '...', prompt: prompt.substring(0, 100) + '...' });
        
        // 添加密钥调试信息
        console.log('=== 图生图密钥调试信息 ===');
        console.log('Access Key:', accessKey ? accessKey : 'MISSING');
        console.log('Secret Key:', secretKey ? secretKey : 'MISSING');
        console.log('Image URL:', imageUrl);
        console.log('========================');
        
        dispatchApiStatus('loading');
        
        // 请求Query参数
        const queryParams = {
            'Action': 'CVSync2AsyncSubmitTask',
            'Version': '2022-08-31',
        };
        
        // 请求Body参数（图生图模式）
        const bodyParams = {
            "req_key": "jimeng_t2i_v40",
            "image_urls": [imageUrl], // 修改为image_urls数组格式
            "prompt": prompt,
            "seed": -1,
            "scale": 0.5
        };
        const formattedBody = JSON.stringify(bodyParams);
        const formattedQuery = formatQuery(queryParams);
        
        devLogger.debug('图生图请求参数', {
            queryParams,
            bodyLength: formattedBody.length,
            bodyPreview: formattedBody.substring(0, 200) + '...'
        });
        
        // 签名并准备请求
        const { url, headers } = await signV4Request(accessKey, secretKey, service, formattedQuery, formattedBody);
        
        // 发送请求
        const response = await fetch(url, {
            method: 'POST',
            headers: headers,
            body: formattedBody
        });
        
        console.log('图生图 RESPONSE++++++++++++++++++++++++++++++++++++');
        console.log(`Response code: ${response.status}`);
        console.log('');
        
        if (!response.ok) {
            const errorText = await response.text();
            const resp_str = errorText.replace(/\\u0026/g, "&");
            console.log(`Response body: ${resp_str}`);
            console.log('');
            throw new Error(`HTTP error! status: ${response.status}, body: ${errorText}`);
        }
        
        const data = await response.json();
        
        // 添加响应数据调试
        console.log('图生图 API Response Data:');
        console.log(JSON.stringify(data, null, 2));
        console.log('');
        
        if (data.ResponseMetadata?.Error) {
            throw new Error(`API Error: ${data.ResponseMetadata.Error.Message}`);
        }
        
        // 处理返回的数据（与generatePortrait相同的逻辑）
        if (data.code === 10000) {
            // 检查是否有直接的图片结果
            if (data.data && data.data.status === "done") {
                if (data.data.image_urls && data.data.image_urls.length > 0) {
                    const imageUrl = data.data.image_urls[0];
                    const imageResponse = await fetch(imageUrl);
                    const imageBlob = await imageResponse.blob();
                    const base64 = await blobToBase64(imageBlob);
                    return base64.split(',')[1];
                } else if (data.data.binary_data_base64 && data.data.binary_data_base64.length > 0) {
                    return data.data.binary_data_base64[0];
                } else {
                    throw new Error("No image data found in response");
                }
            } 
            // 检查是否有task_id需要轮询
            else if (data.data && data.data.task_id) {
                console.log('图生图任务提交成功，开始轮询 task_id:', data.data.task_id);
                return await pollTaskResult(data.data.task_id);
            }
            // 处理其他状态
            else if (data.data && (data.data.status === "generating" || data.data.status === "in_queue")) {
                if (data.data.task_id) {
                    return await pollTaskResult(data.data.task_id);
                } else {
                    throw new Error("No task ID found for polling");
                }
            } else if (data.data && data.data.status === "not_found") {
                throw new Error("Task not found");
            } else if (data.data && data.data.status === "expired") {
                throw new Error("Task expired");
            } else {
                console.log('图生图意外的数据结构:');
                console.log('data.data:', data.data);
                console.log('data.data.status:', data.data?.status);
                console.log('Full data object keys:', Object.keys(data));
                if (data.data) {
                    console.log('data.data keys:', Object.keys(data.data));
                }
                throw new Error(`Unexpected response structure. data.data: ${JSON.stringify(data.data)}`);
            }
        } else {
            throw new Error(`API returned error code: ${data.code}, message: ${data.message || 'No message'}`);
        }

    } catch (error) {
        devLogger.error('图生图失败', { error: error instanceof Error ? error.message : String(error) });
        dispatchApiStatus('error');
        return handleError(error, "editPortrait");
    }
};


