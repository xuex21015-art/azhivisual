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
│  ├─ projects.js             # 公开作品集的数据
│  ├─ app.js                  # 首页渲染、筛选、滚动交互
│  ├─ project.js              # 详情页、复制、下载、项目切换
│  └─ upload.js               # 文件选择、预览、保存
└─ assets/
   ├─ images/                 # 项目封面、个人形象、品牌视觉
   ├─ videos/                 # 作品视频与循环预览
   ├─ documents/              # PDF/PPT 作品集
   └─ fonts/                  # 后续可放自有授权字体
```

## 分类上传素材

打开独立的 `html/upload.html`，选择「视频」「图片」「PPT」「文档」或「表格」，再选择或拖入文件。支持同时添加多个同类文件。视频和图片可在页面预览，其他文件可以下载后用相应软件打开。GitHub Pages 的直接地址为 <https://xuex21015-art.github.io/azhivisual/html/upload.html>。

上传页使用当前浏览器的素材库。它会保留已经保存的文件，清除网站数据会清空这部分素材。换浏览器、设备或进入不同域名时需要重新添加。请保留电脑上的原始文件。作品正式对外展示时，使用下面的发布流程。

## 给公开作品集加入真实作品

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
