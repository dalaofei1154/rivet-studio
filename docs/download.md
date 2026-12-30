# Get Rivet Studio

[English](../README.md) · [简体中文](../README.zh-CN.md) · [日本語](../README.ja.md)

## Ready to play

If **About → Website** is available, open it in desktop Chrome. Allow the full page to load, play **Hands Off the Hair**, then choose **Use your image**. You can [save a project](editor.md) without hardware. Use the desktop file for offline work. A hosted page may restrict recording or USB access.

For the desktop file, use **Rivet-Studio-0.4.0-rc.4.zip** if provided under **Releases → v0.4.0-rc.4 → Assets**. With a source archive or checkout, use the build command below.

| Computer | Open the editor |
| --- | --- |
| MacBook / Mac | Double-click the ZIP in Finder. In the extracted folder, Control-click **Studio.html** → **Open With** → **Google Chrome**. |
| Windows | Right-click the ZIP → **Extract All**. Inside the extracted folder, right-click **Studio.html** → **Open with** → **Google Chrome**. If extensions are hidden, look for the HTML document named Studio. |

**中文**　选上面的成品 ZIP，先解压。Mac 用访达双击 ZIP，Windows 右键「全部解压」。解压后把 **Studio.html** 拖进电脑上的 Chrome，选「中文」。点一张卡片就会发声。日常试演不用接机。

**日本語**　上記の ZIP をダウンロードして展開します。Mac は Finder でダブルクリック、Windows は右クリックして「すべて展開」。**Studio.html** をパソコンの Chrome にドラッグして「日本語」を選びます。カードを押すと音が出ます。プレビューに実機は必要ありません。

If a preview app opens or shows code, start Chrome and drag the extracted HTML onto a blank tab. Keep the HTML intact. You can move that file and play offline. Use the same release to reopen saved work.

## Optional download check

If checksums are included, compare the 64-character result to the line for this exact ZIP in `SHA256SUMS.txt`. A matching hash checks that you have the expected bytes. It does not identify the author.

macOS Terminal, in the download directory

```sh
shasum -a 256 Rivet-Studio-0.4.0-rc.4.zip
```

Windows PowerShell, in the download directory

```powershell
Get-FileHash -Algorithm SHA256 .\Rivet-Studio-0.4.0-rc.4.zip
```

## Build the desktop file from a source archive

Extract everything first, then open a terminal in the folder that contains `studio`. Python 3.9 or newer is enough. No install script, compiler or local model is needed for the editor.

| macOS | Windows |
| --- | --- |
| `python3 -B studio/build.py --output build/Studio.html` | `py -3 -B studio/build.py --output build/Studio.html` |

Open `build/Studio.html` as above. If a ZIP checksum differs, download a fresh copy before extraction. If the build fails, check that the entire source archive was extracted. [Developer notes](../studio/README.md) · [Troubleshooting and controls](editor.md)

## Build a static preview

From the source root, run `python3 -B tools/site.py --out build/site` (Windows: `py -3 -B tools/site.py --out build/site`). Keep `index.html`, `LICENSE` and `CREDITS.txt` together. Open `index.html` to preview the site locally.

The optional [robot path](hardware.md) has separate requirements. The app does not auto-connect to a board.
