To install the **OCI CLI (Oracle Cloud Infrastructure Command Line Interface)** on a server, follow these steps. These instructions work for **Linux**, **macOS**, and **Windows (via WSL or Git Bash)**.

---

### **Step-by-Step Installation (Linux/macOS)**

1. **Run the install script**:
   ```bash
   bash -c "$(curl -L https://raw.githubusercontent.com/oracle/oci-cli/master/scripts/install/install.sh)"
   ```

2. **Follow the prompts**:
   - It will ask for the install location (default is usually fine).
   - It will install dependencies like Python if needed.

3. **Reload your shell**:
   ```bash
   source ~/.bashrc  # or ~/.zshrc depending on your shell
   ```

4. **Verify installation**:
   ```bash
   oci --version
   ```

---

### **For Windows (PowerShell)**

1. Open **PowerShell as Administrator**.
2. Run:
   ```powershell
   Set-ExecutionPolicy RemoteSigned -Scope CurrentUser
   iex "& { $(irm https://raw.githubusercontent.com/oracle/oci-cli/master/scripts/install/install.ps1) }"
   ```

3. After installation, restart PowerShell and verify:
   ```powershell
   oci --version
   ```

---

### **Post-Installation: Configure OCI CLI**

Run:
```bash
oci setup config
```

You’ll need:
- Tenancy OCID
- User OCID
- Compartment OCID (optional)
- Region
- API private key (it can generate one for you)

---
