# Course Action Lab

把课程理解转化为有证据的实践。应用以只读方式扫描课程 Markdown，把学习状态、个人笔记和实践证据保存在本项目的 `data/progress.json`。

## 启动

```bash
npm install
npm run dev
```

浏览器打开 <http://localhost:3000>。

默认课程目录：

```text
/Volumes/Extreme SSD/CourseArchive/富足人生践行/笑来分享合集/2026
```

使用其他目录时：

```bash
COURSE_ARCHIVE_DIR="/你的课程目录" npm run dev
```

## 验证

```bash
npm test
npm run lint
npm run build
```

产品范围和验收标准见 [docs/PRODUCT.md](docs/PRODUCT.md)。
