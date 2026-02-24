"use client";

import { motion, AnimatePresence } from "framer-motion";
import { X } from "lucide-react";
import { useRef, useEffect } from "react";

export default function VideoPlayerModal({ video, isOpen, onClose }) {
    const videoRef = useRef(null);

    // YouTube URL Parsing & Param Handling
    const getYoutubeId = (url) => {
        if (!url) return null;
        const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
        const match = url.match(regExp);
        if (match && match[2].length === 11) return match[2];
        if (url.length === 11 && !url.includes("/") && !url.includes(".")) return url;
        return null;
    };

    const isYoutube = video?.type === "youtube" || video?.inputType === "youtube" || (video?.originalUrl && video.originalUrl.includes("youtube.com"));
    const youtubeId = video ? getYoutubeId(video.originalUrl) : null;

    // Segment Logic for YouTube
    const youtubeSrc = (isYoutube && youtubeId) ? `https://www.youtube.com/embed/${youtubeId}?autoplay=1${video.startTime ? `&start=${Math.floor(video.startTime)}` : ""}${video.endTime ? `&end=${Math.floor(video.endTime)}` : ""}` : "";

    // Determine the actual video source to play
    // 1. If it's a short with a clipUrl, play that directly
    // 2. If it's a YouTube video, use the embed URL
    // 3. If it's an upload, use the fileUrl (full video) and rely on segment logic if startTime exists
    // 4. Default to originalUrl or placeholder
    const videoSrc = isYoutube ? youtubeSrc : (video?.clipUrl || video?.videoSrc || video?.fileUrl || video?.originalUrl);

    // Check if we are playing the 'full' video and need segment logic
    const isPlayingFullVideo = !isYoutube && !video?.clipUrl && (video?.fileUrl || video?.originalUrl) === videoSrc;

    // Segment Logic for HTML5 Video
    useEffect(() => {
        const videoElement = videoRef.current;
        if (!videoElement || isYoutube || !video || !isPlayingFullVideo) return;

        const handleLoadedMetadata = () => {
            if (video.startTime) {
                videoElement.currentTime = video.startTime;
            }
        };

        const handleTimeUpdate = () => {
            if (video.endTime && videoElement.currentTime >= video.endTime) {
                videoElement.pause();
                videoElement.currentTime = video.startTime || 0; // Loop back to start of segment
                videoElement.play();
            }
        };

        videoElement.addEventListener('loadedmetadata', handleLoadedMetadata);
        videoElement.addEventListener('timeupdate', handleTimeUpdate);

        // Force set time if already loaded
        if (videoElement.readyState >= 1 && video.startTime) {
            videoElement.currentTime = video.startTime;
        }

        return () => {
            videoElement.removeEventListener('loadedmetadata', handleLoadedMetadata);
            videoElement.removeEventListener('timeupdate', handleTimeUpdate);
        };
    }, [video, isYoutube]);

    if (!isOpen || !video) return null;

    return (
        <AnimatePresence>
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4"
                onClick={onClose}
            >
                <button
                    onClick={onClose}
                    className="absolute top-6 right-6 z-50 p-3 bg-black/50 hover:bg-white/10 rounded-full text-white transition-colors backdrop-blur-md"
                >
                    <X className="w-6 h-6" />
                </button>
                <motion.div
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.9, opacity: 0 }}
                    className="relative w-full max-w-lg aspect-[9/16] bg-black rounded-2xl overflow-hidden shadow-2xl border border-white/10"
                    onClick={(e) => e.stopPropagation()}
                >

                    {isYoutube ? (
                        youtubeId ? (
                            <iframe
                                src={videoSrc}
                                title={video?.title || "Video"}
                                className="w-full h-full"
                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                allowFullScreen
                            />
                        ) : (
                            <div className="w-full h-full flex items-center justify-center text-gray-500">
                                Invalid YouTube URL
                            </div>
                        )
                    ) : (
                        <video
                            ref={videoRef}
                            src={videoSrc}
                            className="w-full h-full object-cover"
                            controls
                            autoPlay
                            muted
                            loop
                            playsInline
                            crossOrigin="anonymous"
                            onError={(e) => {
                                const error = e.target.error;
                                console.error("Video loading error details:", {
                                    code: error?.code,
                                    message: error?.message,
                                    src: videoSrc,
                                    readyState: e.target.readyState,
                                    networkState: e.target.networkState
                                });
                            }}
                        />
                    )}

                    <div className="absolute bottom-0 inset-x-0 p-6 bg-gradient-to-t from-black/90 to-transparent pointer-events-none">
                        <h3 className="text-white font-bold text-lg truncate">{video.title}</h3>
                        <p className="text-gray-300 text-sm">AI Generated Short • {video.duration}s</p>
                    </div>
                </motion.div>
            </motion.div>
        </AnimatePresence>
    );
}
