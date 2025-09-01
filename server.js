const express = require('express');
const multer = require('multer');
const csv = require('csv-parser');
const path = require('path');
const fs = require('fs');
const puppeteer = require('puppeteer');

const app = express();
const PORT = 3000;

// Configure Multer for file uploads
const upload = multer({ dest: 'uploads/' });

// Serve static files from the 'public' directory
app.use(express.static('public'));
app.use(express.json());

// Endpoint to handle CSV file upload
app.post('/upload-csv', upload.single('csvFile'), (req, res) => {
    // Check if a file was uploaded
    if (!req.file) {
        return res.status(400).send('No file uploaded.');
    }

    const filePath = path.join(__dirname, req.file.path);
    const headers = [];
    const data = [];
    let isFirstRow = true;

    fs.createReadStream(filePath)
        .pipe(csv())
        .on('data', (row) => {
            if (isFirstRow) {
                // Collect headers from the first row
                headers.push(...Object.keys(row));
                isFirstRow = false;
            }
            // Store the entire data
            data.push(row);
        })
        .on('end', () => {
            // Clean up the temporary file
            fs.unlinkSync(filePath);
            
            // Send back the column headers and the data
            res.json({ headers, data });
        })
        .on('error', (err) => {
            console.error('Error parsing CSV:', err);
            res.status(500).send('Error parsing CSV file.');
        });
});

// Endpoint to launch the Puppeteer browser
app.post('/launch-browser', async (req, res) => {
    const { url, column, data } = req.body;

    if (!url || !column || !data) {
        return res.status(400).send('Missing required parameters.');
    }

    try {
        // Launch a non-headless browser instance.
        // The user specifically requested to open a "different web browser".
        const browser = await puppeteer.launch({
            headless: false, // Set to false to see the browser window
            defaultViewport: null // Use null to maximize the browser window
        });
        
        // Loop through each row of the data
        for (const row of data) {
            const value = row[column];
            if (value) {
                const page = await browser.newPage();
                const fullUrl = url.replace('{{data}}', encodeURIComponent(value));
                console.log(`Navigating to: ${fullUrl}`);

                // Navigate to the URL
                await page.goto(fullUrl);
                
                // Wait for a few seconds before closing or navigating to the next page
                await new Promise(resolve => setTimeout(resolve, 5000));
                
                // Close the page to avoid too many tabs
                await page.close();
            }
        }

        // Close the browser after all pages are processed
        await browser.close();
        res.status(200).send('Browsing finished successfully.');
    } catch (error) {
        console.error('Error launching browser:', error);
        res.status(500).send('Failed to launch browser. Check the server console for details.');
    }
});

app.listen(PORT, () => {
    console.log(`Server is running at http://localhost:${PORT}`);
    console.log('Open a web browser and navigate to the address above to use the app.');
});
