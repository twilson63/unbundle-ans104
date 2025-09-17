# Arweave Unbundler CLI - Quick Start Guide

## 🚀 Installation (< 1 minute)

```bash
# Clone and install
git clone <repository-url>
cd unbundle-ans104
npm install
npm link
```

## 🎯 Basic Usage

### Unbundle an Arweave Transaction
```bash
arweave-unbundler YOUR_43_CHARACTER_ARWEAVE_ID_HERE
```

### Validate an ID First
```bash
arweave-unbundler validate YOUR_43_CHARACTER_ARWEAVE_ID_HERE
```

### Custom Output Location
```bash
arweave-unbundler YOUR_43_CHARACTER_ARWEAVE_ID_HERE --output mydata.json
```

## 📊 What You Get

After running the command, you'll get an `output.json` file containing:

```json
[
  {
    "id": "data-item-id",
    "data": { /* Your JSON data */ }
  },
  {
    "id": "second-item-id", 
    "data": { /* Your JSON data */ }
  }
]
```

## 🔧 Common Commands

```bash
# Get help
arweave-unbundler --help

# Check version
arweave-unbundler --version

# Run validation examples
npm run example:validate
npm run example:invalid
```

## ⚠️ Requirements

- Valid 43-character Arweave transaction ID
- Bundle must contain at least 2 data items
- Internet connection to reach Arweave network

## 🆘 Troubleshooting

**"Invalid Arweave ID length"**
→ Make sure your ID is exactly 43 characters

**"Bundle not found"**
→ Verify the ID exists on Arweave and contains a bundle

**"Expected at least 2 items"**
→ This tool requires bundles with 2+ data items

## 🎉 That's It!

You're ready to unbundle Arweave data. For more details, check the [full README](README.md).