const functions = require("firebase-functions");
const admin = require("firebase-admin");
const OpusClipService = require("./services/opusclipService");
const QlipService = require("./services/qlipService");

admin.initializeApp();
const db = admin.firestore();

const opusClip = new OpusClipService(process.env.OPUSCLIP_API_KEY);
const qlip = new QlipService(process.env.QLIP_API_KEY);

exports.processVideoOnCreated = functions.firestore
    .document("videos/{videoId}")
    .onWrite(async (change, context) => {
        const videoData = change.after.data();
        if (!videoData || videoData.status !== "uploaded") return;

        const { videoId } = context.params;
        const videoUrl = videoData.fileUrl || videoData.originalUrl;

        try {
            console.log(`Starting processing for video: ${videoId}`);

            // Update status to processing
            await db.collection("videos").doc(videoId).update({
                status: "processing",
                processingStartedAt: admin.firestore.FieldValue.serverTimestamp()
            });

            // For MVP, we use OpusClip primary, Qlip secondary
            let externalId;
            try {
                externalId = await opusClip.submitVideo(videoUrl);
                await db.collection("videos").doc(videoId).update({
                    externalProvider: "opusclip",
                    externalId: externalId
                });
            } catch (err) {
                console.warn("OpusClip failed, falling back to Qlip");
                externalId = await qlip.submitVideo(videoUrl);
                await db.collection("videos").doc(videoId).update({
                    externalProvider: "qlip",
                    externalId: externalId
                });
            }

            // Start polling (In a real production app, use a scheduled function or task queue)
            // For MVP demo purposes, we do a limited poll here
            return pollForResults(videoId, externalId, videoData.userId);

        } catch (error) {
            console.error("Processing orchestration failed:", error);
            return db.collection("videos").doc(videoId).update({
                status: "failed",
                error: error.message
            });
        }
    });

async function pollForResults(videoId, externalId, userId) {
    const videoRef = db.collection("videos").doc(videoId);
    let attempts = 0;
    const maxAttempts = 12; // 1 hour if polling every 5 mins (demo: shorter intervals)

    const interval = setInterval(async () => {
        attempts++;
        const videoDoc = await videoRef.get();
        const { externalProvider } = videoDoc.data();

        try {
            let result;
            if (externalProvider === "opusclip") {
                result = await opusClip.getStatus(externalId);
            } else {
                result = await qlip.getClips(externalId);
            }

            if (result.status === "completed" || result.clips) {
                clearInterval(interval);

                const clips = result.clips.map(clip => ({
                    clipId: `clip_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
                    videoId,
                    userId,
                    clipUrl: clip.url,
                    duration: clip.duration,
                    thumbnail: clip.thumbnail,
                    title: clip.title || "Generated Short",
                    status: "ready",
                    createdAt: admin.firestore.FieldValue.serverTimestamp()
                }));

                // Batch update
                const batch = db.batch();
                batch.update(videoRef, {
                    status: "completed",
                    completedAt: admin.firestore.FieldValue.serverTimestamp()
                });

                clips.forEach(clip => {
                    const clipRef = db.collection("clips").doc(clip.clipId);
                    batch.set(clipRef, clip);
                });

                await batch.commit();
                console.log(`Processing completed for ${videoId}`);
            }

            if (attempts >= maxAttempts) {
                clearInterval(interval);
                await videoRef.update({ status: "failed", error: "Polling timed out" });
            }

        } catch (err) {
            console.error("Polling error:", err);
        }
    }, 30000); // Poll every 30 seconds for demo
}
