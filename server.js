// server.js
const express = require('express');
const cors = require('cors');
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const https = require('https');

// Paths
const runFile = path.join('.', 'tools', 'run.bat');
const outputFile = path.join('.', 'tools', 'output.txt');
const keyPath = fs.existsSync('./ssl/key.pem') ? './ssl/key.pem' : './ssl/localhost-key.pem';
const certPath = fs.existsSync('./ssl/cert.pem') ? './ssl/cert.pem' : './ssl/localhost.pem';


// Read SSL files
const sslOptions = {
  key: fs.readFileSync(keyPath),
  cert: fs.readFileSync(certPath)
};

const app = express();
app.use(cors({
  origin: 'https://cheguaimangadget.com' // allow your frontend
}));
app.use(express.json());
const port = 3000;

// Patterns to extract data
const patterns = {
  Name: /Name:\s*([^\r\n]+)/i,
  IC: /IC:\s*([^\r\n]+)/,
  Sex: /Sex:\s*([^\r\n]+)/,
  OldIC: /Old IC:\s*([0-9\-]+)/,
  DOB: /DOB:\s*([^\r\n]+)/,
  StateOfBirth: /State of birth:\s*([^\r\n]+)/,
  ValidityDate: /Validity Date:\s*([^\r\n]+)/,
  Nationality: /Nationality:\s*([^\r\n]+)/,
  Ethnicity: /Ethnic\/Race:\s*([^\r\n]+)/,
  Religion: /Religion:\s*([^\r\n]+)/,
  Address: /Address:\s*([\s\S]*?)\r?\n(?:Town|Postcode|State|Reading JPN file)/
};

function parseAddress(addressStr) {
  if (!addressStr) return {};
  addressStr = addressStr.replace(/\s+/g, ' ').trim();
  return {
    Address1: addressStr,
    // Address2: "",
    // Address3: "",
    // Town: "KUCHING",
    // Postcode: "93050",
    // State: "SARAWAK"
  };
}

function scanIC() {
  try {
    // Run MyKad reading script
    execSync(runFile);

    const data = fs.readFileSync(outputFile, 'utf8');

    // Extract Name separately
    const nameMatch = data.match(patterns.Name);
    const cleanName = nameMatch ? nameMatch[1].replace(/[^a-zA-Z\s'-]/g, '').trim() : '';

    const result = {};
    for (const key in patterns) {
      if (key === 'Name') continue; // already handled
      const match = data.match(patterns[key]);
      result[key] = match ? match[1].trim().replace(/\t+/g, " ").replace(/\r?\n/g, " ") : "";
    }

    const addr = parseAddress(result.Address);

    const userJson = {
      ReadStatus: "OK",
      CardType: "MyKad",
      IdNo: result.IC || "",
      Name: cleanName.toUpperCase(),
      Gender: (result.Sex || "").toUpperCase().startsWith('M') ? "L" : "P",
      DateOfBirth: result.DOB || "",
      PlaceOfBirth: (result.StateOfBirth || "").toUpperCase(),
      Citizenship: (result.Nationality || "").toUpperCase(),
      Ethnicity: (result.Ethnicity || "").toUpperCase(),
      Religion: (result.Religion || "").toUpperCase(),
      Address1: addr.Address1,
    //   Address2: addr.Address2,
    //   Address3: addr.Address3,
      DateOfIssue: result.ValidityDate || "",
      OldIcNo: result.OldIC || "",
      Photo: ""
    };

    // Attach photo if exists
    const photoPath = path.join('.', 'tools', 'photo.jpg');
    if (fs.existsSync(photoPath)) {
      const photoBuffer = fs.readFileSync(photoPath);
      userJson.Photo = photoBuffer.toString('base64');
    }

    return [userJson];

  } catch (err) {
    console.error(err);
    return [{ ReadStatus: "ERROR", CardType: "MyKad" }];
  }
}

app.get('/read-mykad', (req, res) => {
  const user = scanIC();
  res.json(user);
});

// Create HTTPS server
https.createServer(sslOptions, app).listen(port, () => {
  console.log(`MyKad HTTPS server running at https://localhost:${port}`);
});
