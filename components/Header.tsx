
import React from 'react';
import type { Lang } from '../types';
// 导入图片资源
import taorenLogo from '../assets/imgs/taoren-gzh.png-mp.png';

interface HeaderProps {
  lang: Lang;
}

const subtitles = {
  en: 'Craft your perfect portrait. Use the controls and let AI bring your vision to life.',
  zh: '精心打造您的完美肖像。使用控制选项，让 AI 将您的想象变为现实。'
}

export const Header: React.FC<HeaderProps> = ({ lang }) => {
  return (
    <header className="text-left flex flex-col sm:flex-row sm:items-center gap-4">
      <div className="flex-shrink-0">
        <img 
          src={taorenLogo} 
          alt="陶人超有料"
          className="w-auto h-16 sm:h-20 md:h-24 object-contain rounded-lg shadow-lg"
          style={{ maxWidth: '100%', aspectRatio: '1710/624' }}
        />
      </div>
      <div className="flex-grow">
        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-light bg-gradient-to-r from-purple-600 via-blue-600 to-purple-800 dark:from-purple-400 dark:via-blue-400 dark:to-purple-600 bg-clip-text text-transparent">
         即梦AI 4.0｜陶人超有料
        </h1>
        <p className="mt-2 text-sm sm:text-base font-light text-gray-600 dark:text-gray-300">
          {subtitles[lang]}
        </p>
      </div>
    </header>
  );
};
