# Foundation 1: computer and command line

**Level:** Absolute beginner · **Cost:** Free, on your own computer

[Course home](README.md) · Next: [Foundation 2: networks and cloud from zero](00-2-foundations-networks-and-cloud.md)

> **Before you start.** You need only a computer with internet access. No knowledge of Linux, cloud or programming is expected. If you use the command line every day, do the skill check at the end. With 80% or more, go to [Foundation 2](00-2-foundations-networks-and-cloud.md).

## Learning objectives

After this module you can:

- Explain what a server, an operating system and a program are
- Open a Linux command line on Windows, macOS or Linux
- Move between folders, and create, read, change and delete files
- Read a command that you have never seen before
- Use variables, pipes and exit codes

## Time plan

**Total time.** First round: **3 h** in 3 sessions

| Part | Time | Round | Session |
|---|---|---|---|
| Start from zero | 15 min | First | 1 |
| F1.1 Prepare your computer | 30 min | First | 1 |
| F1.2 How to read a command | 15 min | First | 1 |
| F1.3 Folders and paths | 15 min | First | 1 |
| Lab F1A: Files and folders | 30 min | First | 2 |
| Lab F1B: Variables, pipes and exit codes | 30 min | First | 2 |
| F1.4 Users, permissions and sudo | 10 min | First | 2 |
| F1.5 Text files, JSON and YAML | 15 min | First | 2 |
| Common problems | 5 min | First | 2 |
| Key points to remember | 5 min | First | 3 |
| Skill check | 10 min | First | 3 |

The times are estimates for a first try. [How to use them](README.md#how-much-time-you-need).

## Start from zero

*Time: about 15 min*

### The problem

Terraform is a program without windows and buttons. You type a command, and it answers with text. Many people stop here because the black window looks difficult. It is not difficult. It is only new.

### The ideas

| Word | What it is | Comparison |
|---|---|---|
| **Hardware** | The machine you can touch: processor, memory, disk | A kitchen |
| **CPU** | The part that calculates | The cook |
| **Memory (RAM)** | Fast, short-term storage. Empty after a restart | The work table |
| **Disk** | Slow, long-term storage | The cupboard |
| **Operating system** | The program that controls the hardware: Windows, macOS, Linux | The kitchen manager |
| **Program** | Instructions stored on disk | A recipe in a book |
| **Process** | A program that is running now | The recipe while somebody cooks it |
| **Server** | A computer that does work for other computers | A restaurant kitchen: it cooks for guests |
| **Client** | A computer or program that asks a server | The guest |
| **Terminal** | The window where you type commands | The counter where you order |
| **Shell** | The program in that window that understands commands. We use **Bash** | The waiter who takes the order |

### Why do professionals type?

- A command can be **saved, sent and repeated**. A mouse click cannot.
- Most servers run Linux and have no screen.
- Tools such as Terraform, Git and the cloud command lines work in the same way everywhere.

## F1.1 Prepare your computer

*Time: about 30 min*

All commands of this course are written for **Bash on Linux**. Choose your system.

### Windows 10 or 11: WSL

WSL means *Windows Subsystem for Linux*. It is a real Linux inside Windows. It is free and comes from Microsoft.

1. Click Start, type `powershell`, right-click *Windows PowerShell*, and choose *Run as administrator*.
2. Type this, and press Enter:

```powershell
wsl --install -d Ubuntu
```

3. Restart the computer when Windows asks.
4. Open *Ubuntu* from the Start menu. It asks for a new user name and a password. While you type the password, **you see nothing**. That is normal.

From now on, "open a terminal" means: open *Ubuntu*.

### macOS

Press Command and Space, type `terminal`, and press Enter. The Mac uses a shell called `zsh`. Type `bash` and Enter first, so that all course commands behave the same.

### Linux

Open the program *Terminal*. You are ready.

### Test it

```bash
echo "Hello, Terraform"
uname
```

**What each line does**

- `echo "Hello, Terraform"`: prints the text. It proves that the shell answers.
- `uname`: prints the name of the operating system. `Linux` on Linux and WSL, `Darwin` on a Mac.

## F1.2 How to read a command

*Time: about 15 min*

Every command has the same parts:

```text
ls -l /etc
```

| Part | Name | Meaning |
|---|---|---|
| `ls` | Command | The program: *list* |
| `-l` | Option (or flag) | How: *long* format with details |
| `/etc` | Argument | On what: this folder |

Short options have one dash (`-l`), and long options have two (`--help`). Terraform is special: its options have **one** dash, even when they are long, such as `-auto-approve`.

**The prompt.** The shell shows something like `anna@laptop:~$` when it waits for you. You type only what comes after the `$`.

**Help is built in.** Try `ls --help` or `man ls`. Leave the `man` page with the key `q`.

### Four keys that save hours

| Key | What it does |
|---|---|
| Tab | Completes a file name or command |
| Arrow up | Brings back the last command |
| Ctrl + C | Stops the running command |
| Ctrl + R | Searches your old commands |

Copy and paste in Ubuntu on Windows: select text to copy, and right-click to paste.

## F1.3 Folders and paths

*Time: about 15 min*

Linux has one tree of folders. It begins at `/`, the **root**. A **path** is the way to a file.

```mermaid
flowchart TD
  R["/ (root)"] --> H["home"]
  R --> E["etc<br/>settings"]
  R --> T["tmp<br/>temporary files"]
  H --> A["anna<br/>your home: ~"]
  A --> C["tf-course"]
  C --> L1["lab-1a"]
  C --> L2["lab-1b"]
```

**How to read it**

1. Everything hangs on `/`. There is no `C:` drive.
2. Your own place is `/home/anna`. The short form is `~`.
3. The course uses one folder, `~/tf-course`, and one folder inside it for each lab.

| Way to write a path | Meaning |
|---|---|
| `/home/anna/tf-course` | **Absolute**: from the root. Works from everywhere |
| `tf-course/lab-1a` | **Relative**: from where you are now |
| `.` | This folder |
| `..` | The folder above |
| `~` | Your home folder |

Terraform always works on **the folder where you are**. If something strange happens, your first question is: *where am I?* The answer is `pwd`.

## Lab F1A: Files and folders

> **Time:** about 30 min
>
> **What we do:** You create folders and files, look at them, copy, move and delete them.
>
> **Why:** Every Terraform project is a folder with text files.
>
> **How:** With about ten small commands that you will use every day.
>
> **You are done when:** You can explain each command without looking at the list.

```bash
mkdir -p ~/tf-course/lab-f1a
cd ~/tf-course/lab-f1a
pwd
echo "first line" > notes.txt
echo "second line" >> notes.txt
cat notes.txt
cp notes.txt copy.txt
mv copy.txt old-notes.txt
ls -la
rm old-notes.txt
ls
```

You should see, among other lines:

```text
/tf-course/lab-f1a
first line
second line
notes.txt
```

**What each line does**

- `mkdir -p ~/tf-course/lab-f1a`: makes the folder. `-p` also makes the folders above it, and does not complain if they exist.
- `cd ~/tf-course/lab-f1a`: goes into it. *cd* means change directory.
- `pwd`: prints where you are.
- `echo "first line" > notes.txt`: writes the text into a file. **`>` deletes the old content.**
- `echo "second line" >> notes.txt`: adds to the end. `>>` keeps the old content.
- `cat notes.txt`: prints the file.
- `cp`, `mv`: copies, and moves or renames.
- `ls -la`: lists all files with details. Names that begin with a dot are hidden, and `-a` shows them. Terraform uses hidden files, so remember this.
- `rm old-notes.txt`: deletes the file. There is **no recycle bin**.

> **Be careful with `rm -rf folder`.** It deletes a folder with all its content and asks nothing. Look with `ls` first.

### Write a file with an editor

For longer files you need an editor. In the terminal, `nano` is the easiest:

```bash
# fragment: opens an editor, so type it yourself
nano notes.txt
```

Save with Ctrl + O and Enter. Leave with Ctrl + X. In [Module 0](00-setup-tools-accounts-and-cost.md) you install Visual Studio Code, which is more comfortable.

### Write a file with a "here document"

You will often see this form. It creates a file from the lines between the two words `EOF`:

```bash
cat > hello.txt <<'EOF'
line one
line two
EOF
cat hello.txt
```

**What each line does**

- `cat > hello.txt <<'EOF'`: takes everything until the line `EOF`, and writes it into `hello.txt`.
- `cat hello.txt`: shows the result.

## Lab F1B: Variables, pipes and exit codes

> **Time:** about 30 min
>
> **What we do:** You store a value in a variable, connect commands, and check if a command succeeded.
>
> **Why:** Terraform reads environment variables, and pipelines decide with exit codes.
>
> **How:** With `export`, `|`, `grep` and `$?`.
>
> **You are done when:** You can say what `0` and `1` mean after a command.

```bash
mkdir -p ~/tf-course/lab-f1b && cd ~/tf-course/lab-f1b
COLOUR=blue
echo "My colour is $COLOUR"
export TEAM=platform
bash -c 'echo "The team is $TEAM, the colour is [$COLOUR]"'
printf 'web-1 running\nweb-2 stopped\ndb-1 running\n' > servers.txt
grep running servers.txt
grep running servers.txt | wc -l
grep running servers.txt; echo "exit code: $?"
grep broken servers.txt; echo "exit code: $?"
grep broken servers.txt || echo "nothing is broken"
```

You should see:

```text
My colour is blue
The team is platform, the colour is []
web-1 running
db-1 running
exit code: 0
exit code: 1
nothing is broken
```

**What each line does**

- `COLOUR=blue`: stores a value. No spaces around `=`.
- `echo "My colour is $COLOUR"`: `$` reads the value.
- `export TEAM=platform`: an **environment variable**. Programs that you start can read it too.
- `bash -c '...'`: starts a second shell. It knows `TEAM`, because it was exported. It does not know `COLOUR`.
- `printf '...' > servers.txt`: writes three lines. `\n` means a new line.
- `grep running servers.txt`: shows only the lines with this word.
- `... | wc -l`: the **pipe** `|` gives the output of the left command to the right one. `wc -l` counts lines.
- `echo "exit code: $?"`: every command ends with a number. `0` means success, and any other number means a problem.
- `||`: run the right side only if the left side **failed**. Its brother `&&` runs the right side only if the left side **succeeded**.

**Quotes matter.** In double quotes `"..."`, `$NAME` is replaced. In single quotes `'...'`, everything stays as it is.

**Close the terminal, and variables are gone.** To keep one, write the `export` line into the file `~/.bashrc`.

## F1.4 Users, permissions and sudo

*Time: about 10 min*

Linux knows who you are, and what you may do.

| Term | Meaning |
|---|---|
| **root** | The administrator. May do everything |
| **sudo** | Run one command as root: `sudo apt-get update`. It asks for *your* password |
| **Permissions** | Each file says who may read (`r`), write (`w`) and execute (`x`) it |

`-rw-------` in front of a file means: only the owner can read and write. Private keys need this. You set it with `chmod 600 file`. A program needs the `x`: `chmod +x script.sh`.

**Packages.** Linux installs software from trusted lists: `sudo apt-get install NAME` on Ubuntu, `sudo dnf install NAME` on Oracle Linux, `brew install NAME` on a Mac.

## F1.5 Text files, JSON and YAML

*Time: about 15 min*

Tools exchange data as text. You will meet three formats:

| Format | Looks like | Where you see it |
|---|---|---|
| **HCL** | `name = "web"` | Terraform files. [Module 2](02-hcl-language-and-types.md) teaches it |
| **JSON** | `{"name": "web", "ports": [80, 443]}` | Cloud APIs, and `terraform output -json` |
| **YAML** | `name: web` | Pipelines and Kubernetes |

In JSON, `{ }` holds pairs of name and value, and `[ ]` holds a list. In YAML, **spaces at the start of the line** show what belongs together. Never use the Tab key in YAML.

`jq` is a small program that reads JSON. You install it in Module 0:

```bash
# fragment: works after Module 0
echo '{"name":"web","ports":[80,443]}' | jq -r '.ports[0]'
```

It prints `80`: the first entry of the list `ports`. Counting starts at **0**, as in Terraform.

## Common problems

*Time: about 5 min*

| You see | Reason | Fix |
|---|---|---|
| `command not found` | Typing mistake, or not installed | Check the name. Install the program |
| `No such file or directory` | You are in another folder | `pwd`, then `ls` |
| `Permission denied` | You may not do this | Is it your file? Do you need `chmod +x` or `sudo`? |
| The prompt is `>` and nothing happens | A quote is not closed | Ctrl + C, and type again |
| Windows line ends: `$'\r': command not found` | The file was saved by a Windows editor | `sed -i 's/\r$//' file` |

## Key points to remember

*Time: about 5 min*

- A command is: program, options, arguments.
- `pwd` tells where you are. Terraform works on the current folder.
- `>` replaces a file, and `>>` adds to it.
- `export` makes a variable visible for other programs.
- Exit code `0` is success.
- `rm` has no recycle bin.

## Skill check

*Time: about 10 min*

1. What is the difference between a program and a process?
2. You are in `/home/anna/tf-course`. Where do you go with `cd ..`?
3. What is the difference between `>` and `>>`?
4. You set `REGION=x` and a program does not see it. Why?
5. What does the exit code `1` tell you?
6. Which command shows hidden files?
7. What does `make && echo done` do when `make` fails?
8. What is a relative path?

<details>
<summary>Answers</summary>

1. A program is stored on disk. A process is a program that is running.
2. To `/home/anna`, the folder above.
3. `>` replaces the content of the file. `>>` adds to the end.
4. It was not exported. Use `export REGION=x`.
5. The command did not succeed. Any number except 0 means this.
6. `ls -a`.
7. It prints nothing more, because `&&` needs success on the left side.
8. A path that begins at the current folder, and not at `/`.

</details>

## References

- [Install WSL (Microsoft)](https://learn.microsoft.com/en-us/windows/wsl/install)
- [GNU Bash manual](https://www.gnu.org/software/bash/manual/)
- [The Linux command line for beginners (Ubuntu)](https://ubuntu.com/tutorials/command-line-for-beginners)
