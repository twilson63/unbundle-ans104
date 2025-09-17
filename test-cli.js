const { spawn } = require('child_process');

console.log('Testing Arweave Unbundler CLI\n');

// Test 1: Help command
console.log('Test 1: Help command');
const help = spawn('node', ['cli.js', '--help']);
help.stdout.on('data', (data) => process.stdout.write(data));
help.stderr.on('data', (data) => process.stderr.write(data));

help.on('close', () => {
  console.log('\n---\n');
  
  // Test 2: Validate command with invalid ID
  console.log('Test 2: Validate invalid ID (too short)');
  const validate = spawn('node', ['cli.js', 'validate', '12345']);
  validate.stdout.on('data', (data) => process.stdout.write(data));
  validate.stderr.on('data', (data) => process.stderr.write(data));
  
  validate.on('close', () => {
    console.log('\n---\n');
    
    // Test 3: Validate command with valid format ID
    console.log('Test 3: Validate valid format ID');
    const validId = 'abcdefghijklmnopqrstuvwxyz1234567890_-ABCDE';
    const validateValid = spawn('node', ['cli.js', 'validate', validId]);
    validateValid.stdout.on('data', (data) => process.stdout.write(data));
    validateValid.stderr.on('data', (data) => process.stderr.write(data));
    
    validateValid.on('close', () => {
      console.log('\n---\n');
      console.log('Tests completed!');
    });
  });
});