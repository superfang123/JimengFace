/// <reference types="vite/client" />

import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '');
  
  return {
    plugins: [react()],
    define: {
      // 火山引擎API环境变量
      'process.env.VOLC_ACCESS_KEY': JSON.stringify(env.VOLC_ACCESS_KEY),
      'process.env.VOLC_SECRET_KEY': JSON.stringify(env.VOLC_SECRET_KEY),
      // OSS环境变量
      'process.env.OSS_ACCESS_KEY_ID': JSON.stringify(env.OSS_ACCESS_KEY_ID),
      'process.env.OSS_ACCESS_KEY_SECRET': JSON.stringify(env.OSS_ACCESS_KEY_SECRET),
      'process.env.OSS_REGION': JSON.stringify(env.OSS_REGION),
      'process.env.OSS_BUCKET': JSON.stringify(env.OSS_BUCKET),
    },
    build: {
      // 输出目录
      outDir: 'dist',
      // 启用源码映射
      sourcemap: false,
      // 压缩选项
      minify: 'terser',
      terserOptions: {
        compress: {
          drop_console: mode === 'production', // 生产环境下删除console
          drop_debugger: mode === 'production', // 生产环境下删除debugger
        },
      },
      // 分块策略
      rollupOptions: {
        output: {
          manualChunks: {
            // 将React相关库打包到一起
            'react-vendor': ['react', 'react-dom'],
            // 将加密相关库打包到一起
            'crypto-vendor': ['crypto-js'],
            // 将OSS相关库打包到一起
            'oss-vendor': ['ali-oss'],
          },
          // 静态资源分类打包
          chunkFileNames: 'assets/js/[name]-[hash].js',
          entryFileNames: 'assets/js/[name]-[hash].js',
          assetFileNames: 'assets/[ext]/[name]-[hash].[ext]',
        },
      },
      // 调整警告阈值
      chunkSizeWarningLimit: 1000,
    },
    // 配置静态资源基础路径，可以根据实际部署环境修改
    base: './',
  }
})
