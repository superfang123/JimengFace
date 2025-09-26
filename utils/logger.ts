// 开发环境日志工具
interface LogEntry {
    timestamp: string;
    level: 'info' | 'warn' | 'error' | 'debug';
    message: string;
    data?: any;
}

class DevLogger {
    private logs: LogEntry[] = [];
    private maxLogs = 50;
    private listeners: ((logs: LogEntry[]) => void)[] = [];

    private addLog(level: LogEntry['level'], message: string, data?: any) {
        const log: LogEntry = {
            timestamp: new Date().toLocaleTimeString(),
            level,
            message,
            data
        };
        
        this.logs.unshift(log);
        if (this.logs.length > this.maxLogs) {
            this.logs = this.logs.slice(0, this.maxLogs);
        }
        
        // 通知监听器
        this.listeners.forEach(listener => listener([...this.logs]));
        
        // 同时在控制台输出
        const emoji = {
            info: '🔵',
            warn: '🟡',
            error: '🔴',
            debug: '🔍'
        };
        
        console.log(`${emoji[level]} [${log.timestamp}] ${message}`, data || '');
    }

    info(message: string, data?: any) {
        this.addLog('info', message, data);
    }

    warn(message: string, data?: any) {
        this.addLog('warn', message, data);
    }

    error(message: string, data?: any) {
        this.addLog('error', message, data);
    }

    debug(message: string, data?: any) {
        this.addLog('debug', message, data);
    }

    getLogs(): LogEntry[] {
        return [...this.logs];
    }

    subscribe(listener: (logs: LogEntry[]) => void) {
        this.listeners.push(listener);
        // 立即发送当前日志
        listener([...this.logs]);
        
        // 返回取消订阅函数
        return () => {
            const index = this.listeners.indexOf(listener);
            if (index > -1) {
                this.listeners.splice(index, 1);
            }
        };
    }

    clear() {
        this.logs = [];
        this.listeners.forEach(listener => listener([]));
    }
}

// 开发环境标志
export const isDev = process.env.NODE_ENV === 'development' || window.location.hostname === 'localhost';

// 创建全局日志实例
export const devLogger = new DevLogger();

// 初始化确认
console.log('🚀 DevLogger 已初始化', { isDev });

// 捕获全局错误
if (isDev) {
    window.addEventListener('error', (event) => {
        devLogger.error('全局JavaScript错误', {
            message: event.message,
            filename: event.filename,
            lineno: event.lineno,
            colno: event.colno
        });
    });

    window.addEventListener('unhandledrejection', (event) => {
        devLogger.error('未处理的Promise拒绝', {
            reason: event.reason?.toString() || 'Unknown reason'
        });
    });
} 