const COMMUNITY_LIMITS = Object.freeze({
    post: { maximum: 5, windowMs: 60 * 60 * 1000 },
    comment: { maximum: 20, windowMs: 60 * 60 * 1000 },
    report: { maximum: 10, windowMs: 24 * 60 * 60 * 1000 }
});
const { keywords } = require("./explore-policy");

function nextRateWindow(current, now, limit) {
    const active = current && Number.isFinite(current.startedAt) &&
        Number.isInteger(current.count) && current.count >= 0 &&
        now - current.startedAt < limit.windowMs;
    const window = active ? current : { startedAt: now, count: 0 };
    if (window.count >= limit.maximum) return null;
    return { startedAt: window.startedAt, count: window.count + 1 };
}

function validateId(value, label = "post ID") {
    if (typeof value !== "string" || !/^[A-Za-z0-9_-]{1,128}$/.test(value)) {
        throw new TypeError(`Invalid ${label}.`);
    }
    return value;
}

function isValidPostLocation(location, postId) {
    if (location === `community_posts/${postId}`) return true;
    return typeof location === "string" &&
        /^community_private_posts\/[A-Za-z0-9_-]{1,128}\/[A-Za-z0-9_-]{1,128}$/.test(location) &&
        location.endsWith(`/${postId}`);
}

function validateCommunityPost(input, uid, postId, isModerator = false) {
    if (!input || typeof input !== "object" || Array.isArray(input)) throw new TypeError("Post data is required.");
    const title = String(input.title || "").trim();
    const body = String(input.body || "").trim();
    if (!title || title.length > 120 || !body || body.length > 4000) throw new TypeError("Post title or body is invalid.");
    if (!["questions", "tips", "buddies", "announcements"].includes(input.category)) throw new TypeError("Invalid post category.");
    if (input.category === "announcements" && !isModerator) throw new TypeError("Announcements require moderator access.");
    if (!["", "general", "speaking", "writing", "listening", "reading"].includes(input.groupId || "")) throw new TypeError("Invalid community group.");
    if (!["public", "friends"].includes(input.visibility || "public")) throw new TypeError("Invalid post visibility.");
    if (!["auto", "portrait", "square", "landscape"].includes(input.imageFormat || "auto") ||
        !["contain", "cover"].includes(input.imageFit || "contain") ||
        ![input.imageX ?? 50, input.imageY ?? 50].every(value => Number.isFinite(value) && value >= 0 && value <= 100)) {
        throw new TypeError("Invalid image framing.");
    }
    if (!["text", "graphic"].includes(input.postLayout || "text")) throw new TypeError("Invalid post layout.");
    const mediaURL = String(input.mediaURL || "");
    const mediaPath = String(input.mediaPath || "");
    const mediaType = String(input.mediaType || "");
    const privatePost = (input.visibility || "public") === "friends";
    if (mediaURL.length > 2048 || !["", "image", "video"].includes(mediaType)) throw new TypeError("Invalid media.");
    if (mediaType) {
        const prefix = privatePost ? `community-private/${uid}/` : `community/${uid}/`;
        if (!mediaURL.startsWith("https://firebasestorage.googleapis.com/") ||
            mediaPath !== `${prefix}${postId}/attachment`) {
            throw new TypeError("Media must belong to this account and post.");
        }
    } else if (mediaURL || mediaPath) {
        throw new TypeError("Media fields are incomplete.");
    }
    if (privatePost && mediaType && (
        !/^[A-Za-z0-9+/]{43}=$/.test(String(input.mediaKey || "")) ||
        !/^[A-Za-z0-9+/]{16}$/.test(String(input.mediaIV || "")) ||
        !["image/png", "image/jpeg", "image/webp", "video/mp4", "video/webm"].includes(input.mediaMime) ||
        (mediaType === "video") !== String(input.mediaMime || "").startsWith("video/")
    )) throw new TypeError("Private media must be encrypted.");
    const quiz = input.quiz ? validateQuiz(input.quiz) : null;
    const practice = input.practice ? validatePractice(input.practice) : null;
    if (quiz && (privatePost || mediaURL)) throw new TypeError("Quick Quiz posts are public and have no attachments.");
    let mediaGallery = null;
    if (input.mediaGallery && typeof input.mediaGallery === "object") {
        if (privatePost || mediaType !== "image") throw new TypeError("Multiple pictures need a public picture post.");
        const keys = Object.keys(input.mediaGallery);
        if (keys.length > 3 || keys.some(key => !["1", "2", "3"].includes(key))) throw new TypeError("Choose up to 4 pictures.");
        mediaGallery = {};
        for (const key of keys) {
            const item = input.mediaGallery[key] || {};
            const url = String(item.mediaURL || "");
            const path = String(item.mediaPath || "");
            if (url.length > 2048 || !url.startsWith("https://firebasestorage.googleapis.com/") ||
                path !== `community/${uid}/${postId}/attachment-${key}`) {
                throw new TypeError("Media must belong to this account and post.");
            }
            mediaGallery[key] = { mediaURL: url, mediaPath: path };
        }
    }
    return {
        authorId: uid, title, body, category: input.category, keywords: keywords(input.keywords || []),
        groupId: input.groupId || "", visibility: input.visibility || "public",
        imageFormat: input.imageFormat || "auto", imageFit: input.imageFit || "contain",
        imageX: input.imageX ?? 50, imageY: input.imageY ?? 50,
        postLayout: input.postLayout || "text",
        mediaURL, mediaPath, mediaType,
        ...(mediaGallery ? { mediaGallery } : {}),
        ...(quiz ? { postType: "quiz", quiz } : {}),
        ...(practice ? { practice } : {}),
        mediaKey: privatePost ? String(input.mediaKey || "") : "",
        mediaIV: privatePost ? String(input.mediaIV || "") : "",
        ...(privatePost ? { mediaMime: String(input.mediaMime || "") } : {})
    };
}

function validateReportReason(reason) {
    if (!["spam", "harassment", "inappropriate", "scam", "other"].includes(reason)) {
        throw new TypeError("Choose a valid report reason.");
    }
    return reason;
}

module.exports = { COMMUNITY_LIMITS, nextRateWindow, validateId, isValidPostLocation, validateCommunityPost, validateReportReason };
function validateQuiz(quiz) {
    const levels = ["A1", "A2", "B1", "B2", "C1", "C2"];
    const question = String(quiz.question || "").trim();
    const options = Array.isArray(quiz.options) ? quiz.options.map(option => String(option || "").trim()) : [];
    const correct = quiz.correct;
    if (!question || question.length > 300) throw new TypeError("Write a quiz question of 1 to 300 characters.");
    if (options.length < 2 || options.length > 4 || options.some(option => !option || option.length > 200)) throw new TypeError("Quick Quiz needs 2 to 4 answer choices.");
    if (!Number.isInteger(correct) || correct < 0 || correct >= options.length) throw new TypeError("Choose the correct answer.");
    const explanation = String(quiz.explanation || "").trim();
    if (explanation.length > 500) throw new TypeError("Keep the explanation under 500 characters.");
    if (!levels.includes(quiz.level)) throw new TypeError("Choose a difficulty level from A1 to C2.");
    return { question, options, correct, explanation, level: quiz.level };
}
function validatePractice(practice) {
    const topics = ["IELTS Speaking", "IELTS Writing", "TOEFL Speaking", "TOEFL Listening", "Daily English", "Business English", "Grammar", "Vocabulary"];
    if (!topics.includes(practice.topic)) throw new TypeError("Choose a practice topic.");
    if (!["voice", "video", "text"].includes(practice.method)) throw new TypeError("Choose a practice method.");
    if (![30, 60].includes(practice.minutes)) throw new TypeError("Choose how long you are available.");
    return { topic: practice.topic, method: practice.method, minutes: practice.minutes };
}

