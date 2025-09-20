const express = require('express');
const multer = require('multer');
const crypto = require('crypto');
const { create } = require('ipfs-http-client');
const { ethers } = require('ethers');
const fs = require('fs');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config();

const app = express();
const upload = multer({ storage: multer.memoryStorage() });
const ipfs = create({ url: process.env.IPFS_API_URL || 'http://localhost:5001/api/v0' });

// Basic CORS to allow frontend requests from any local port
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }
  next();
});

const provider = new ethers.JsonRpcProvider('http://127.0.0.1:8545');
const wallet = new ethers.Wallet(process.env.PRIVATE_KEY, provider);
const contractAddress = process.env.CONTRACT_ADDRESS;
const contractABI = [
  // ABI from compiled contract; paste the full ABI here or load from artifacts
  "function addDocument(string _hash, string _cid, string _filename, uint _timestamp) public",
  "function verifyDocument(string _hash, string _cid) public view returns (bool)",
  "function getDocument(string _cid) public view returns (string hash, string filename, uint timestamp)"
];
const contract = new ethers.Contract(contractAddress, contractABI, wallet);

const logsPath = path.join(__dirname, 'logs.json');
if (!fs.existsSync(logsPath)) fs.writeFileSync(logsPath, '[]');

app.use(express.json());
app.use(express.static(path.join(__dirname, '../frontend'))); // Serve frontend if desired

app.post('/upload', upload.single('file'), async (req, res) => {
  try {
    const file = req.file;
    if (!file) return res.status(400).json({ error: 'No file uploaded' });

    const hash = crypto.createHash('sha256').update(file.buffer).digest('hex');
    const ipfsResult = await ipfs.add(file.buffer);
    const cid = ipfsResult.cid.toString();
    const timestamp = Date.now();
    const filename = file.originalname;
    const size = file.size;
    const fileType = file.mimetype;

    // Store in blockchain
    const tx = await contract.addDocument(hash, cid, filename, timestamp);
    await tx.wait();

    // Store in logs.json
    const logs = JSON.parse(fs.readFileSync(logsPath, 'utf8'));
    logs.push({ filename, hash, cid, size, timestamp, fileType });
    fs.writeFileSync(logsPath, JSON.stringify(logs, null, 2));

    res.json({ filename, hash, cid, size, timestamp, fileType });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
app.post('/metadata', upload.single('file'), async (req, res) => {
  try {
    const file = req.file;
    if (!file) return res.status(400).json({ error: 'No file uploaded' });

    const hash = crypto.createHash('sha256').update(file.buffer).digest('hex');
    const ipfsResult = await ipfs.add(file.buffer);
    const cid = ipfsResult.cid.toString();
    const timestamp = Date.now();
    const filename = file.originalname;
    const size = file.size;
    const fileType = file.mimetype;

    res.json({ filename, hash, cid, size, timestamp, fileType });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
app.post('/verify', upload.single('file'), async (req, res) => {
  try {
    const file = req.file;
    if (!file) return res.status(400).json({ error: 'No file uploaded' });

    const computedHash = crypto.createHash('sha256').update(file.buffer).digest('hex');
    const referenceCid = req.body.referenceCid;

    let isValid = false;
    let message = '';

    if (!referenceCid) {
      // Auto-verify: compute CID and check blockchain
      const ipfsResult = await ipfs.add(file.buffer);
      const computedCid = ipfsResult.cid.toString();
      isValid = await contract.verifyDocument(computedHash, computedCid);
      message = isValid ? 'VALID (auto-matched)' : 'No match found automatically. Provide reference CID for comparison.';
    } else {
      // Reference verify: compare computed hash to stored hash for reference CID
      try {
        const [storedHash] = await contract.getDocument(referenceCid);
        isValid = storedHash === computedHash;
        message = isValid ? 'VALID (matches reference)' : 'INVALID (does not match reference - possibly tampered)';
      } catch {
        message = 'INVALID (reference CID not found)';
      }
    }

    res.json({ isValid, message, computedHash });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/history', (req, res) => {
  try {
    const logs = JSON.parse(fs.readFileSync(logsPath, 'utf8'));
    res.json(logs);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));