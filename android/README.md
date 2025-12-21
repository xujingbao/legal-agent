# 法律助手 Android 客户端

这是法律助手的 Android 客户端应用，使用 WebView 加载远程前端页面。

## 项目结构

```
android/
├── app/
│   ├── src/
│   │   └── main/
│   │       ├── java/com/legalagent/app/
│   │       │   └── MainActivity.kt      # 主 Activity，包含 WebView
│   │       ├── res/
│   │       │   ├── layout/
│   │       │   │   └── activity_main.xml
│   │       │   └── values/
│   │       │       ├── strings.xml
│   │       │       ├── colors.xml
│   │       │       └── themes.xml
│   │       └── AndroidManifest.xml
│   └── build.gradle
├── build.gradle
├── settings.gradle
└── README.md
```

## 前置要求

- Android Studio Hedgehog (2023.1.1) 或更高版本
- JDK 8 或更高版本
- Android SDK API 24 (Android 7.0) 或更高版本

## 配置前端地址

编辑 `android/app/src/main/java/com/legalagent/app/MainActivity.kt`，修改 `webUrl` 变量：

```kotlin
// 开发环境：本地开发服务器
private val webUrl = "http://localhost:5173"

// 或者使用局域网 IP（真机测试时）
// private val webUrl = "http://192.168.1.100:5173"

// 生产环境：部署的服务器地址
// private val webUrl = "https://your-server.com"
```

**注意**：
- Android 模拟器访问本地主机使用 `http://10.0.2.2:5173`
- 真机测试需要使用电脑的局域网 IP 地址
- 确保手机和电脑在同一网络

## 构建和运行

### 使用 Android Studio

1. 打开 Android Studio
2. 选择 "Open an Existing Project"
3. 选择 `android` 目录
4. 等待 Gradle 同步完成
5. 确保前端服务正在运行（`npm run dev`）
6. 连接 Android 设备或启动模拟器
7. 点击 "Run" 按钮

### 使用命令行

```bash
cd android
./gradlew assembleDebug
./gradlew installDebug
```

## 功能特性

- ✅ WebView 加载远程前端页面
- ✅ JavaScript 支持
- ✅ 本地存储支持（localStorage, IndexedDB）
- ✅ 返回键处理（WebView 历史记录）
- ✅ 网络权限配置
- ✅ 支持 HTTP 和 HTTPS

## 注意事项

1. **网络权限**：应用需要网络权限来访问前端和后端服务，已在 `AndroidManifest.xml` 中配置。

2. **HTTP 支持**：默认允许 HTTP 连接（`usesCleartextTraffic="true"`），如果只使用 HTTPS，可以移除该配置。

3. **最小 SDK 版本**：当前设置为 API 24 (Android 7.0)，如需支持更低版本，可以修改 `app/build.gradle` 中的 `minSdk`。

4. **前端服务**：确保前端开发服务器或生产服务器正在运行，应用才能正常加载页面。

## 开发建议

- 开发阶段可以使用远程 URL 方式，方便调试
- 生产环境建议使用本地 assets 方式，提供更好的离线体验
- 可以根据需要添加更多原生功能，如文件上传、相机拍照等

## License

MIT

