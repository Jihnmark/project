let currentUploadFile = null;
let currentVerifyFile = null;

document.getElementById('upload-file').addEventListener('change', async (e) => {
    currentUploadFile = e.target.files[0];
    if (currentUploadFile) {
        document.getElementById('upload-metadata').style.display = 'block';
        document.getElementById('upload-type').textContent = currentUploadFile.type || 'Unknown';
        document.getElementById('upload-size').textContent = (currentUploadFile.size / 1024).toFixed(2) + ' KB';
        document.getElementById('upload-submit').disabled = false;

        // Fetch hash, CID, and time from backend
        const meta = await fetchFileMetadata(currentUploadFile);
        if (meta.error) {
            document.getElementById('upload-hash').textContent = '-';
            document.getElementById('upload-cid').textContent = '-';
            document.getElementById('upload-time').textContent = '-';
            document.getElementById('upload-result').innerHTML = `<p style="color: red;">Error: ${meta.error}</p>`;
        } else {
            document.getElementById('upload-hash').textContent = meta.hash || '-';
            document.getElementById('upload-cid').textContent = meta.cid || '-';
            document.getElementById('upload-time').textContent = meta.timestamp ? new Date(meta.timestamp).toLocaleString() : '-';
            document.getElementById('upload-result').innerHTML = '';
        }
    } else {
        document.getElementById('upload-metadata').style.display = 'none';
    }
});

async function handleUpload() {
    if (!currentUploadFile) return;
    const formData = new FormData();
    formData.append('file', currentUploadFile);

    try {
        const response = await fetch('http://localhost:3001/upload', { method: 'POST', body: formData });
        const result = await response.json();
        if (result.error) {
            document.getElementById('upload-result').innerHTML = `<p style="color: red;">Error: ${result.error}</p>`;
        } else {
            // Show all details in the table immediately after upload
            document.getElementById('upload-hash').textContent = result.hash;
            document.getElementById('upload-cid').textContent = result.cid;
            document.getElementById('upload-time').textContent = new Date(result.timestamp).toLocaleString();
            document.getElementById('upload-result').innerHTML = '<p style="color: green;">Upload successful!</p>';
            document.getElementById('upload-metadata').style.display = 'block'; // Ensure table stays visible
            loadHistory();
        }
    } catch (error) {
        document.getElementById('upload-result').innerHTML = `<p style="color: red;">Error: ${error.message}</p>`;
    }
}

document.getElementById('verify-file').addEventListener('change', (e) => {
    currentVerifyFile = e.target.files[0];
    if (currentVerifyFile) {
        document.getElementById('verify-submit').disabled = false;
        // Placeholder hash until verify
    }
});

function handleVerifyPreview() {
    document.getElementById('verify-file').click();
}

async function handleVerify() {
    if (!currentVerifyFile) return;
    const referenceCid = document.getElementById('reference-cid').value.trim();
    const formData = new FormData();
    formData.append('file', currentVerifyFile);
    if (referenceCid) formData.append('referenceCid', referenceCid);

    try {
        const response = await fetch('http://localhost:3001/verify', { method: 'POST', body: formData });
        const result = await response.json();
        document.getElementById('verify-hash').textContent = result.computedHash;

        const icon = document.getElementById('result-icon');
        const text = document.getElementById('result-text');
        if (result.isValid) {
            icon.innerHTML = '✅';
            icon.className = 'result-icon valid';
            text.textContent = 'Valid';
            text.className = 'valid';
        } else {
            icon.innerHTML = '❌';
            icon.className = 'result-icon tampered';
            text.textContent = 'Tampered' + (result.message ? `: ${result.message}` : '');
            text.className = 'tampered';
        }
    } catch (error) {
        document.getElementById('verify-result').innerHTML = `<p style="color: red;">Error: ${error.message}</p>`;
    }
}

async function loadHistory() {
    try {
        const response = await fetch('http://localhost:3001/history');
        const logs = await response.json();
        const tbody = document.querySelector('#history-table tbody');
        tbody.innerHTML = '';
        logs.forEach(log => {
            const row = tbody.insertRow();
            row.insertCell(0).textContent = log.filename;
            row.insertCell(1).textContent = log.fileType || 'Unknown'; // Assume backend adds type
            row.insertCell(2).textContent = (log.size / 1024).toFixed(2) + ' KB';
            row.insertCell(3).textContent = log.hash;
            row.insertCell(4).textContent = log.cid;
            row.insertCell(5).textContent = new Date(log.timestamp).toLocaleString();
        });
    } catch (error) {
        console.error('History load error:', error);
    }
}
function handleUploadPreview() {
    document.getElementById('upload-file').click();
}
async function fetchFileMetadata(file) {
    const formData = new FormData();
    formData.append('file', file);
    try {
        const response = await fetch('http://localhost:3001/metadata', { method: 'POST', body: formData });
        return await response.json();
    } catch (error) {
        return { error: error.message };
    }
}
window.onload = loadHistory;