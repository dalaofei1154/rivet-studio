# Rivet Studio

[English](README.md) · [日本語](README.ja.md) · [离线版与构建](docs/download.md) · [拍摄手卡](docs/filming.md) · [致谢](#致谢)

**亲手把自己的角色变成一个会说话的机器人。** 从一张画开始，给它选个声音，让它眨眨眼，再趁它停顿时伸手入镜。用电脑上的 Chrome 就能试，不用先买机器人，也不用注册。

[在线试演](https://dalaofei1154.github.io/rivet-studio/) · [下载离线版](https://github.com/dalaofei1154/rivet-studio/releases/tag/v0.4.0-rc.4) · [说说你的体验](https://github.com/dalaofei1154/rivet-studio/issues/new?template=first-take.md)

**[▶ 90 秒看完从一张图到一场戏](https://dalaofei1154.github.io/rivet-studio/watch/zh.html)** · 日语配音 · 中文字幕 · [英文字幕](https://dalaofei1154.github.io/rivet-studio/watch/en.html)

[复现视频里的动作](docs/hardware.md#choosing-the-motion)需要另行安装 [RS2 D4.1 实验固件](firmware/README.md)。预装前勾选「包含头部动作」并选择「表演 · 自定幅度」。只更新网页不会升级机身。

[用 Codex 或 Claude Code 上手](docs/agent.zh-CN.md)

![蜜柑出演《发型要紧》，电脑预演。](docs/media/hair-zh.gif)

## 让你的角色演《发型要紧》

想离线用，解压 **Rivet-Studio-0.4.0-rc.4.zip**，打开 **Studio.html**，也可以[从源码构建](docs/download.md)。

1. 选「中文」，点「发型要紧」。听到「刚做的发型」，趁 **1.6 秒** 的停顿，在它头顶隔空顺两下。等它小声说「再摸一下」。
2. 点首页的「用自己的图片」，也可以点「进入导演台 → 导入图片」。选一张正面、睁眼、闭嘴的 PNG、JPEG 或 WebP，最大 6 MiB。
3. 把三个框对准双眼和嘴，点「检查闭眼 → 使用这个角色 → 从头试演」。台词和配音照旧，这次轮到你的角色开口。
4. 点「保存作品」下载可编辑的 `.rivet.json`。第二场直接在导演台的「场景」里选「加冕典礼」，给刚才的角色戴上纸王冠。回首页点剧卡会换回推荐角色。

想拍下来，点「全屏拍摄」，手机开始录像后按空格开演。Studio 按剧本计时，不识别手势、不拍照，也不提供实时聊天演示里的即兴对话。

## 五场开箱就能拍的小戏

| 剧本 | 你做什么 | 哪一刻别剪掉 |
| --- | --- | --- |
| [发型要紧](examples/zh/hair.rivet.json) | 在头顶隔空顺毛 | 它又想被摸一下 |
| [权限反转](examples/zh/access.rivet.json) | 指尖靠近红光 | 蓝灯一亮，你成了它的助理 |
| [加冕典礼](examples/zh/crown.rivet.json) | 从上方悬起纸王冠 | 它赦免你昨天忘记充电 |
| [谁眨眼了](examples/zh/portrait.rivet.json) | 倒数到一，和它摆个姿势 | 它眨了一只眼，要求重拍 |
| [最后一盏灯](examples/zh/night.rivet.json) | 调暗旁边的台灯 | 它留一盏小灯陪你 |

表中链接是可编辑的工程。三种语言共 [15 份示例](examples/README.md)。

## 想再改一点

![五张剧卡和电脑舞台](docs/media/studio-zh.png)

点「进入导演台」，能用 **10 个剧本、10 个角色、8 种声线**。每种声线都有普通话、英语和日语预制对白。可以换一个眼神，让它摇摇头，或者把灯亮的时间挪到最后一个字。

- **试试样图**　还没画好？把[这张样图](studio/media/faces/sprout.webp)存到电脑，试一遍图片导入。
- **换词**　720 条配音对应原剧本。改词后旧配音暂停使用，新台词可以自己录，也可以导入音频。
- **留住作品**　保存为 `.rivet.json`，下次用同版打开。你导入的原图和录音也可能保存在工程里，分享前先检查。

[编辑器说明](docs/editor.md) · [配音来源](docs/voices.md) · [已验证范围](docs/verification.md)

## 想在真机上演

**实验支持 M5Stack StackChan K151。** 两场视频都在同一台定制机上使用 D4.1 拍摄。原厂机安装、恢复和真机触停仍待验证。[实测范围](docs/verification.md)

不接线也能点「连接机身 → 当前一句 → 离线预检」检查编码。上机前先读[机身指南](docs/hardware.md)。实演需要另行构建和安装兼容的 RS2 固件。网页不会刷机，桌面包不含固件二进制。

## 从源码构建

在仓库根目录用 Python 3.9 或更高版本执行，编辑器只需要标准库。

```sh
python3 -B studio/build.py --output build/Studio.html
```

Windows 用 `py -3 -B studio/build.py --output build/Studio.html`。完成后用 Chrome 打开生成的文件。

[软件](studio/README.md) · [固件](firmware/README.md) · [设备工具](device/README.md) · [如何贡献](CONTRIBUTING.md) · [版本记录](CHANGELOG.md)

## 为什么把它拿出来分享

Rivet Studio 来自我们给桌面机器人 Rivet 做的整套框架。我们从中取出了一小部分，原本用它让表情和动作跟上台词。为了让大家也能玩起来，我们又加了导入自己画的角色、现成小剧本和网页预演。

这是第一次公开，肯定还有我们没想到的地方。换上你的角色以后，哪一刻让你笑了？又有哪一步让你卡住了？[来这里留一两句话](https://github.com/dalaofei1154/rivet-studio/issues/new?template=first-take.md)，我们会听大家的建议，继续更新。

## 致谢

感谢 Shinya Ishikawa 和 [Stack-chan 社区](https://github.com/stack-chan/stack-chan) 把最初的小机器人分享给大家，也感谢 [M5Stack](https://github.com/m5stack/StackChan) 提供 K151 硬件和固件。

- **机身。** Yeq6X 做了一个能让 StackChan 走路的四足底座 [StackChan Strider](https://github.com/Yeq6X/stackchan-strider)。我们沿用了它的闪存分区表，还改写了 M5Stack 的功放配置逻辑，并扩展了 M5Stack 开发包里的 ftservo 舵机驱动。[这三个文件分别用了什么、改了什么](firmware/NOTICES.md#sources-and-adaptations)。
- **表情和表演。** 我们从 [IKI](https://github.com/zeikar/iki)、[StackChan Face Editor](https://github.com/zziying/stackchan-face-editor) 和 [Kawaii Home Studio](https://github.com/yossitv/kawaii-home-studio) 学习怎样让一张画动起来、调整五官、让动作跟上台词。[七个参考作品和它们的创作者](studio/THIRD_PARTY_NOTICES.md#design-references)。
- **声音和画稿。** 感谢 Qwen 团队、MLX Community 和 MLX Audio 的贡献者。我们用他们的成果[制作了八个音色](docs/voices.md#production-credits-and-reuse)。画稿来源和制作工具也列在[素材与许可说明](NOTICES.md)里。

**我们和 [OpenAI Codex](https://openai.com/codex/) 一起做了 Rivet Studio。** 从编写编辑器和固件，到真机排错、整理使用指南，Codex 都参与了。有一次在桌上实拍，第一遍演得好好的，第二遍却怎么也开不了场。我们和 Codex 一起查了机身记录，发现播放器对开场姿势的判断太严了。

## 使用与分享

项目自有代码以及作者有权授予的剧本与角色素材采用 [MIT](LICENSE)。生成图像、合成配音和外部依赖的范围见[素材与许可说明](NOTICES.md)。这是 StackChan 用户独立制作的工具。
