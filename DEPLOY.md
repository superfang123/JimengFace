# BananaFace 部署指南

本文档提供了将BananaFace项目部署到生产环境的详细步骤。

## 目录
1. [环境准备](#环境准备)
2. [构建项目](#构建项目)
3. [部署选项](#部署选项)
4. [环境变量配置](#环境变量配置)
5. [常见问题](#常见问题)

## 环境准备

### 必要条件
- Node.js 16.x 或更高版本
- npm 7.x 或更高版本
- 阿里云OSS账号和配置
- 火山引擎API密钥

### 安装依赖
```bash
npm install
```

## 构建项目

### 开发环境构建
```bash
npm run build
```

### 生产环境构建
```bash
NODE_ENV=production npm run build
```

构建完成后，静态文件将生成在 `dist` 目录中。

## 部署选项

### 1. 静态网站托管（推荐）

#### 阿里云OSS静态网站托管
1. 登录阿里云控制台
2. 进入OSS服务
3. 创建一个Bucket（如已有可跳过）
4. 开启"静态页面托管"功能
5. 上传dist目录中的所有文件到Bucket根目录
6. 设置默认首页为index.html
7. 配置自定义域名（可选）

#### Vercel部署
1. 安装Vercel CLI: `npm i -g vercel`
2. 在项目根目录运行: `vercel`
3. 按照提示完成部署

#### Netlify部署
1. 在Netlify创建新站点
2. 选择"从现有构建目录部署"
3. 选择dist目录
4. 点击"部署站点"

### 2. 传统Web服务器

#### Nginx配置
```nginx
server {
    listen 80;
    server_name your-domain.com;
    root /path/to/dist;
    index index.html;
    
    # 处理单页应用路由
    location / {
        try_files $uri $uri/ /index.html;
    }
    
    # 缓存静态资源
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg)$ {
        expires 30d;
        add_header Cache-Control "public, max-age=2592000";
    }
}
```

#### Apache配置
在dist目录创建.htaccess文件:
```
<IfModule mod_rewrite.c>
  RewriteEngine On
  RewriteBase /
  RewriteRule ^index\.html$ - [L]
  RewriteCond %{REQUEST_FILENAME} !-f
  RewriteCond %{REQUEST_FILENAME} !-d
  RewriteRule . /index.html [L]
</IfModule>
```

## 环境变量配置

### 必要的环境变量

部署前需要确保以下环境变量已正确配置:

1. **火山引擎API配置**
   - `VOLC_ACCESS_KEY`: 火山引擎访问密钥ID
   - `VOLC_SECRET_KEY`: 火山引擎访问密钥Secret

2. **阿里云OSS配置**
   - `OSS_ACCESS_KEY_ID`: 阿里云OSS访问密钥ID
   - `OSS_ACCESS_KEY_SECRET`: 阿里云OSS访问密钥Secret
   - `OSS_REGION`: OSS存储区域（如：oss-cn-hangzhou）
   - `OSS_BUCKET`: OSS存储桶名称

### 环境变量注入方式

#### 方式1: 构建时注入（推荐）
创建`.env.production`文件，内容如下:
```
VOLC_ACCESS_KEY=your_volc_access_key_here
VOLC_SECRET_KEY=your_volc_secret_key_here
OSS_ACCESS_KEY_ID=your_oss_access_key_id_here
OSS_ACCESS_KEY_SECRET=your_oss_access_key_secret_here
OSS_REGION=oss-cn-hangzhou
OSS_BUCKET=your_bucket_name_here
```

然后执行构建:
```bash
npm run build
```

#### 方式2: 运行时注入
如果使用Netlify或Vercel等平台，可以在平台的环境变量设置中配置。

## 常见问题

### 1. 图片上传失败
- 检查OSS配置是否正确
- 确认OSS Bucket的CORS设置已配置
- 检查网络连接

### 2. 图生图API调用失败
- 验证火山引擎API密钥是否有效
- 检查网络连接
- 查看浏览器控制台错误信息

### 3. 路由刷新404问题
- 确保服务器配置了单页应用的路由重写规则
- 检查部署平台的路由设置

### 4. 资源加载失败
- 检查`vite.config.ts`中的`base`配置是否与实际部署路径一致
- 确认所有静态资源路径使用相对路径

## 性能优化建议

1. **启用CDN加速**
   - 如果使用阿里云OSS，可以开启CDN加速
   - 配置适当的缓存策略

2. **压缩优化**
   - 启用Gzip/Brotli压缩
   - 在Nginx配置中添加压缩指令

3. **懒加载组件**
   - 使用动态import()加载非关键组件
   - 考虑使用React.lazy和Suspense

4. **优化图片资源**
   - 使用WebP格式
   - 根据设备分辨率提供不同尺寸的图片

## 安全注意事项

1. 不要在前端代码中硬编码敏感信息
2. 使用HTTPS协议
3. 设置适当的CSP (Content Security Policy)
4. 定期更新依赖包以修复安全漏洞 