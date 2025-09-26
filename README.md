
# 即梦AI 4.0 - AI 人像生成器

一个基于火山引擎即梦生图 API 的智能人像生成应用，支持文生图和图生图两种模式。

## 功能特性

- 🎨 **文生图模式**: 根据文字描述生成高质量人像
- 🖼️ **图生图模式**: 基于上传的图片进行智能编辑和风格转换
- 🌐 **双语支持**: 中文/英文界面切换
- 🌙 **主题切换**: 明暗主题自由切换
- 📱 **响应式设计**: 支持各种屏幕尺寸
- 📚 **历史记录**: 保存生成历史，支持一键恢复
- ☁️ **云存储**: 集成阿里云OSS，安全存储用户上传的图片

## 技术栈

- **前端**: React + TypeScript + Vite + Tailwind CSS
- **AI服务**: 火山引擎即梦生图 API
- **云存储**: 阿里云对象存储 OSS
- **状态管理**: React Hooks
- **构建工具**: Vite

## 环境配置

1. 复制环境变量模板文件：
```bash
cp .env.production.example .env.production
```

2. 配置环境变量：

### 火山引擎 API 配置
- `VOLC_ACCESS_KEY`: 火山引擎访问密钥ID
- `VOLC_SECRET_KEY`: 火山引擎访问密钥Secret

### 阿里云 OSS 配置
- `OSS_ACCESS_KEY_ID`: 阿里云OSS访问密钥ID
- `OSS_ACCESS_KEY_SECRET`: 阿里云OSS访问密钥Secret
- `OSS_REGION`: OSS存储区域（如：oss-cn-hangzhou）
- `OSS_BUCKET`: OSS存储桶名称

## 快速开始

1. 安装依赖：
```bash
npm install
```

2. 启动开发服务器：
```bash
npm run dev
```

3. 构建生产版本：
```bash
npm run build
```

## 部署指南

详细的部署步骤请参考 [DEPLOY.md](./DEPLOY.md) 文件。

### 快速部署

1. **构建项目**:
   ```bash
   npm run build
   ```

2. **部署选项**:
   - **阿里云OSS静态网站托管** (推荐)
   - **Vercel/Netlify** 等静态网站托管服务
   - **传统Web服务器** (Nginx/Apache)

3. **环境变量配置**:
   确保在部署环境中设置了所有必要的环境变量。

## 使用说明

### 文生图模式
1. 选择"文生图"模式
2. 在控制面板中配置各种参数（年龄、性别、风格等）
3. 点击"生成"按钮
4. 等待AI生成结果

### 图生图模式
1. 选择"图生图"模式
2. 上传一张图片（支持PNG、JPG、WEBP格式）
3. 图片会自动上传到OSS云存储
4. 在控制面板中选择要修改的特征
5. 点击"生成"按钮进行图片编辑

## 项目结构

```
src/
├── components/          # React组件
│   ├── ControlPanel.tsx # 控制面板
│   ├── ImageUploader.tsx# 图片上传器
│   ├── ImageViewer.tsx  # 图片查看器
│   └── ...
├── services/           # 服务层
│   ├── geminiService.ts # 火山引擎API服务
│   └── ossService.ts   # 阿里云OSS服务
├── utils/              # 工具函数
│   ├── imageUtils.ts   # 图片处理工具
│   └── logger.ts       # 日志工具
├── types.ts            # TypeScript类型定义
└── constants.ts        # 常量配置
```

## 开发说明

### 添加新的控制选项
1. 在 `constants.ts` 中添加新的控制分类和选项
2. 更新相关的TypeScript类型定义
3. 在控制面板中会自动显示新选项

### 自定义样式
项目使用 Tailwind CSS，可以通过修改 `tailwind.config.js` 来自定义样式主题。

## 注意事项

1. **API限制**: 请注意火山引擎API的调用频率和配额限制
2. **图片格式**: 支持PNG、JPG、WEBP格式，建议图片大小不超过10MB
3. **网络环境**: 确保网络环境能够访问火山引擎和阿里云服务
4. **密钥安全**: 请妥善保管API密钥，不要提交到代码仓库

## 许可证

MIT License

## 贡献

欢迎提交Issue和Pull Request来帮助改进这个项目。

