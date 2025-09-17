#!/usr/bin/env node

const { Command } = require('commander');
const axios = require('axios');
const { Bundle } = require('@dha-team/arbundles');
const fs = require('fs').promises;
const path = require('path');

const program = new Command();

const ARWEAVE_ID_LENGTH = 43;
const ARWEAVE_BASE_URL = 'https://arweave.net/raw';
const OUTPUT_FILE = 'output.json';

function validateArweaveId(id) {
  if (!id || typeof id !== 'string') {
    throw new Error('Arweave ID must be a string');
  }
  
  if (id.length !== ARWEAVE_ID_LENGTH) {
    throw new Error(`Invalid Arweave ID length. Expected ${ARWEAVE_ID_LENGTH} characters, got ${id.length}`);
  }
  
  const validPattern = /^[a-zA-Z0-9_-]+$/;
  if (!validPattern.test(id)) {
    throw new Error('Arweave ID contains invalid characters. Only alphanumeric, underscore, and hyphen are allowed');
  }
  
  return true;
}

async function downloadBundle(arweaveId) {
  const url = `${ARWEAVE_BASE_URL}/${arweaveId}`;
  
  try {
    console.log(`Downloading bundle from: ${url}`);
    const response = await axios.get(url, {
      responseType: 'arraybuffer',
      timeout: 30000,
      maxContentLength: 100 * 1024 * 1024,
      headers: {
        'Accept': 'application/octet-stream'
      }
    });
    
    if (!response.data || response.data.length === 0) {
      throw new Error('Downloaded data is empty');
    }
    
    console.log(`Downloaded ${response.data.length} bytes`);
    return Buffer.from(response.data);
  } catch (error) {
    if (error.response) {
      const status = error.response.status;
      if (status === 404) {
        throw new Error(`Bundle not found with ID: ${arweaveId}`);
      } else if (status === 400) {
        throw new Error(`Invalid request for ID: ${arweaveId}`);
      } else if (status >= 500) {
        throw new Error(`Arweave server error (${status}). Please try again later`);
      } else {
        throw new Error(`HTTP error ${status}: ${error.response.statusText}`);
      }
    } else if (error.code === 'ECONNABORTED') {
      throw new Error('Download timeout. The bundle may be too large or the connection is slow');
    } else if (error.code === 'ENOTFOUND') {
      throw new Error('Cannot reach Arweave network. Please check your internet connection');
    } else {
      throw new Error(`Network error: ${error.message}`);
    }
  }
}

async function unbundleData(bundleBuffer) {
  try {
    console.log('Parsing bundle...');
    const bundle = new Bundle(bundleBuffer);
    
    const items = bundle.items;
    console.log(`Found ${items.length} items in bundle`);
    
    if (items.length < 2) {
      throw new Error(`Expected at least 2 items in bundle, but found ${items.length}`);
    }
    
    const extractedItems = [];
    
    for (let i = 0; i < Math.min(2, items.length); i++) {
      const item = items[i];
      console.log(`Processing item ${i + 1}/${Math.min(2, items.length)}...`);
      
      try {
        const rawData = item.rawData;
        
        let parsedData;
        try {
          const dataString = rawData.toString('utf8');
          parsedData = JSON.parse(dataString);
        } catch (parseError) {
          console.warn(`Item ${i + 1} is not valid JSON, storing as base64`);
          parsedData = {
            _type: 'binary',
            _encoding: 'base64',
            data: rawData.toString('base64')
          };
        }
        
        extractedItems.push({
          id: item.id,
          signature: item.signature,
          owner: item.owner,
          target: item.target || null,
          anchor: item.anchor || null,
          tags: item.tags || [],
          data: parsedData
        });
        
      } catch (itemError) {
        throw new Error(`Failed to process item ${i + 1}: ${itemError.message}`);
      }
    }
    
    return extractedItems;
  } catch (error) {
    if (error.message.includes('Invalid bundle')) {
      throw new Error('The downloaded data is not a valid ANS-104 bundle');
    } else if (error.message.includes('Unsupported version')) {
      throw new Error('Bundle version is not supported by the arbundles library');
    } else {
      throw new Error(`Bundle parsing error: ${error.message}`);
    }
  }
}

async function writeOutput(data, outputPath) {
  try {
    const jsonString = JSON.stringify(data, null, 2);
    await fs.writeFile(outputPath, jsonString, 'utf8');
    console.log(`Successfully wrote output to: ${outputPath}`);
  } catch (error) {
    if (error.code === 'EACCES') {
      throw new Error(`Permission denied writing to: ${outputPath}`);
    } else if (error.code === 'ENOSPC') {
      throw new Error('No space left on device');
    } else {
      throw new Error(`Failed to write output file: ${error.message}`);
    }
  }
}

async function unbundle(arweaveId, options) {
  const startTime = Date.now();
  
  try {
    console.log(`Starting unbundle process for ID: ${arweaveId}`);
    
    validateArweaveId(arweaveId);
    
    const bundleBuffer = await downloadBundle(arweaveId);
    
    const items = await unbundleData(bundleBuffer);
    
    const outputPath = path.resolve(options.output || OUTPUT_FILE);
    await writeOutput(items, outputPath);
    
    const duration = ((Date.now() - startTime) / 1000).toFixed(2);
    console.log(`\nUnbundle completed successfully in ${duration}s`);
    console.log(`Extracted ${items.length} items to: ${outputPath}`);
    
  } catch (error) {
    console.error(`\nError: ${error.message}`);
    process.exit(1);
  }
}

program
  .name('arweave-unbundler')
  .description('CLI tool to download and unbundle Arweave ANS-104 data bundles')
  .version('1.0.0')
  .argument('<arweave-id>', 'The 43-character Arweave transaction ID')
  .option('-o, --output <path>', 'Output file path', OUTPUT_FILE)
  .action(unbundle);

program
  .command('validate <arweave-id>')
  .description('Validate an Arweave ID without downloading')
  .action((arweaveId) => {
    try {
      validateArweaveId(arweaveId);
      console.log('✓ Valid Arweave ID');
    } catch (error) {
      console.error(`✗ Invalid Arweave ID: ${error.message}`);
      process.exit(1);
    }
  });

program.parse(process.argv);

if (process.argv.length < 3) {
  program.help();
}