# 系统升级与维护指引

## 升级流程

```bash
# 1. 备份数据（重要！升级前必须执行）
npm run backup

# 2. 获取最新代码
git pull

# 3. 安装新依赖（如有）
npm install

# 4. 构建
npm run build

# 5. 重启服务
npm run serve
```

## 版本管理

- 版本号在 `package.json` 的 `version` 字段
- 每次升级后需要手动更新版本号，规则: `主版本.次版本.修订号` (如 1.1.0)
- 页面右上角实时显示当前版本

## Git 工作流

```bash
# 开发新功能
git checkout -b feature/xxx
# 修改代码...

# 提交
git add .
git commit -m "feat: 功能描述"

# 合并回主分支
git checkout main
git merge feature/xxx
```

## 数据源切换

如果 PocketBase 出问题需要临时切回本地模式:

```javascript
// src/config.js
export const DATA_SOURCE_MODE = 'local'  // 切回 IndexedDB
```

本地模式无需 PocketBase，但数据不共享。PocketBase 恢复后切回 `'pocketbase'`。

## PocketBase 自身升级

```bash
cd pb
./pocketbase.exe update          # 自动下载最新版
./pocketbase.exe serve --http=0.0.0.0:8090  # 重启
```

升级 PocketBase 不会影响数据库文件（`pb_data/`）。

## 依赖升级

```bash
npm outdated                      # 查看可升级的包
npm update <包名>                 # 升级单个
npm update                        # 升级全部小版本
```
