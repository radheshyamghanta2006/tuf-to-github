# TUF to GitHub

A Brave / Chrome extension. When you submit a solution on takeUforward and it is **Accepted**, it commits two files to your GitHub repo:

```
0265-count-subarrays-with-given-sum/
  README.md       the question, examples and constraints
  solution.cpp    your code (.java, .py, .js ... to match the language)
```

## Setup (one time)

### 1. Create the repo
Sign in to the GitHub account you want to use, then create a repository at <https://github.com/new> (for example `dsa-solutions`). Public or private both work, and it can be empty.

### 2. Create a token
In the same account, open <https://github.com/settings/personal-access-tokens/new>.

- **Token name:** `tuf-to-github`
- **Expiration:** your choice. When it expires, make a new one.
- **Repository access:** *Only select repositories*, then pick your DSA repo.
- **Permissions → Repository permissions → Contents:** *Read and write*.

Generate it and copy it. GitHub shows it only once. Treat it like a password.

### 3. Load the extension in Brave
1. Extract the zip to a folder you will keep, such as Documents. Brave runs the extension straight from that folder.
2. Open `brave://extensions`.
3. Turn on **Developer mode** (top right).
4. Click **Load unpacked** and choose the `tuf-github-sync` folder (the one containing `manifest.json`).

### 4. Connect it
The settings page opens on first install (later: click the extension icon → **Settings**). Enter your username, repo name and token, then **Save and test**.

### 5. Use it
Refresh any takeUforward tab that was already open, solve a problem and press **Submit**. A small message at the bottom right says when it has been pushed.

## Good to know
- Only Accepted submissions are pushed. Untick that box in Settings to push every submission.
- Submitting the same problem again in the same language updates the file; identical code makes no new commit.
- If a push fails, click the extension icon and press **Retry**.
- **Run** does not push, only **Submit**.
- Submissions made before installing are not imported. Submit them again to add them.
- Your token is stored in Brave's extension storage on this computer and is sent only to `api.github.com`.
- If takeUforward changes its website, pushing may stop until the extension is updated.
