# Architecture Overview

## Project Structure

```
unbundle-ans104/
├── cli.js              # Main CLI entry point
├── package.json        # Project configuration and dependencies
├── README.md          # Comprehensive documentation
├── QUICKSTART.md      # Quick start guide
├── ARCHITECTURE.md    # This file
├── examples.md        # Test scenarios and examples
└── output.json        # Generated output (git-ignored)
```

## Component Architecture

### 1. CLI Interface (`cli.js`)

The application follows a modular architecture with clear separation of concerns:

```
┌─────────────────────┐
│   Command Parser    │ ← Commander.js handles CLI arguments
└──────────┬──────────┘
           │
┌──────────▼──────────┐
│   Input Validator   │ ← Validates 43-char Arweave IDs
└──────────┬──────────┘
           │
┌──────────▼──────────┐
│  Network Downloader │ ← Axios fetches from Arweave
└──────────┬──────────┘
           │
┌──────────▼──────────┐
│   Bundle Parser     │ ← arbundles processes ANS-104
└──────────┬──────────┘
           │
┌──────────▼──────────┐
│   Data Extractor    │ ← Extracts 2 items, converts JSON
└──────────┬──────────┘
           │
┌──────────▼──────────┐
│   File Writer       │ ← Writes output.json
└─────────────────────┘
```

### 2. Core Functions

#### `validateArweaveId(id)`
- Validates string type and non-null
- Checks exactly 43 characters
- Validates alphanumeric + underscore + hyphen pattern
- Throws descriptive errors for each failure case

#### `downloadBundle(arweaveId)`
- Constructs URL: `https://arweave.net/raw/{id}`
- Sets 30-second timeout
- Handles various HTTP status codes
- Returns Buffer for binary data handling
- Comprehensive error handling for network issues

#### `unbundleData(bundleBuffer)`
- Creates Bundle instance from arbundles
- Validates minimum 2 items requirement
- Extracts item metadata (id, signature, owner, etc.)
- Attempts JSON parsing with base64 fallback
- Returns array of processed items

#### `writeOutput(data, outputPath)`
- Formats JSON with 2-space indentation
- Resolves absolute paths
- Handles file system errors
- Provides specific error messages

### 3. Error Handling Strategy

```
Network Errors
├── Timeout (ECONNABORTED) → "Download timeout"
├── DNS (ENOTFOUND) → "Cannot reach Arweave"
├── HTTP 404 → "Bundle not found"
├── HTTP 500+ → "Server error"
└── Other → Generic network error

Bundle Errors
├── Invalid format → "Not a valid ANS-104 bundle"
├── Unsupported version → "Version not supported"
├── < 2 items → "Expected at least 2 items"
└── Parse failure → Item-specific error

File System Errors
├── EACCES → "Permission denied"
├── ENOSPC → "No space left"
└── Other → Generic write error
```

### 4. Data Flow

1. **Input**: 43-character Arweave transaction ID
2. **Download**: HTTPS GET to Arweave gateway
3. **Parse**: ANS-104 bundle parsing via arbundles
4. **Extract**: First 2 data items from bundle
5. **Transform**: JSON parsing or base64 encoding
6. **Output**: Structured JSON file

### 5. Dependencies

- **commander**: CLI argument parsing and help generation
- **axios**: HTTP client with timeout and error handling
- **@dha-team/arbundles**: ANS-104 bundle parsing
- **Node.js built-ins**: fs, path

### 6. Design Decisions

#### Why Solution 1 (Node.js + Commander)?
- Optimal balance of simplicity and functionality
- Native integration with npm ecosystem
- Direct arbundles package usage
- Cross-platform without additional tooling

#### Why Exactly 2 Items?
- Specific requirement from PRD
- Simplifies output structure
- Predictable memory usage
- Clear error conditions

#### Why JSON Output?
- Human and machine readable
- Preserves all metadata
- Easy to process downstream
- Standard format for web APIs

### 7. Extension Points

The architecture allows easy extension for:

1. **Additional Output Formats**: Add formatters before `writeOutput()`
2. **Streaming Large Bundles**: Replace Buffer with streams
3. **Multiple Bundle Support**: Wrap main logic in batch processor
4. **Progress Reporting**: Add event emitters for download/processing
5. **Caching**: Add local cache before download
6. **Retry Logic**: Wrap network calls with exponential backoff

### 8. Security Considerations

- Input validation prevents injection
- No eval() or dynamic code execution
- HTTPS only for network requests
- Path traversal protection via path.resolve()
- No sensitive data logging
- Timeout prevents DoS from large downloads

### 9. Performance Characteristics

- Memory: O(bundle_size) - entire bundle in memory
- Network: Single HTTP request, 30s timeout
- Disk I/O: Single write operation
- CPU: Minimal - JSON parsing main cost
- Typical execution: 1-5 seconds for normal bundles