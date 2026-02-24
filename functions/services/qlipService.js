
const axios = require('axios');

class QlipService {
    constructor(apiKey) {
        this.apiKey = apiKey;
        this.baseUrl = 'https://api.qlip.ai/v1'; // Hypothetical based on standard patterns
    }

    async submitVideo(videoUrl) {
        try {
            const response = await axios.post(`${this.baseUrl}/videos`, {
                video_url: videoUrl,
            }, {
                headers: { 'X-API-Key': this.apiKey }
            });
            return response.data.video_id;
        } catch (error) {
            console.error("Qlip submit failed:", error);
            throw error;
        }
    }

    async getClips(videoId) {
        try {
            const response = await axios.get(`${this.baseUrl}/videos/${videoId}/clips`, {
                headers: { 'X-API-Key': this.apiKey }
            });
            return response.data;
        } catch (error) {
            console.error("Qlip clips retrieval failed:", error);
            throw error;
        }
    }
}

module.exports = QlipService;
