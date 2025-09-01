// This script runs on the client-side to handle user interactions
document.addEventListener('DOMContentLoaded', () => {
    const uploadButton = document.getElementById('uploadButton');
    const csvFile = document.getElementById('csvFile');
    const columnSelect = document.getElementById('columnSelect');
    const launchButton = document.getElementById('launchButton');
    const urlInput = document.getElementById('urlInput');
    const statusMessage = document.getElementById('status-message');

    // UI elements to show/hide
    const columnSelector = document.getElementById('column-selector');
    const browserAction = document.getElementById('browser-action');

    // Store the parsed CSV data
    let csvData = [];

    // Function to display a status message
    function showStatus(message, isError = false) {
        statusMessage.textContent = message;
        statusMessage.className = `status-message ${isError ? 'status-error' : 'status-success'}`;
        statusMessage.style.display = 'block';
    }

    // Handle CSV file upload
    uploadButton.addEventListener('click', async () => {
        const file = csvFile.files[0];
        if (!file) {
            showStatus('Please select a CSV file.', true);
            return;
        }

        const formData = new FormData();
        formData.append('csvFile', file);

        showStatus('Uploading and parsing file...');
        
        try {
            const response = await fetch('/upload-csv', {
                method: 'POST',
                body: formData,
            });

            if (!response.ok) {
                const errorText = await response.text();
                throw new Error(errorText || 'Failed to upload file.');
            }

            const result = await response.json();
            const { headers, data } = result;
            csvData = data; // Store the data for later use

            // Populate the dropdown with column headers
            columnSelect.innerHTML = '';
            headers.forEach(header => {
                const option = document.createElement('option');
                option.value = header;
                option.textContent = header;
                columnSelect.appendChild(option);
            });

            showStatus('File uploaded and columns loaded successfully!');
            columnSelector.style.display = 'block';
            browserAction.style.display = 'block';

        } catch (error) {
            console.error('Error:', error);
            showStatus(`Error: ${error.message}`, true);
        }
    });

    // Handle Puppeteer launch request
    launchButton.addEventListener('click', async () => {
        const url = urlInput.value.trim();
        const selectedColumn = columnSelect.value;
        
        if (!url || !selectedColumn) {
            showStatus('Please enter a URL and select a column.', true);
            return;
        }

        if (csvData.length === 0) {
            showStatus('No CSV data available. Please upload a file first.', true);
            return;
        }

        showStatus('Launching browser. This may take a moment...');
        
        try {
            const response = await fetch('/launch-browser', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ url, column: selectedColumn, data: csvData }),
            });

            if (!response.ok) {
                const errorText = await response.text();
                throw new Error(errorText || 'Failed to launch browser.');
            }

            showStatus('Browser process finished successfully!');
        } catch (error) {
            console.error('Error:', error);
            showStatus(`Error: ${error.message}`, true);
        }
    });
});
