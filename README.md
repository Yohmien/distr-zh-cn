# Distr 简体中文语言包

适配 [Distr CE 4.14.0](https://github.com/distr-sh/distr/tree/4.14.0) 的非官方 Docker Compose 外挂。保留官方镜像，默认简体中文，可切回原版英文。仅在登录页、个人设置 → 常规、组织设置 → 常规添加语言选择器。

点击下拉框可搜索中文名、英文名或语言代码，例如 `中文`、`zh`、`English`、`en`。方向键选择，回车确认，Esc 取消。切换时页面刷新，请先保存工作。偏好保存在浏览器的 `distr_ui_lang` Cookie 中，有效期一年，同主机的不同端口共享。组织设置里的选择也只影响当前浏览器。

[登录页](docs/login.png) · [个人设置搜索示例](docs/profile.png) · [组织设置](docs/organization.png)

## 自动载入

需要 Git、Node.js 22 或 24、npm、Docker 和支持 `!override` 的 Docker Compose（2.24.4 或以上）。先启动官方 Quickstart。以下命令在包含 `docker-compose.yaml` 的目录执行，适用于 PowerShell 7 或 Bash。

```sh
git clone https://github.com/Yohmien/distr-zh-cn.git && npm --prefix distr-zh-cn ci --ignore-scripts && node distr-zh-cn/install.mjs .
```

也可从本仓库目录指定 Quickstart 路径。

```sh
npm ci --ignore-scripts
node install.mjs /path/to/distr-quickstart
```

- 仅支持服务名 `distr`、镜像 `ghcr.io/distr-sh/distr-ce:4.14.0`、默认网络、一个本机 HTTP 端口映射到 8080 的独立 Quickstart。已有其他 Compose 覆盖文件时停止。需能从本机回环地址访问该端口。
- 安装器校验三个前端文件的 SHA-256，再用 Acorn 解析 JavaScript，替换界面文字，保留插值表达式。生成的文件放在 Quickstart 的 `.distr-zh-cn/`，不上传实例数据或构建产物。原版英文资源仍由 Distr 提供。
- 安装生成 `docker-compose.override.yaml`，由新增的 Nginx 服务 `distr-zh` 接管原 Web 端口并转发请求。Registry 端口仍由 Distr 提供。首次安装和卸载会重建 Distr 容器，控制台和 Registry 会短暂中断。不会执行 `down -v`，也不会改写主 Compose 文件或 `.env`。
- 安装后继续用 `docker compose up -d`，自动载入覆盖文件。若手动指定 `-f`，需要同时指定主文件和覆盖文件。不要把生成目录或本机配置提交到 Git。已有外层网关、自定义 TLS 或复杂网络的部署需单独适配。
- 更新翻译后重新执行安装命令中的最后一步。升级 Distr 前先卸载本包，新版本必须重新核对资源文件、翻译位置和页面选择器。

## 卸载

在 Quickstart 目录执行以下命令。安装器移除语言服务，将覆盖文件改名留档并恢复官方端口映射。生成的静态资源留在本机，不再加载。

```sh
node distr-zh-cn/install.mjs . remove
```

## 范围与维护

覆盖登录、导航、首页、应用、客户、部署、制品库及设置等常用界面。部分动态消息、日期、服务端错误和第三方组件仍可能显示英文。命令、日志、用户输入、API 枚举以及 DELETE 等输入确认词应保留原文。没有改动账户或组织的后端设置。

- 修改 `zh-CN.json` 后运行 `node --test test.mjs`。可用 `node build.mjs http://127.0.0.1:8080 dist` 单独校验和生成资源，请换成实际的 Web 端口。
- `language.js` 集中定义语言名称、搜索别名和选择器文案。新增语言还需补充词典、生成相应的独立资源目录，并在 `default.conf` 中映射 Cookie 与资源路径。
- 浏览器验收时分别在三个入口测试搜索、空结果、键盘操作、切换和刷新，确认应用名和表单值保持原样。卸载后检查原始页面和 Registry。

译文由 DeepSeek 辅助生成。采用 Apache-2.0 许可证，原始界面版权归原作者所有。参见 [NOTICE](NOTICE) 和 [LICENSE](LICENSE)。
