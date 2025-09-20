// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

contract DocumentIntegrity {
    struct Document {
        string hash;
        string cid;
        string filename;
        uint timestamp;
    }

    mapping(string => Document) public documentsByCid;

    event DocumentAdded(string hash, string cid, string filename, uint timestamp);

    function addDocument(string memory _hash, string memory _cid, string memory _filename, uint _timestamp) public {
        require(bytes(documentsByCid[_cid].cid).length == 0, "Document already exists");
        documentsByCid[_cid] = Document(_hash, _cid, _filename, _timestamp);
        emit DocumentAdded(_hash, _cid, _filename, _timestamp);
    }

    function verifyDocument(string memory _hash, string memory _cid) public view returns (bool) {
        Document memory doc = documentsByCid[_cid];
        if (bytes(doc.cid).length == 0) {
            return false;
        }
        return keccak256(bytes(doc.hash)) == keccak256(bytes(_hash));
    }

    function getDocument(string memory _cid) public view returns (string memory hash, string memory filename, uint timestamp) {
        Document memory doc = documentsByCid[_cid];
        require(bytes(doc.cid).length > 0, "Document not found");
        return (doc.hash, doc.filename, doc.timestamp);
    }
}