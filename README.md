# Rizky Fauzi Ilmi — Terminal Portfolio

An interactive terminal-style portfolio built with React, TypeScript, and Vite. Commands render text or components, themes switch at runtime, and reboot/shutdown add a bit of personality.

## Getting started

Requires Node.js 22 and pnpm 12.

```bash
pnpm install
pnpm dev
```

Open the URL printed by Vite. Production output goes to `dist/`. `pnpm install` also configures the pre-commit hook; commits must pass format, lint, test, and build.

## Scripts

| Script                              | Description                             |
| ----------------------------------- | --------------------------------------- |
| `pnpm dev`                          | Start the Vite dev server               |
| `pnpm build`                        | Type-check and build to `dist/`         |
| `pnpm preview`                      | Preview the production build            |
| `pnpm format` / `pnpm format:check` | Format / check formatting with Prettier |
| `pnpm lint`                         | Run Oxlint                              |
| `pnpm test` / `pnpm test:watch`     | Run Vitest once / in watch mode         |

## Commands

| Command                         | Description                                        |
| ------------------------------- | -------------------------------------------------- |
| `about`                         | Show the avatar, role, and bio                     |
| `cat [-n] FILE...`              | Print file contents (`-n` numbers lines)           |
| `cd [path]`                     | Change directory (prompt follows the path)         |
| `clear`                         | Clear the screen (history survives)                |
| `contact`                       | Browse contact channels in an interactive TUI      |
| `cv` / `resume`                 | View the CV PDF, or use `--download`               |
| `echo [text...]`                | Print text; `>`/`>>` writes to a file              |
| `fastfetch`                     | Alias for `neofetch`                               |
| `help`                          | List public commands and tips                      |
| `hobby`                         | Browse my reading list and drawing notes in a TUI  |
| `ls [-a] [path...]`             | List the imitation filesystem (`-a` shows hidden)  |
| `mkdir [-p] DIRECTORY...`       | Create directories (`-p` creates parents)          |
| `neofetch`                      | Show system and portfolio info                     |
| `projects`                      | Browse projects in an interactive TUI              |
| `reboot`                        | Reload the page                                    |
| `rm [-r\|-R\|-f] FILE...`       | Remove files or directories (`-r` for directories) |
| `shutdown <now\|+N\|HH:MM\|-c>` | Close now, schedule (`+5`, `23:30`), or cancel     |
| `sudo`                          | Try superuser access (joke response)               |
| `theme <dark\|light\|system>`   | Switch the color theme                             |
| `touch FILE...`                 | Create empty files                                 |
| `whoami`                        | Print the current user                             |

## Shortcuts

- `Tab` completes commands, flags, argument values, and paths for `cat`/`cd`/`ls`/`mkdir`/`rm`/`touch`; press again to cycle matches, `Shift+Tab` to go back.
- `Enter` accepts a highlighted match; press again to run it. `Escape` cancels it.
- `Ctrl+?` (or `Ctrl+/`) opens help. `Ctrl+C` aborts the current line with `^C` and opens a new prompt; the command is not run or saved to history. `↑`/`↓` browse history; type a prefix then `↑` to filter it.
- In the `projects` and `contact` TUIs: `↑`/`↓` or `j`/`k` move, `Enter` opens detail. In detail, `←`/`→` or `h`/`l` switch actions and `Enter` activates them (copy value with a success toast, or open link). The `hobby` TUI uses `↑`/`↓` or `j`/`k` to move between books under the Reading separator, and `Enter` opens the selected book's detail; the Digital Drawing group is a note, not an entry. Book detail has `copy URL` and `open Goodreads` actions, navigated with `←`/`→` or `h`/`l`; drawing detail is view-only. In all three, `Esc`/`q` goes back, and `q` in the list or `Ctrl+C` anywhere exits. Header buttons go back: detail → list, list → terminal.
- The `cv`/`resume` TUI shows the PDF with a last-updated date: `←`/`→` or `h`/`l` select a button and `Enter` activates it, `F` toggles fullscreen, `D` downloads, `Esc`/`q` returns, and `Ctrl+C` exits. Downloads report progress in a toast; `cv --download` starts one immediately.

## Stack

React 19 · TypeScript · Vite 8 · Tailwind CSS 4 · shadcn/Base UI · Vitest · Oxlint · Prettier
