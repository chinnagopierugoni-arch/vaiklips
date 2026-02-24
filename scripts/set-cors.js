const { Storage } = require('@google-cloud/storage');
const path = require('path');

// Replace this with your bucket name
// const bucketName = 'autoshorts-c5df3.firebasestorage.app'; // This line is removed as per the new logic
// This script expects you to have your Firebase service account key
// Download it from Firebase Console -> Project Settings -> Service Accounts -> Generate new private key
const keyFilePath = path.join(__dirname, '..', 'service-account-key.json');

async function setCors() {
    const storage = new Storage({
        keyFilename: keyFilePath,
        projectId: 'autoshorts-c5df3'
    });

    // Try the most likely bucket names
    const bucketNames = [
        'autoshorts-c5df3.firebasestorage.app',
        'autoshorts-c5df3.appspot.com',
        'autoshorts-c5df3'
    ];

    const corsConfiguration = [
        {
            origin: ['*'],
            method: ['GET', 'POST', 'PUT', 'DELETE', 'HEAD'],
            responseHeader: ['Content-Type', 'x-goog-resumable'],
            maxAgeSeconds: 3600,
        },
    ];

    console.log('Attempting to set CORS on project: autoshorts-c5df3');

    for (const name of bucketNames) {
        try {
            console.log(`Trying bucket: ${name}...`);
            await storage.bucket(name).setCorsConfiguration(corsConfiguration);
            console.log(`\n✅ SUCCESS: CORS configured for ${name}`);
            return;
        } catch (error) {
            if (error.code === 'ENOENT') {
                console.log(`❌ Failed for ${name}: service-account-key.json not found!`);
                // If key file is not found, no point in trying other buckets.
                console.error('\n--- FINAL ERROR ---');
                console.error('Error: service-account-key.json not found!');
                console.error('Please ensure your service account key is in the correct path.');
                return;
            }
            console.log(`❌ Failed for ${name}: ${error.message}`);
        }
    }

    console.error('\n--- FINAL ERROR ---');
    console.error('Could not find or access your bucket automatically.');
    console.error('Please move to "Option B" in the walkthrough (Google Cloud Shell) for a 100% guaranteed fix.');
}

setCors();
