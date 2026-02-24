import { db, auth } from "@/lib/firebase";
import { collection, addDoc, getDocs, updateDoc, doc, query, orderBy, serverTimestamp, getDoc, where, deleteDoc, onSnapshot } from "firebase/firestore";
import { getStorage, ref, uploadBytesResumable, getDownloadURL } from "firebase/storage";

const COLLECTION_NAME = "videos";

export function subscribeToVideos(userId, callback) {
    if (!userId) return () => { };

    const q = query(
        collection(db, COLLECTION_NAME),
        where("userId", "==", userId),
        orderBy("createdAt", "desc")
    );

    return onSnapshot(q, (snapshot) => {
        const videos = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));
        callback(videos);
    });
}

export async function getVideos(userId) {
    try {
        if (!userId) return [];

        const q = query(
            collection(db, COLLECTION_NAME),
            where("userId", "==", userId),
            orderBy("createdAt", "desc")
        );
        const querySnapshot = await getDocs(q);

        let videos = querySnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));

        return videos;
    } catch (error) {
        console.error("Error fetching videos:", error);
        return [];
    }
}

export async function addVideo(video, userId) {
    try {
        const newVideo = {
            ...video,
            userId,
            createdAt: serverTimestamp(),
            status: video.status || 'processing', // Use provided status or default
            views: 0,
            duration: video.duration || '--:--',
            thumbnail: video.thumbnail || 'bg-gradient-to-br from-primary/20 to-secondary',
            shorts: []
        };

        const docRef = await addDoc(collection(db, COLLECTION_NAME), newVideo);
        return { id: docRef.id, ...newVideo };
    } catch (error) {
        console.error("Error adding video:", error);
        throw error;
    }
}

export async function uploadVideoFile(file, userId, onProgress) {
    const storage = getStorage();
    const storageRef = ref(storage, `users/${userId}/videos/${Date.now()}_${file.name}`);
    const uploadTask = uploadBytesResumable(storageRef, file);

    return new Promise((resolve, reject) => {
        uploadTask.on('state_changed',
            (snapshot) => {
                const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
                if (onProgress) onProgress(progress);
            },
            (error) => reject(error),
            async () => {
                const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
                resolve(downloadURL);
            }
        );
    });
}

export async function addShorts(videoId, shorts) {
    try {
        const videoRef = doc(db, COLLECTION_NAME, videoId);
        await updateDoc(videoRef, {
            shorts: shorts,
            status: 'completed',
            shortsCount: shorts.length
        });
    } catch (error) {
        console.error("Error adding shorts:", error);
        throw error;
    }
}

export async function getVideo(id) {
    try {
        const docRef = doc(db, COLLECTION_NAME, id);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
            return { id: docSnap.id, ...docSnap.data() };
        } else {
            return null;
        }
    } catch (error) {
        console.error("Error getting video:", error);
        return null;
    }
}

export async function updateShorts(videoId, shorts) {
    try {
        const videoRef = doc(db, COLLECTION_NAME, videoId);
        await updateDoc(videoRef, {
            shorts: shorts,
            shortsCount: shorts.length
        });
    } catch (error) {
        console.error("Error updating shorts:", error);
        throw error;
    }
}

export async function deleteVideo(videoId) {
    try {
        const videoRef = doc(db, COLLECTION_NAME, videoId);
        await deleteDoc(videoRef);
        return true;
    } catch (error) {
        console.error("Error deleting video:", error);
        throw error;
    }
}

export function subscribeToVideo(videoId, callback) {
    const videoRef = doc(db, COLLECTION_NAME, videoId);
    return onSnapshot(videoRef, (doc) => {
        if (doc.exists()) {
            callback({ id: doc.id, ...doc.data() });
        } else {
            callback(null);
        }
    });
}
