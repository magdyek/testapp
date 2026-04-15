const fs = require('fs');

async function extract() {
    console.log('Parsing myapp.har...');
    const harContent = fs.readFileSync('../myapp.har', 'utf8');
    const har = JSON.parse(harContent);
    const entries = har.log.entries;
    
    const apiEndpoints = [];
    const seen = new Set();

    entries.forEach(entry => {
        const req = entry.request;
        const url = req.url;
        const method = req.method;
        const key = `${method}:${url}`;
        
        if (!seen.has(key)) {
            seen.add(key);
            
            // Clean up headers
            const headers = {};
            req.headers.forEach(h => {
                const name = h.name.toLowerCase();
                if (!['content-length', 'host', 'connection', 'cookie'].includes(name)) {
                    headers[h.name] = h.value;
                }
            });

            // Extract body if exists
            let body = null;
            if (req.postData && req.postData.text) {
                try {
                    body = JSON.parse(req.postData.text);
                } catch (e) {
                    body = req.postData.text;
                }
            }

            apiEndpoints.push({
                name: url.split('/').pop().split('?')[0] || 'index',
                url,
                method,
                headers,
                body,
                type: url.includes('/api/') ? 'API' : 'Asset'
            });
        }
    });

    // Sort: API first
    apiEndpoints.sort((a, b) => {
        if (a.type === b.type) return 0;
        return a.type === 'API' ? -1 : 1;
    });

    fs.writeFileSync('endpoints.json', JSON.stringify(apiEndpoints, null, 2));
    console.log(`Extracted ${apiEndpoints.length} unique endpoints to endpoints.json`);
}

extract();
