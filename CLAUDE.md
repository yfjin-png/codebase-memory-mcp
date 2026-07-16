# codebase-memory-mcp — プロジェクト作業ルール

## UI / バイナリ変更時のデプロイ・ワークフロー(必須)

`graph-ui`(埋め込みUI)や C ソースを変更したら、**ソース変更と dev での検証を完了したら、そこで止めず、バイナリの再ビルド → 再インストール(フレッシュ inode 方式)→ 再起動まで実施する**こと。dev 検証だけで終えると、9749 で配信中の埋め込みUI(実行中バイナリ）には反映されない。

### 手順

1. **フロントエンドのビルド + dev 検証**
   - `cd graph-ui && npm run build`(tsc 型チェック + vite ビルド)
   - `npm run dev -- --host --port <P>` で起動し、ブラウザ(Docker Playwright は Vite プリントの **LAN IP** でアクセス。`host.docker.internal` は Vite 6 のホスト検査で 403)で挙動を確認する。

2. **埋め込みUI付きバイナリを再ビルド**
   - `make -f Makefile.cbm cbm-with-ui` → 出力は `build/c/codebase-memory-mcp`
   - 注意: `make ... | tail` のようなパイプは make の exit code を隠す。exit code は make から直接取る。
   - libgit2 は pkg-config 経由(homebrew, 非 vendored)。`git_allocator` を使う `internal/cbm/cbm.c` は `<git2/sys/alloc.h>` を include していないと `unknown type name 'git_allocator'` でローカルビルドが失敗する(アンブレラ `git2.h` は `sys/*` を含まない)。

3. **再インストール(フレッシュ inode 方式)** — `cp` で**上書きしない**
   ```sh
   rm -f "$HOME/.local/bin/codebase-memory-mcp"
   cp build/c/codebase-memory-mcp "$HOME/.local/bin/codebase-memory-mcp"
   chmod +x "$HOME/.local/bin/codebase-memory-mcp"
   xattr -d com.apple.provenance "$HOME/.local/bin/codebase-memory-mcp" 2>/dev/null || true
   ```
   **理由(Apple Silicon):** 実行中インスタンス(VS Code の ChatGPT / Claude Code 拡張が MCP サーバーとして `~/.local/bin/codebase-memory-mcp` を起動している)が同じパスの inode をコード実行に使用している最中に `cp` で上書きすると、カーネルがその vnode にキャッシュした旧バイナリのコード署名(CDHash)と新バイトが食い違い、そのパスから起動する新プロセスがコードページ検証失敗で **SIGKILL(`zsh: killed`, exit 137, 出力なし)** される(`--version`/`--help` は通るのに `--ui` サーバー起動だけ死ぬ)。`rm`(unlink)で旧 inode を切り離し(実行中プロセスは旧 inode で動き続けるので無害)、新 inode で作り直すと解消する。
   検証: `( sleep 3 | "$HOME/.local/bin/codebase-memory-mcp" --ui=true --port=976X )` が `mem.init` を出して exit 0(137 でない)。

4. **再起動**
   - 通常は VS Code の該当拡張(ChatGPT / Claude Code)の MCP サーバーを再読込 → 新 inode の新バイナリで再起動し、先に 9749 を bind した方が新UIを配信する。
   - エディタ起動の実行中インスタンスには勝手に手を触れない(kill しない)。再起動が必要な場合は方法をユーザーに確認する。

### 動作確認の目安
`http://localhost:9749/` を開き、変更が反映されていること(例: 対象UI要素の表示)を確認する。埋め込み JS はコンテンツハッシュ付きファイル名なので、通常リロードで新アセットに切り替わる。
