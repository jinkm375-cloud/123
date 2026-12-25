# 《星晶编年史》云端打包安卓 APK 指南

无需在电脑安装 Node.js 或 Android Studio，推送到 GitHub 即可自动生成可安装的 `.apk` 文件。

## 操作步骤

1. 在 GitHub 上新建一个仓库（例如 `crystal-chronicles`，Public 或 Private 都可以）。
2. 在本目录打开终端（PowerShell），执行以下命令推送代码：

```powershell
cd "C:\Users\Administrator\.gemini\antigravity\scratch\crystal-chronicles"
git remote add origin https://github.com/<你的用户名>/<你的仓库名>.git
git branch -M main
git push -u origin main
```

3. 打开你的 GitHub 仓库页面，点击顶部的 **Actions** 标签页。
4. 等待 **Build Android APK** 任务变成绿色对勾（大约 2~3 分钟）。
5. 点进去该任务，在底部 **Artifacts** 区域点击 **`star-crystal-chronicles-apk`** 下载压缩包。
6. 解压得到 `app-debug.apk`，发送到安卓手机直接安装即可游玩！

> 以后每次修改游戏内容，只需 `git add . && git commit -m "更新" && git push`，云端就会自动打出新版 APK。
