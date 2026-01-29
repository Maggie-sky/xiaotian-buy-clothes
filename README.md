给TARE输出小工具需求：
你现在是资深前端工程师 + PWA 专家，精通 IndexedDB、Service Worker、jsPDF、html2canvas、docx.js 等客户端库。代码风格干净、可读性高、带详细注释，优先使用 async/await，避免回调地狱。所有功能保持可爱风格：主色粉色系（#ff9ec1、#ffebee）、圆角元素（border-radius 16-20px）、心形/星星/爱心图标、微动画（心跳、hover 放大）、Google Fonts（如 Rounded Mplus 或 Noto Sans SC + Comic Neue）。

应用名称：助力小天买新衣 ✨👗💕（或“小天逛街比价小助手”）
目标：一个手机端逛街比价衣服的 PWA 工具，支持本地 IndexedDB 存储（含图片 base64 压缩），离线可用、可安装到主屏幕。

完整需求列表（必须全部实现，按优先级顺序）：

1. **核心数据结构与存储**：
   - 每条衣服记录：id (autoIncrement), brand (品牌), style (款式), price (价格 RMB, number), location (地点), note (备注), images (array of base64 strings, 压缩后)
   - 使用 IndexedDB (推荐 idb 库或 Dexie.js)，store name 'items', keyPath 'id'
   - 页面加载时立即 await openDB → getAll → renderItems()（即使空也显示欢迎）
   - 任何修改（add/edit/delete）后立即 await put/delete 并 render
   - 加 navigator.storage.persist() 请求持久存储，检查 persisted() 并 console.log 状态

2. **首页清单显示**：
   - 顶部标题：“助力小天买新衣 ✨👗💕” （粉嫩字体 + 心形跳动动画）
   - 卡片网格（手机 2 列，电脑 3-4 列），圆角大卡片、浅粉渐变背景、hover 放大+阴影
   - 每个卡片：大缩略图（第一张图片或默认卡通衣架占位）、品牌、款式、价格（大粗体粉色）、地点、备注
   - 卡片底部按钮组（居右）：编辑 ✏️💖、删除 🗑️💔、分享 🔗❤️
   - 空状态：可爱欢迎动画/文字 “还没有衣服哦～快添加第一件战袍吧💕👗”

3. **添加/编辑功能**：
   - 模态或新页：输入品牌、款式、价格、地点、备注
   - 图片上传：支持相机拍照 + 从相册导入（<input type="file" accept="image/*" multiple>），可爱按钮“从相册选宝贝照 💖”
   - 图片压缩后转 base64 存入 images 数组（最多 5 张）
   - 备注支持简单 emoji 选择器（点击按钮插入 💕/😭 等常见表情）
   - 提交按钮爱心形状“确认添加新战袍～”或“更新成功啦💖”

4. **图片预览**：
   - 点击卡片小图 → 全屏模态大图预览（半透明粉背景，图片居中）
   - 支持双指捏合放大/缩小（touch events + transform scale）
   - 再点击大图 → 缩小/关闭模态
   - 多图支持左右滑动切换
   - 右上角或底部加关闭按钮（X 或 ❤️关闭）
   - 预览底部可选删除按钮 🗑️💔（确认弹窗后删除该张图，更新 DB）

5. **删除与编辑**：
   - 删除：可爱确认弹窗“真的删除这件衣服吗？😢💔”，确认后移除
   - 编辑：打开模态预填数据，保存后更新

6. **分享与导出**：
   - 单个卡片分享：文本（品牌/款式/价格/地点/备注）+ 图片，系统分享或复制
   - 汇总分享：生成统计文本（总件数/总价/平均/按地点分组），系统分享/复制
   - 导出为 PDF（工具栏按钮 📄💕）：
     - 使用 jsPDF + jspdf-autotable（CDN 引入）
     - 标题居中粉色“助力小天买新衣清单 ✨👗💕”
     - 表格：序号、品牌、款式、价格、地点、备注
     - 每条下方嵌入图片（addImage base64，适中大小）
     - 结尾统计：总件数、总价、平均价
     - 文件名“小天买新衣清单_YYYY-MM-DD.pdf”
     - 加 loading 提示 + try-catch 错误处理

7. **搜索与排序**：
   - 首页搜索框（placeholder “搜品牌/款式/价格... 🔍💕”），实时过滤
   - 排序下拉或按钮：默认价格低到高，可选品牌/地点

8. **其他要求**：
   - PWA 完整：manifest.json（name/short_name “助力小天买新衣”，icons 512x512 可爱风格，display: standalone，start_url "./index.html"）
   - Service Worker 缓存静态文件，支持离线
   - 手机触屏优先：大按钮、易点击、触控事件友好
   - 加 console.log 调试关键步骤
   - 单文件 index.html（内嵌 CSS + JS），或清楚分开 + <script src> CDN
   - 兼容 HTTPS 部署（如腾讯云 EdgeOne Pages）

请输出完整可运行的代码（优先单文件 index.html），包括：
- HTML 结构 + manifest link + sw register
- 内嵌 CSS（可爱风格）
- 内嵌 JS（所有逻辑：DB、render、事件、预览、导出 PDF）

附测试步骤：
1. 打开页面（https 或 localhost），看是否立即显示旧记录
2. 添加衣服（相册导入图片）→ 看卡片底部按钮
3. 点击小图 → 测试预览放大/缩小/滑动/删除单张图
4. 测试编辑/删除/搜索/排序
5. 点击导出 PDF → 下载查看内容完整性

谢谢！请生成一个功能齐全、可直接部署的版本～
