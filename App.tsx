

import React, { useState, useCallback, useEffect } from 'react';
import { Header } from './components/Header';
import { ControlPanel } from './components/ControlPanel';
import { ImageViewer } from './components/ImageViewer';
import { ImageUploader } from './components/ImageUploader';
import { HistoryPanel } from './components/HistoryPanel';
import { SettingsBar } from './components/SettingsBar';
import { ModeSelector } from './components/ModeSelector';
import { DevPanel } from './components/DevPanel';
import { generatePortrait, editPortrait } from './services/geminiService';
import { fileToBase64 } from './utils/imageUtils';
import { devLogger } from './utils/logger';
import type { PromptOptions, Lang, Theme, Mode, HistoryItem, UploadedImage } from './types';
import { CONTROL_GROUPS } from './constants';

const App: React.FC = () => {
  const [lang, setLang] = useState<Lang>('zh');
  const [theme, setTheme] = useState<Theme>('light');
  const [mode, setMode] = useState<Mode>('text-to-image');
  const [isHistoryVisible, setIsHistoryVisible] = useState(true);
  
  // 应用初始化日志
  React.useEffect(() => {
    devLogger.info('BananaFace 应用已启动', { 
      timestamp: new Date().toLocaleString(),
      userAgent: navigator.userAgent.substring(0, 50) + '...'
    });
  }, []);
  
  const [generatedImageUrl, setGeneratedImageUrl] = useState<string | null>(null);
  const [uploadedImage, setUploadedImage] = useState<UploadedImage | null>(null);
  const [uploadedImageOssUrl, setUploadedImageOssUrl] = useState<string | null>(null); // 新增：OSS图片URL
  const [promptOptions, setPromptOptions] = useState<PromptOptions>({});
  
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  const handleOptionsChange = useCallback((newOptions: PromptOptions) => {
    setPromptOptions(newOptions);
  }, []);

  const handleClearOptions = useCallback(() => {
    setPromptOptions({});
  }, []);

  const handleImageChange = useCallback(async (file: File | null) => {
    if (file) {
      try {
        const { base64, mimeType } = await fileToBase64(file);
        const objectUrl = URL.createObjectURL(file);
        const img = new Image();
        img.onload = () => {
          setUploadedImage({ 
            base64, 
            mimeType, 
            url: objectUrl,
            width: img.width,
            height: img.height,
          });
          // URL.revokeObjectURL(objectUrl) should be called on cleanup
        };
        img.src = objectUrl;
        setGeneratedImageUrl(null); // Clear previous generation
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to process image.');
      }
    } else {
      setUploadedImage(null);
      setUploadedImageOssUrl(null); // 清理OSS URL
    }
  }, []);

  // 新增：处理OSS图片URL变化的回调
  const handleImageUrlChange = useCallback((ossUrl: string | null) => {
    setUploadedImageOssUrl(ossUrl);
    devLogger.info('OSS图片URL已更新', { ossUrl });
  }, []);
  
  const handleModeChange = useCallback((newMode: Mode) => {
    setMode(newMode);
    setError(null);
    setGeneratedImageUrl(null);
    setUploadedImage(null);
    setUploadedImageOssUrl(null); // 清理OSS URL
    setPromptOptions({});
  }, []);

  const handleGenerateOrEdit = async () => {
    devLogger.info('用户点击生成按钮', { mode, hasOptions: Object.keys(promptOptions).length > 0 });
    setIsLoading(true);
    setError(null);
    if (mode === 'text-to-image') {
        setGeneratedImageUrl(null);
    }

    const buildPrompt = () => {
        const getOptionLabel = (id: string) => {
            const value = promptOptions[id];
            if (!value) return '';
            const allControls = CONTROL_GROUPS.flatMap(g => g.controls);
            const category = allControls.find(c => c.id === id);
            if (!category) return '';
            const option = category.options.find(o => o.value === value);
            // Always use English for the prompt itself
            return option?.label['en'] || '';
        };

        const selectedOptionsByGroup: Record<string, string[]> = {};
        CONTROL_GROUPS.forEach(group => {
            const groupName = group.name.en;
            selectedOptionsByGroup[groupName] = [];
            group.controls.forEach(cat => {
                const label = getOptionLabel(cat.id);
                if (label) {
                    selectedOptionsByGroup[groupName].push(`${cat.name.en}: ${label}`);
                }
            });
        });

        const qualityEnhancers = "8k, UHD, hyper-detailed, photorealistic, professional photography, sharp focus, high quality.";

        if (mode === 'image-to-image') {
            const changesList = Object.entries(selectedOptionsByGroup)
                .filter(([, options]) => options.length > 0)
                .map(([groupName, options]) => {
                    const optionsText = options.map(opt => `- ${opt}`).join('\n');
                    return `**${groupName} Changes:**\n${optionsText}`;
                })
                .join('\n\n');

            if (!changesList) {
                return "You are an expert photo editor. Your task is to slightly enhance the quality and realism of this portrait. It is absolutely crucial that you preserve the person's identity, likeness, and all existing features with the highest possible fidelity. Do not make any creative changes.";
            }
      
            return `You are an expert photo editor. Your task is to meticulously edit the provided portrait.
It is absolutely crucial to preserve the person's fundamental identity, likeness, and facial structure with the highest possible fidelity.
Only apply the following specific changes, organized by category. Do not alter any features not explicitly mentioned.

${changesList}

All other details of the original photo must remain identical.`;
        }
        
        // Text-to-Image Logic
        const subjectParts = [getOptionLabel('age'), getOptionLabel('gender'), getOptionLabel('nationality')].filter(Boolean);
        const subject = subjectParts.length > 0 ? subjectParts.join(' ') : 'a person';
        const shotType = getOptionLabel('shot_type') || 'portrait';
        const pose = getOptionLabel('pose');

        let narrative = `Create a single, ultra-realistic, masterpiece ${shotType} of ${subject}.`;
        if (pose) {
            narrative += ` The subject is in a "${pose}" pose.`;
        }

        const characterDetails = (selectedOptionsByGroup['Character'] || [])
            .filter(opt => !opt.startsWith('Gender:') && !opt.startsWith('Age:') && !opt.startsWith('Nationality:'));
        const environmentDetails = selectedOptionsByGroup['Environment'] || [];

        const sceneDetails = [...characterDetails, ...environmentDetails];
        if (sceneDetails.length > 0) {
            narrative += `\n\n**Scene & Subject Details:** ${sceneDetails.join('; ')}.`;
        }
        
        const styleDetails = (selectedOptionsByGroup['Style'] || [])
            .filter(opt => !opt.startsWith('Shot Type:'));
        if (styleDetails.length > 0) {
            narrative += `\n\n**Artistic Style:** ${styleDetails.join('; ')}.`;
        }
        
        const photographyDetails = (selectedOptionsByGroup['Photography'] || [])
            .filter(opt => !opt.startsWith('Pose:'));
        if (photographyDetails.length > 0) {
            narrative += `\n\n**Photography Settings (EXIF Data):**\n- ${photographyDetails.join('\n- ')}.`;
        }
        
        narrative += `\n\n**Final Quality:** ${qualityEnhancers}`;

        return narrative.replace(/\s\s+/g, ' ').trim();
    };

    try {
      const prompt = buildPrompt();
      devLogger.debug('构建的提示词', { prompt: prompt.substring(0, 200) + '...' });
      
      let generatedImageBase64: string;

      if (mode === 'image-to-image' && uploadedImage && uploadedImageOssUrl) {
        devLogger.info('开始图生图处理');
        generatedImageBase64 = await editPortrait(uploadedImageOssUrl, prompt);
      } else {
        devLogger.info('开始文生图处理');
        generatedImageBase64 = await generatePortrait(prompt);
      }
      
      const finalImageUrl = `data:image/png;base64,${generatedImageBase64}`;
      setGeneratedImageUrl(finalImageUrl);
      devLogger.info('图像生成完成，已设置到界面');

      // Add to history
      const newHistoryItem: HistoryItem = {
        id: Date.now(),
        imageUrl: finalImageUrl,
        options: promptOptions,
        mode,
        originalImageBase64: uploadedImage?.base64,
        originalImageMimeType: uploadedImage?.mimeType,
        originalImageOssUrl: uploadedImageOssUrl,
      };
      setHistory(prev => [newHistoryItem, ...prev]);

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "An unknown error occurred.";
      devLogger.error('图像生成过程中发生错误', { error: errorMessage });
      setError(errorMessage);
      console.error(err);
    } finally {
      setIsLoading(false);
      devLogger.debug('生成过程结束，loading状态已重置');
    }
  };
  
  const handleRestoreHistory = useCallback((item: HistoryItem) => {
    setMode(item.mode);
    setPromptOptions(item.options);
    setGeneratedImageUrl(item.imageUrl);

    if (item.mode === 'image-to-image' && item.originalImageBase64 && item.originalImageMimeType) {
        const dataUrl = `data:${item.originalImageMimeType};base64,${item.originalImageBase64}`;
        const img = new Image();
        img.onload = () => {
            setUploadedImage({
                url: dataUrl,
                base64: item.originalImageBase64!,
                mimeType: item.originalImageMimeType!,
                width: img.width,
                height: img.height,
            });
        };
        img.src = dataUrl;
    } else {
        setUploadedImage(null);
    }
  }, []);

  const hasSelectedOptions = Object.values(promptOptions).some(val => val !== '');
  const canGenerate = mode === 'text-to-image' ? hasSelectedOptions : !!uploadedImage;

  return (
    <div className="min-h-screen flex flex-col p-4 sm:p-6 lg:p-8 bg-gradient-to-br from-purple-50 via-blue-50 to-purple-100 dark:bg-gradient-to-br dark:from-gray-900 dark:via-purple-900 dark:to-blue-900">
      <header className="w-full max-w-screen-2xl mx-auto flex justify-between items-center mb-6">
        <Header lang={lang} />
        <SettingsBar 
          lang={lang} onLangChange={setLang} 
          theme={theme} onThemeChange={setTheme}
          isHistoryVisible={isHistoryVisible} onHistoryToggle={() => setIsHistoryVisible(v => !v)}
        />
      </header>
      <main className={`w-full max-w-screen-2xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 flex-grow`}>
        
        {/* Left Column: Controls */}
        <div className="lg:col-span-3 w-full bg-white/80 dark:bg-black/80 backdrop-blur-sm rounded-xl p-4 sm:p-6 flex flex-col shadow-lg border border-purple-200/50 dark:border-purple-700/50">
          <ModeSelector mode={mode} onModeChange={handleModeChange} lang={lang} />
          <div className="mt-4 flex-grow">
            <ControlPanel 
              options={promptOptions} 
              onOptionsChange={handleOptionsChange} 
              onClearOptions={handleClearOptions}
              lang={lang} 
            />
          </div>
          <button
            onClick={handleGenerateOrEdit}
            disabled={isLoading || !canGenerate}
            className="w-full mt-6 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white font-medium py-3 px-4 rounded-lg transition-all duration-200 disabled:bg-gray-300 dark:disabled:bg-gray-700 disabled:cursor-not-allowed flex items-center justify-center shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
          >
            {isLoading 
              ? (
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>{lang === 'en' ? 'Generating...' : '生成中...'}</span>
                </div>
              ) 
              : `✨ ${lang === 'en' ? 'Generate' : '生成'}`
            }
          </button>
           {error && <p className="text-red-500 dark:text-red-400 mt-4 text-center text-sm">{error}</p>}
        </div>

        {/* Middle Column: Viewer/Uploader */}
        <div className={`w-full flex-grow flex flex-col bg-white/80 dark:bg-black/80 backdrop-blur-sm rounded-xl p-4 sm:p-6 shadow-lg border border-purple-200/50 dark:border-purple-700/50 ${isHistoryVisible ? 'lg:col-span-6' : 'lg:col-span-9'}`}>
          {mode === 'image-to-image' && !uploadedImage ? (
            <ImageUploader 
              onImageChange={handleImageChange} 
              onImageUrlChange={handleImageUrlChange}
              lang={lang} 
            />
          ) : (
            <ImageViewer
              generatedImageUrl={generatedImageUrl}
              originalImageUrl={uploadedImage?.url ?? null}
              imageDimensions={uploadedImage ? { w: uploadedImage.width, h: uploadedImage.height } : null}
              isLoading={isLoading}
              mode={mode}
              lang={lang}
            />
          )}
        </div>

        {/* Right Column: History */}
        {isHistoryVisible && (
            <div className="lg:col-span-3 w-full bg-white/80 dark:bg-black/80 backdrop-blur-sm rounded-xl p-4 sm:p-6 shadow-lg border border-purple-200/50 dark:border-purple-700/50">
               <HistoryPanel history={history} onRestore={handleRestoreHistory} lang={lang} />
            </div>
        )}
      </main>
      
      {/* 开发者面板 */}
      <DevPanel />
    </div>
  );
};

export default App;