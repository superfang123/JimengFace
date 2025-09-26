import React, { useCallback, useState } from 'react';
import { UploadIcon } from './icons/UploadIcon';
import { SpinnerIcon } from './icons/SpinnerIcon';
import { uploadToOSS } from '../services/ossService';
import type { Lang } from '../types';
import { devLogger } from '../utils/logger';

interface ImageUploaderProps {
  onImageChange: (file: File | null) => void;
  onImageUrlChange?: (url: string | null) => void; // 新增：返回OSS图片URL
  lang: Lang;
}

const labels = {
  click: { en: 'Click to upload', zh: '点击上传' },
  drag: { en: 'or drag and drop', zh: '或拖放文件' },
  formats: { en: 'PNG, JPG, or WEBP', zh: '支持 PNG, JPG, WEBP 格式' },
  uploading: { en: 'Uploading...', zh: '上传中...' },
  uploadSuccess: { en: 'Upload successful', zh: '上传成功' },
  uploadError: { en: 'Upload failed', zh: '上传失败' },
}

export const ImageUploader: React.FC<ImageUploaderProps> = ({ 
  onImageChange, 
  onImageUrlChange, 
  lang 
}) => {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleFileUpload = async (file: File) => {
    try {
      setIsUploading(true);
      setUploadStatus('idle');
      setErrorMessage(null);
      
      devLogger.info('开始处理文件上传', { fileName: file.name, fileSize: file.size });
      
      // 验证文件类型
      const allowedTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];
      if (!allowedTypes.includes(file.type)) {
        throw new Error(`不支持的文件类型: ${file.type}。请上传 PNG、JPG 或 WEBP 格式的图片。`);
      }
      
      // 验证文件大小 (10MB)
      const maxSize = 10 * 1024 * 1024;
      if (file.size > maxSize) {
        throw new Error(`文件过大: ${(file.size / 1024 / 1024).toFixed(2)}MB。请上传小于 10MB 的图片。`);
      }
      
      // 创建本地预览URL
      const localPreviewUrl = URL.createObjectURL(file);
      setPreviewUrl(localPreviewUrl);
      
      // 先调用原有的回调，传递文件对象
      onImageChange(file);
      
      devLogger.debug('开始上传到OSS', { fileName: file.name, fileType: file.type, fileSize: file.size });
      
      // 上传到OSS
      const ossUrl = await uploadToOSS(file);
      
      devLogger.info('OSS上传成功', { fileName: file.name, ossUrl });
      
      // 调用新的回调，传递OSS URL
      if (onImageUrlChange) {
        onImageUrlChange(ossUrl);
      }
      
      setUploadStatus('success');
      devLogger.info('文件上传完成', { fileName: file.name, ossUrl });
      
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : String(error);
      
      devLogger.error('文件上传失败', { 
        error: errorMsg,
        fileName: file.name,
        fileSize: file.size,
        fileType: file.type
      });
      
      setUploadStatus('error');
      setErrorMessage(errorMsg);
      
      // 上传失败时清理状态
      if (onImageUrlChange) {
        onImageUrlChange(null);
      }
      
      // 显示用户友好的错误信息
      console.error('上传错误详情:', error);
      
    } finally {
      setIsUploading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleFileUpload(e.target.files[0]);
    }
  };
  
  const onDragOver = useCallback((e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
  }, []);

  const onDrop = useCallback((e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFileUpload(e.dataTransfer.files[0]);
      e.dataTransfer.clearData();
    }
  }, []);

  // 清理预览URL
  React.useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  return (
    <div className="w-full h-full flex items-center justify-center">
      <div className="w-full">
        <label 
          htmlFor="image-upload" 
          className={`relative flex flex-col items-center justify-center w-full h-full min-h-[300px] border-2 border-dashed rounded-lg cursor-pointer transition-colors ${
            isUploading 
              ? 'border-blue-500/50 bg-blue-50 dark:bg-blue-900/20' 
              : uploadStatus === 'success'
              ? 'border-green-500/50 bg-green-50 dark:bg-green-900/20'
              : uploadStatus === 'error'
              ? 'border-red-500/50 bg-red-50 dark:bg-red-900/20'
              : 'border-purple-500/50 bg-gray-50 dark:bg-black/20 hover:bg-gray-100 dark:hover:bg-black/40'
          }`}
          onDragOver={onDragOver}
          onDrop={onDrop}
        >
          {previewUrl && !isUploading && (
            <div className="absolute inset-4 rounded-lg overflow-hidden">
              <img 
                src={previewUrl} 
                alt="Preview" 
                className="w-full h-full object-contain"
              />
              <div className={`absolute top-2 right-2 px-2 py-1 rounded-full text-xs font-medium ${
                uploadStatus === 'success' 
                  ? 'bg-green-500 text-white' 
                  : uploadStatus === 'error'
                  ? 'bg-red-500 text-white'
                  : 'bg-gray-500 text-white'
              }`}>
                {uploadStatus === 'success' 
                  ? labels.uploadSuccess[lang]
                  : uploadStatus === 'error'
                  ? labels.uploadError[lang]
                  : ''}
              </div>
            </div>
          )}
          
          <div className={`flex flex-col items-center justify-center pt-5 pb-6 text-center ${
            previewUrl && !isUploading ? 'opacity-0' : 'opacity-100'
          } transition-opacity`}>
            {isUploading ? (
              <>
                <SpinnerIcon />
                <p className="mb-2 text-sm text-blue-600 dark:text-blue-400 font-semibold">
                  {labels.uploading[lang]}
                </p>
              </>
            ) : (
              <>
                <UploadIcon />
                <p className="mb-2 text-sm text-gray-500 dark:text-gray-400">
                  <span className="font-semibold bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent">
                    {labels.click[lang]}
                  </span> {labels.drag[lang]}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400">{labels.formats[lang]}</p>
              </>
            )}
          </div>
          <input 
            id="image-upload" 
            type="file" 
            className="hidden" 
            accept="image/png, image/jpeg, image/webp" 
            onChange={handleFileChange}
            disabled={isUploading}
          />
        </label>
        
        {/* 错误信息显示 */}
        {uploadStatus === 'error' && errorMessage && (
          <div className="mt-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-700/50 rounded-lg">
            <p className="text-sm text-red-600 dark:text-red-400">
              <span className="font-medium">上传失败:</span> {errorMessage}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};