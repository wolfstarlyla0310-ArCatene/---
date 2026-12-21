# 今日无异议

单人虚构新闻编辑经营游戏，六期工作档案。项目独立于原有众声之城。

## 启动

在本文件所在目录执行 npm install、npm run dev、npm run build、npm run test、npm run simulate。

浏览器访问 Vite 控制台显示的地址。首页为游戏主菜单，/editor 与 /simulator 为独立入口，也可使用 #/editor、#/simulator。发布时上传 dist 目录至静态服务器，直接路径需要 SPA fallback。

## 策划人员操作

编辑器左侧切换配置类别，列表选中待编辑项目，右侧表单修改属性。修改会自动保留在本机草稿。保存版本用于历史恢复和比较。导出 JSON 可转移至另一台电脑的编辑器。正式配置以 src/default-config.json 为准，替换后重新执行 npm run build。public/configs/default.json 是同版本配置副本。游戏开始时选择正式或当前草稿配置，存档保存其独立快照。

卡牌 effects 可添加多个效果。资源增减使用 resource，资料获取使用 evidence，状态使用 flag，折扣及延期使用 discount、extend，补救使用 remedy。条件对象使用 all/any 数组表示 AND/OR。新增效果类型需要同时扩展 src/engine.js 的校验、效果执行器和编辑器的字段模板。

## 模拟

从模拟器选择路线、次数、种子，运行 Worker。结果可导出 JSON/CSV，按样本编号复现详细日志。npm run simulate 运行四条路线各1000局，并写出 simulation-results.json。静态枚举是对报道组合的理论统计。

## 资源和待完善工作

public/images 内有原创办公桌及六期新闻插画。十八个卡牌图标为统一风格可替换的矢量示意资源。音量选项保存设置，当前版本无配乐；文字速度配置已预留。历史来源字段保留虚构教学案例说明，真实历史资料尚未核验。

当前实现为可运行开发版。编辑器以通用可视化字段表单为主；更细的逐项条件模板、批量修改、版本双路线对比及模拟数据全部专用图表仍待完善。音频和文字速度尚未接入实际表现。
