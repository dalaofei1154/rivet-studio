# 用 Codex 或 Claude Code 上手 Rivet Studio

[English](agent.md) · [日本語](agent.ja.md) · [返回首页](../README.zh-CN.md)

只想拍一段小剧场，用离线 ZIP 就可以。想让编程助手改代码，请打开完整的源码仓库。按目标复制下方的一段话。

## 1. 先让自己的图开口

> 请在本机构建并核对 Studio。带我新建空白作品，拖进自己的正面角色图，检查两眼和嘴的位置，导入我的配音。开头摇头亮蓝灯，中途加一个关键帧，让它微笑、点头，灯变成琥珀色。另存后重新打开，确认两个动作都在。全程离线，不接 USB。

在源码根目录执行以下命令。Windows 可将 python3 换成 py -3。

```sh
python3 -B studio/build.py --output build/Studio.html
python3 -B tools/check.py --html build/Studio.html
```

用桌面 Chrome 打开 **build/Studio.html**。只打字不会发声，配上录音才会跟着动嘴。一行可以放两句对白，关键帧控制中途变脸。想看三行的例子，在编辑器打开[日语《发型要紧》](../examples/ja/hair.rivet.json)，选「整部作品」。保存的工程可能包含原图和录音，请自行保管。[编辑指南](editor.md)

## 2. 想让 K151 真机演出

> 先读 docs/hardware.md、firmware/README.md 和 device/README.md。只运行下面三项离线检查。告诉我还缺哪些机型和固件信息、能否安装、失败时如何恢复。现在不要连接或重启机身。

```sh
python3 -IB device/k151.py
python3 -IB firmware/check.py
python3 -IB firmware/tests/run.py
```

第三项需要 C++ 编译器。离线模拟通过后，仍需核对实物。

| 机身现状 | 怎么做 |
| --- | --- |
| 已装兼容的 RS2 | [先试一句](../firmware/README.md#first-take)，关掉头动，依次离线预检、选择自己的 USB 设备、预装、开始演出。每场重新预装，换剧本不用再刷机。 |
| 原厂 K151 | [实验安装器](../device/README.md)仅适用于原厂 stack-chan 1.6.0 或 1.6.2、16 MiB、参考分区一致并通过现场检查的机器。请先[用源码构建播放器](../firmware/README.md)，核对构建凭据。网页无法刷机。 |
| 自定义固件、其他机型或情况不明 | 保留现有系统，先走下面的移植路线。 |

现场安装前先确认供电稳定、端口对应、恢复方法明确。安装器会先备份并校验，再等本人输入 `INSTALL`。保管好整个私有备份目录和 16 位备份编号。恢复时停演，在网页断开 USB，按[列出记录、审计备份、恢复原应用](../device/README.md#go-back-to-your-original-app)的顺序操作，核实原系统正常启动。检查失败就停，别公开备份，也别把单个应用镜像写满整片。[已实测的范围](verification.md)

## 3. 想把表情接到自己的聊天机器人

> 对照我的机器人源码和 Studio，找出显示格式、可用内存、帧时序和音频回调。请先在模拟器用最少的改动演示眨眼、微笑和跟随语音动嘴。保留原对话循环，不接舵机、不碰 USB、不刷机。列出仍需要针对机型适配的地方。

先看[五官定位](../studio/src/locate.js)和[角色绘制](../studio/src/actors.js)，人工核对双眼和嘴的三个框。[时间轴](../studio/src/story.js)根据时间与配音强弱生成表情。[编码器](../studio/src/rs2.js)每 100 毫秒绘制一帧 320 × 240 的 RGB565 画面，按 [RS2 协议](../firmware/PROTOCOL.md)打包音频、画面和动作。

固定剧场可先移植画面播放。实时聊天还需要连接自己机器人的语音输出与情绪状态。保存的 .rivet.json 是编辑工程，不能直接替代屏幕驱动。先验证显示方向、颜色、内存和原有对话，再接灯光与动作。
