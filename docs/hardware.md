# Which path fits my StackChan?

**The editor works on its own.** You can preview every scene and save an editable project without a cable. This guide covers an optional, experimental physical player for the M5Stack StackChan K151.

| What you have | What to do |
| --- | --- |
| A computer, a phone, no robot | Film the full-screen preview. No firmware steps. |
| An unmodified K151 | Use the desktop preview first. The stock firmware does not speak Rivet Studio's RS2 protocol. Read the [player guide](../firmware/README.md) and the [device guide](../device/README.md) before any installation. |
| K151 already running a compatible RS2 player | Use the short rehearsal below for existing cues. For custom angles, check the player revision first. |
| Another model, custom firmware or an unknown layout | Stay in preview. The stock installation path cannot establish a safe return to your current application. |

**中文**　电脑预演不需要刷机。真机须为已经运行兼容 RS2 播放程序的 K151。原厂机、日常对话机或其他自定义固件不能直接照搬安装步骤。先明确备份和恢复方法。不要把应用镜像当作整机镜像，不要擦除整片。

**日本語**　パソコンでのプレビューに書き込みは不要です。実機再生には対応する RS2 プレーヤーが動いている K151 が必要です。出荷時の機体と独自に変更した機体では復元方法が異なります。アプリのイメージをフラッシュ全体に書き込んだり、全消去したりしないでください。

## What ran on hardware

We filmed two scenes on a modified K151 with D4.1. Both used the same robot and a separate installation process.

Earlier, one modified K151 running the D2 revision of RS2 completed four consecutive takes using a dedicated setup and a diagnostic page. The operator confirmed picture and sound. Three downward cues were skipped at the lower limit and a shake fell short. The [field results](verification.md) cover that unit only. The stock install and return procedure still needs a real test.

## First rehearsal with RS2 already installed

1. Place the robot on a stable surface. Leave the head and cable free through the whole motion. Stay close enough to stop it. Keep hands and props outside the travel path.
2. Use a USB data cable. Close other apps that own the serial port. Open the editor in current desktop Chrome, choose **Connect → This line** and leave **Head movements** unchecked. Run **Preflight**. That step only checks encoding.
3. Click **Select USB device**, highlight the intended K151 in the browser chooser and confirm the selection. If two devices look identical, cancel and identify the correct port first. Wait for **K151 · RS2 confirmed. Ready to load.** If it fails, disconnect and check the installed player. A serial chooser or an open port alone cannot confirm compatibility.
4. **Load** transfers the current take to temporary memory. Keep the page visible. **Start show** starts the take. Check one line for picture, sound, the stop control and the end receipt. Use a new load for each take.
5. Only after that check, try the complete scene. If you choose head movement, clear the workspace again. Keep the tab in front. Touch the screen or use the stop control to interrupt. Check that motion actually stopped. Fix any fault before another load.

**Movement and feedback.** Head cues cover up, down, left, right, nod and shake. At the lower pitch stop a healthy player can skip a downward cue and finish the light, picture and audio. A skipped cue is not a completed move. A partial travel report is not proof the gesture looked right. A feedback fault, lost heartbeat or manual stop ends the performance. Observe the robot before retrying.

## Choosing the motion

**Filmed settings** · With D4.1, enable **Head movements → Performance** before loading. The 6.4 s custom scene uses a shake at 1.4 s (22° each way) and a nod at 4.5 s (14°). The three-line hair preset uses an 18° shake. These are requested angles, not measured travel. Begin with the default small profile and check clearance first.

**中文**　D4.1 实拍参数为大肥鱼 6.4 秒，第 1.4 秒左右摇头各 22°，第 4.5 秒点头 14°。《发型要紧》选择「整部作品」，摇头设为 18°。先用小幅度试演，确认空间充足再调整。

**日本語**　D4.1 の撮影例では、6.4 秒の作品で 1.4 秒に左右各 22° の首振り、4.5 秒に 14° のうなずきを設定しました。髪型のシーンでは全 3 行を選び、首振りを 18° に設定しました。最初は小さく動かして周囲を確認してください。

**Older players** · D2 supports the original 5° cues. The editor checks capabilities during loading. When custom angles are unavailable it cancels the load without starting. Select the local 5° option or disable movement and reload. For a change of player, see [existing installations](../device/README.md#existing-installations).

Leave head movement off for a stationary take. With D4.1, select **Performance** for separate turn (5–128°), shake (5–30° per side) and nod (5–20°) targets. Each value applies to all cues of that kind in this take. Only the gestures in your scene run. The controls are local to the connection dialog and are not saved into the scene file. The screen preview is illustrative.

Start with a small angle. Check the full path, including the return and the USB cable. If there is too little time before the next cue, add a pause or reduce the angle. Both the browser and player check timing. The [manufacturer's angle control](https://github.com/m5stack/StackChan/blob/main/firmware/main/hal/hal_mcp.cpp) sets the nominal yaw range. Each device's calibration and raw position limits still apply. Continuous rotation is outside the scope of this player.

With centering enabled, Start can make a single correction before a scene with horizontal cues. It accepts an initial offset up to 48 ticks (about 15°), leaves the first 8 ticks alone and uses the factory yaw origin as the return target. No movement occurs on connection or upload. If the correction falls short, the device can omit horizontal cues. If a gesture stalls at low effort and the axis is confirmed stationary with torque off, the rest of that axis's cues are suppressed for this take. Check the movement results separately from the frame count. High load with a stall, lost feedback, touch and a lost playback heartbeat still stop the show.

**中文**　勾选头部动作，选「表演 · 自定幅度」。摇头、点头、侧转的角度分别设置，只执行剧本里写的动作。开演前可能先回正，请给动作和回程留出空间。只在本次连接框中设置，工程文件不带幅度。演完请看动作回执，声画播完不代表每段都走到位。

**日本語**　頭の動作を有効にし、「演技 · 角度を指定」を選択します。首振り、うなずき、横向きの角度を個別に指定できます。再生前に正面へ戻る場合があります。復帰経路も空けてください。角度は接続画面で設定し、作品ファイルには保存されません。再生終了後、動作結果も確認してください。

## Filming another take

Leave the device connected after a completed show. Wait until the head is still. Choose **Load** and then **Start show** for each take. The connection dialog keeps the last three summaries on this page. Movement offsets are encoder ticks, not degrees.

If the player rejects the starting pose before frame one and before any movement, read the start check. Clear any contact with the screen and inspect the mounting, cable and travel. Do not twist the head by hand. For this rejection only, Studio keeps USB connected with motion off if the idle check succeeds. Reload to film picture, audio and lights. Only enable motion again after resolving the fault. A new Studio page alone cannot change the starting-position tolerance of an older RS2 player.

**中文**　每次演完等机头停稳，再点「预装」和「开始演出」，不用重新连接。展开「最近三次开演记录」可对比起始偏差，单位是编码格。若开场被拒，先检查触屏、摆位和线缆，别用手扳头。确认空闲后网页会保留连接并取消头动。只更新页面不会改变旧固件的动作范围。

**日本語**　再撮影では頭が止まってから再転送し、再生を開始します。接続画面で直近 3 回の開始位置を比較できます。開始前に停止したら、画面への接触、設置状態とケーブルを確認してください。頭を手で回さないでください。待機を確認できた場合は、USB 接続を維持し、頭の動きをオフにします。

## Player boundaries

- The RS2 player is a dedicated performance application. Your previous conversation application will not run at the same time. Use the verified return path for your own unit.
- Studio packs a 320 × 240 RGB565 image at 10 frames/s, mono 16 kHz sound, light values and movement cues. A show is limited by both 40 seconds and 4 MiB. Leave at least 2 seconds between head cues and 1.8 seconds after the final cue. Use one line or a shorter scene when preflight asks.
- The ready-to-play ZIP excludes device software. Firmware is supplied as source. A local app build is **not** a full flash image. Never write it to offset zero, erase the whole device, import another unit's backup or guess a partition address.
- [Browser serial access](https://developer.chrome.com/docs/capabilities/serial) and [the manufacturer's project](https://github.com/m5stack/StackChan) are separate from this player. See the [tested scope](verification.md) for physical checks still outstanding.
