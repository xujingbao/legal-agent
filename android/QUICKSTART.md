# 快速开始指南

## 1. 启动前端服务

```bash
# 启动前端开发服务器
cd frontend
npm run dev
```

前端服务默认运行在 `http://localhost:5173`

## 2. 配置前端地址

编辑 `android/app/src/main/java/com/legalagent/app/MainActivity.kt`：

```kotlin
// 根据你的环境修改这个地址
private val webUrl = "http://10.0.2.2:5173" // 模拟器访问本地主机
// private val webUrl = "http://192.168.1.100:5173" // 真机（替换为你的电脑 IP）
```

## 3. 在 Android Studio 中打开项目

1. 打开 Android Studio
2. 选择 "Open an Existing Project"
3. 选择 `android` 目录
4. 等待 Gradle 同步完成

## 4. 运行应用

1. 连接 Android 设备或启动模拟器
2. 点击 "Run" 按钮（绿色播放图标）
3. 应用会自动安装并启动

## 5. 测试

- 确保前端服务正在运行（`http://localhost:5173`）
- 确保后端服务正在运行（`http://localhost:3000`）
- 在应用中测试各项功能
- 检查网络请求是否正常

## 常见问题

### Q: 无法加载前端页面
A: 检查 `webUrl` 配置是否正确：
- 模拟器使用 `http://10.0.2.2:5173`
- 真机使用电脑的局域网 IP，如 `http://192.168.1.100:5173`
- 确保手机和电脑在同一网络
- 确保前端服务正在运行

### Q: 前端页面显示空白
A: 检查：
- 前端服务是否正常运行
- `webUrl` 配置是否正确
- 网络连接是否正常

### Q: 构建失败
A: 确保：
- Android Studio 已更新到最新版本
- JDK 8 或更高版本已安装
- 网络连接正常（Gradle 需要下载依赖）

