# Visual Portfolio

一个无后端、无登录、便于替换真实作品的纯静态视觉作品集网站。

## 目录

```text
azhivisual/
├─ index.html                  # 部署入口，自动进入 html/index.html
├─ html/
│  ├─ index.html              # 首页、关于、作品墙、联系方式
│  ├─ project.html            # 通用作品详情页
│  └─ upload.html             # 独立作品上传页
├─ css/
│  ├─ main.css                # 设计系统、桌面布局、动效
│  ├─ responsive.css          # 平板与手机适配
│  └─ upload.css              # 上传页样式
├─ js/
│  ├─ projects.js             # 作品数据，由上传页维护
│  ├─ app.js                  # 首页渲染、筛选、滚动交互
│  ├─ project.js              # 详情页、复制、下载、项目切换
│  └─ upload.js               # 文件选择、预览、保存
└─ assets/
   ├─ images/                 # 项目封面、个人形象、品牌视觉
   ├─ videos/                 # 作品视频与循环预览
   ├─ documents/              # PDF/PPT 作品集
   └─ fonts/                  # 后续可放自有授权字体
```

## 加入真实作品

1. 用电脑端 Chrome 或 Edge 单独打开 `html/upload.html`，点击「选择项目文件夹」。
2. 选择包含 `index.html`、`html`、`js`、`assets` 的项目根目录。如果有 `dist`，请选择它所在的外层目录。
3. 选择「新增作品」或选择要替换的项目，填写信息，选封面及可选视频，再点击「保存作品」。
4. 作品素材保存到本地 `assets`，项目记录保存到 `js/projects.js`。将这些改动推送到 GitHub 仓库的 `main` 后，线上作品集会更新。

### 手动添加

1. 把封面放进 `assets/images/`，视频放进 `assets/videos/`。
2. 打开 `js/projects.js`。
3. 在项目对象中填写 `poster`、`video`、`download` 的相对路径。
4. 修改客户、标题、分类、简介、职责和工具。
5. 复制整个项目对象并修改唯一 `id`，即可新增作品。作品配置的键和值须保持 JSON 格式。

示例：

```js
"poster": "../assets/images/project-a.jpg",
"video": "../assets/videos/project-a.mp4",
"download": "../assets/videos/project-a.mp4"
```

## 本地预览

不要直接双击文件预览视频，建议在项目根目录启动本地静态服务器：

```powershell
python -m http.server 4173
```

然后打开 `http://localhost:4173/`。

## 个性化

- 全局名称：搜索 `YOUR NAME` 替换。
- 联系方式：编辑 `html/index.html` 底部的 Email 与微信号。
- PDF/PPT：将文件放进 `assets/documents/`，再设置 `PORTFOLIO_CONFIG.portfolioFile`。
- 主视觉：可直接把 `html/index.html` 中的 `.portrait-art` 换成 `<img>` 或静音循环 `<video>`。

该版本故意不包含登录、数据库或公网管理后台，适合静态托管。
