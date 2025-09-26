import React, { useState, useEffect } from 'react';
import { devLogger, isDev } from '../utils/logger';

interface LogEntry {
    timestamp: string;
    level: 'info' | 'warn' | 'error' | 'debug';
    message: string;
    data?: any;
}

export const DevPanel: React.FC = () => {
    const [logs, setLogs] = useState<LogEntry[]>([]);
    const [isOpen, setIsOpen] = useState(false);
    const [apiStatus, setApiStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');

    useEffect(() => {
        if (!isDev) return;

        const unsubscribe = devLogger.subscribe((newLogs) => {
            setLogs(newLogs);
        });

        return unsubscribe;
    }, []);

    // 监听 API 状态变化
    useEffect(() => {
        const handleApiStatusChange = (event: CustomEvent) => {
            setApiStatus(event.detail.status);
        };

        window.addEventListener('api-status-change', handleApiStatusChange as EventListener);
        return () => {
            window.removeEventListener('api-status-change', handleApiStatusChange as EventListener);
        };
    }, []);

    if (!isDev) return null;

    const levelColors = {
        info: 'text-blue-600',
        warn: 'text-yellow-600',
        error: 'text-red-600',
        debug: 'text-gray-600'
    };

    const statusColors = {
        idle: 'bg-gray-500',
        loading: 'bg-yellow-500',
        success: 'bg-green-500',
        error: 'bg-red-500'
    };

    return (
        <div className="fixed bottom-4 right-4 z-50">
            {/* API 状态指示器 */}
            <div className="mb-2 flex items-center justify-end">
                <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg px-3 py-2 flex items-center gap-2">
                    <div className={`w-3 h-3 rounded-full ${statusColors[apiStatus]} animate-pulse`}></div>
                    <span className="text-sm font-medium">
                        API: {apiStatus === 'loading' ? '请求中...' : 
                             apiStatus === 'success' ? '成功' : 
                             apiStatus === 'error' ? '错误' : '就绪'}
                    </span>
                </div>
            </div>

            {/* 调试面板切换按钮 */}
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="bg-purple-600 hover:bg-purple-700 text-white rounded-full w-12 h-12 flex items-center justify-center shadow-lg transition-colors duration-200 mb-2"
                title="开发者面板"
            >
                🛠️
            </button>

            {/* 调试面板 */}
            {isOpen && (
                <div className="bg-white dark:bg-gray-900 rounded-lg shadow-xl w-96 max-h-80 overflow-hidden border border-gray-200 dark:border-gray-700">
                    <div className="bg-purple-600 text-white px-4 py-2 flex justify-between items-center">
                        <h3 className="font-semibold">开发者面板</h3>
                        <div className="flex gap-2">
                            <button
                                onClick={() => {
                                    devLogger.info('这是一条测试日志');
                                    devLogger.warn('这是一条警告日志');
                                    devLogger.error('这是一条错误日志');
                                    devLogger.debug('这是一条调试日志', { test: true });
                                }}
                                className="text-purple-200 hover:text-white text-sm"
                                title="测试日志"
                            >
                                🧪
                            </button>
                            <button
                                onClick={() => devLogger.clear()}
                                className="text-purple-200 hover:text-white text-sm"
                                title="清空日志"
                            >
                                🗑️
                            </button>
                            <button
                                onClick={() => setIsOpen(false)}
                                className="text-purple-200 hover:text-white"
                            >
                                ✕
                            </button>
                        </div>
                    </div>
                    
                    <div className="p-4">
                        <div className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                            API 日志 ({logs.length}/50)
                        </div>
                        
                        <div className="max-h-60 overflow-y-auto space-y-1">
                            {logs.length === 0 ? (
                                <div className="text-gray-500 text-sm italic">暂无日志</div>
                            ) : (
                                logs.map((log, index) => (
                                    <div key={index} className="text-xs border-b border-gray-100 dark:border-gray-700 pb-1">
                                        <div className="flex items-center gap-2">
                                            <span className="text-gray-400">{log.timestamp}</span>
                                            <span className={`font-semibold ${levelColors[log.level]}`}>
                                                {log.level.toUpperCase()}
                                            </span>
                                        </div>
                                        <div className="text-gray-700 dark:text-gray-300 mt-1">
                                            {log.message}
                                        </div>
                                        {log.data && (
                                            <details className="mt-1">
                                                <summary className="text-gray-500 cursor-pointer hover:text-gray-700">
                                                    查看详情
                                                </summary>
                                                <pre className="bg-gray-100 dark:bg-gray-800 p-2 rounded text-xs mt-1 overflow-x-auto">
                                                    {typeof log.data === 'string' ? log.data : JSON.stringify(log.data, null, 2)}
                                                </pre>
                                            </details>
                                        )}
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}; 