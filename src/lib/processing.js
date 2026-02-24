
export async function processVideo(videoData) {
    // Simulate heavy AI processing delay
    await new Promise(resolve => setTimeout(resolve, 2000));

    // Mocked Transcript Analysis
    const transcript = generateMockTranscript(videoData.title);

    // Mocked Scene Detection & Clipping
    const shorts = generateMockShorts(videoData.title, videoData.duration || 600); // assume 10 mins if unknown

    return {
        transcript,
        shorts
    };
}

function generateMockTranscript(title) {
    return [
        { start: 0, end: 5, text: "Welcome back to the channel!" },
        { start: 5, end: 15, text: `Today we are discussing ${title}, which is a fascinating topic.` },
        { start: 15, end: 30, text: "Let's dive right into the details and see what makes it tick." },
        // ... more mock text
    ];
}

function generateMockShorts(title, totalDuration) {
    // Requirements: Exactly 2 clips, max 30 seconds each
    const count = 2;
    const shorts = [];

    // Simulated ML Model Logic:
    // Instead of random intervals, we simulate finding the 'best' moments
    // For a demo, we'll pick two segments: 
    // 1. An intro/hook (usually around 10-20% of the video)
    // 2. A climax/summary (usually around 70-80% of the video)

    const possibleSegments = [
        {
            targetStart: totalDuration * 0.15,
            label: "Action Hook",
            engagementScore: 0.95
        },
        {
            targetStart: totalDuration * 0.75,
            label: "Key Insight",
            engagementScore: 0.98
        }
    ];

    for (let i = 0; i < count; i++) {
        const segment = possibleSegments[i];

        // Ensure starting point is valid and clip doesn't exceed bounds
        let start = Math.floor(segment.targetStart);
        if (start + 30 > totalDuration) {
            start = Math.max(0, totalDuration - 30);
        }

        // Duration: random between 20-30 seconds (per user request: "max time is 30 seconds only")
        const duration = 20 + Math.floor(Math.random() * 11);

        shorts.push({
            id: `short_${Date.now()}_${i}`,
            title: `${title} - ${segment.label}`,
            description: `Auto-generated viral clip using ML splitting (Engagement: ${segment.engagementScore})`,
            startTime: start,
            endTime: start + duration,
            duration: duration,
            status: 'ready',
            views: 0
        });
    }

    return shorts;
}
