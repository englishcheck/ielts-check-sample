export const GROUPS = [
    { id: "general", name: "English General Discussion", icon: "message-circle-filled" },
    { id: "speaking", name: "Speaking Practice", icon: "microphone" },
    { id: "writing", name: "Writing Support", icon: "pencil" },
    { id: "listening", name: "Listening Tips", icon: "headphones" },
    { id: "reading", name: "Reading Strategies", icon: "book" }
];
export const CATEGORIES = { questions: "Questions", tips: "Tips & Resources", buddies: "Study Buddies", announcements: "Announcements" };
export const LEARNING_KEYWORDS = Object.freeze([
    "IELTS", "TOEFL", "TOEIC", "PTE", "Duolingo English Test", "Speaking", "Listening", "Reading", "Writing",
    "Grammar", "Vocabulary", "Pronunciation", "English Conversation", "Daily English", "Academic English",
    "Business English", "English for Beginners", "English for Intermediate", "English for Advanced",
    "English Study Tips", "Learning Strategies", "English Quiz", "English Practice", "Mock Test",
    "Exam Preparation", "English Resources", "English Books", "English Movies", "English Podcasts",
    "Study Motivation", "Learning Progress", "Study Partner", "Practice Partner", "Language Exchange",
    "English Community", "Tutor & Teacher", "Online Course", "Scholarship", "Study Abroad", "Education & Learning"
]);
export const MEDIA_LIMITS = Object.freeze({
    pictureOriginalBytes: 40 * 1024 * 1024,
    pictureUploadBytes: 2 * 1024 * 1024,
    videoBytes: 20 * 1024 * 1024,
    videoDurationSeconds: 60
});

export function validateMediaFile(file, duration) {
    if (["image/png", "image/jpeg", "image/webp"].includes(file?.type)) {
        if (file.size > MEDIA_LIMITS.pictureOriginalBytes) throw new Error("Pictures must be 40 MB or smaller before compression.");
        return "image";
    }
    if (["video/mp4", "video/webm"].includes(file?.type)) {
        if (file.size > MEDIA_LIMITS.videoBytes) throw new Error("Videos must be 20 MB or smaller.");
        if (duration !== undefined && (!Number.isFinite(duration) || duration <= 0 || duration > MEDIA_LIMITS.videoDurationSeconds)) {
            throw new Error("Videos must be 60 seconds or shorter.");
        }
        return "video";
    }
    throw new Error("Choose a PNG, JPEG or WebP picture or MP4/WebM video.");
}

export function imageFeedFormat(width, height) {
    if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) throw new Error("This picture has invalid dimensions.");
    const ratio = width / height;
    return [["portrait", 4 / 5], ["square", 1], ["landscape", 1080 / 566]]
        .reduce((closest, format) => Math.abs(ratio - format[1]) < Math.abs(ratio - closest[1]) ? format : closest)[0];
}

export function imageDisplaySettings(settings = {}) {
    return { imageFormat: "portrait", imageFit: settings.imageFit || "cover", imageX: 50, imageY: settings.imageY ?? 50 };
}

export function imageFrameLayout(width, height, settings = {}) {
    imageFeedFormat(width, height);
    const tall = width / height < 4 / 5;
    return { ratio: Math.max(4 / 5, width / height), fit: tall ? imageDisplaySettings(settings).imageFit : "contain", tall };
}

export const QUIZ_LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"];
export const PRACTICE_TOPICS = ["IELTS Speaking", "IELTS Writing", "TOEFL Speaking", "TOEFL Listening", "Daily English", "Business English", "Grammar", "Vocabulary"];
export function validatePost({ title, body, category, groupId = "", visibility = "public", keywords = [], imageFormat = "auto", imageFit = "contain", imageX = 50, imageY = 50, postLayout = "text", quiz = null, practice = null }, developer = false) {
    if (!Array.isArray(keywords) || keywords.length > 3 || new Set(keywords).size !== keywords.length ||
        keywords.some(tag => !LEARNING_KEYWORDS.includes(tag))) throw new Error("Choose up to three distinct learning keywords.");
    const result = { title: String(title || "").trim(), body: String(body || "").trim(), category, groupId, visibility, keywords };
    if (!["auto", "portrait", "square", "landscape"].includes(imageFormat) || !["contain", "cover"].includes(imageFit) ||
        ![imageX, imageY].every(value => typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 100)) throw new Error("Choose valid picture framing settings.");
    if (!["text", "graphic"].includes(postLayout)) throw new Error("Choose a valid post layout.");
    Object.assign(result, { imageFormat, imageFit, imageX, imageY, postLayout });
    if (quiz) {
        if (visibility === "friends") throw new Error("Quick Quiz posts are public.");
        if (!quiz.question || quiz.question.length > 300) throw new Error("Write a quiz question of 1 to 300 characters.");
        if (!Array.isArray(quiz.options) || quiz.options.length < 2 || quiz.options.length > 4 || quiz.options.some(option => !option || option.length > 200)) throw new Error("Quick Quiz needs 2 to 4 answer choices.");
        if (!Number.isInteger(quiz.correct) || quiz.correct < 0 || quiz.correct >= quiz.options.length) throw new Error("Choose the correct answer.");
        if ((quiz.explanation || "").length > 500) throw new Error("Keep the explanation under 500 characters.");
        if (!QUIZ_LEVELS.includes(quiz.level)) throw new Error("Choose a difficulty level from A1 to C2.");
        result.postType = "quiz";
        result.quiz = { question: quiz.question, options: quiz.options, correct: quiz.correct, explanation: quiz.explanation || "", level: quiz.level };
    }
    if (practice) {
        if (!PRACTICE_TOPICS.includes(practice.topic)) throw new Error("Choose a practice topic.");
        if (!["voice", "video", "text"].includes(practice.method)) throw new Error("Choose a practice method.");
        if (![30, 60].includes(practice.minutes)) throw new Error("Choose how long you are available.");
        result.practice = { topic: practice.topic, method: practice.method, minutes: practice.minutes };
    }
    if (!["public", "friends"].includes(visibility)) throw new Error("Choose Public or Friends only.");
    if (!result.title || result.title.length > 120) throw new Error("Enter a post title of 1 to 120 characters.");
    if (!result.body || result.body.length > 4000) throw new Error("Write a post of 1 to 4,000 characters.");
    if (!Object.hasOwn(CATEGORIES, category)) throw new Error("Choose a post category.");
    if (category === "announcements" && !developer) throw new Error("Only developers can publish announcements.");
    if (groupId && !GROUPS.some((group) => group.id === groupId)) throw new Error("Choose a valid community group.");
    return result;
}

export function selectPosts(posts, { category = "all", groupId = "", sort = "latest", likes = {} } = {}) {
    const rows = Object.entries(posts).map(([id, post]) => ({ ...post, id }))
        .filter((post) => !post.deletedAt && (category === "all" || post.category === category) && (!groupId || post.groupId === groupId));
    return rows.sort((a, b) => {
        if (sort === "popular") {
            const difference = Object.keys(likes[b.id] || {}).length - Object.keys(likes[a.id] || {}).length;
            if (difference) return difference;
        }
        return sort === "oldest" ? a.createdAt - b.createdAt : b.createdAt - a.createdAt;
    });
}

export function selectPeople(profiles, uid, { onlineOnly = false, search = "", level = "" } = {}) {
    const query = search.trim().toLocaleLowerCase();
    return Object.entries(profiles).map(([id, profile]) => ({ ...profile, id, online: Object.values(profile.presence || {}).some((value) => value === true) }))
        .filter((person) => person.id !== uid && (!onlineOnly || person.online) &&
            `${person.displayName} ${person.nationality || ""} ${person.level || ""}`.toLocaleLowerCase().includes(query))
        .sort((a, b) => Number(b.level === level && Boolean(level)) - Number(a.level === level && Boolean(level)) ||
            Number(b.online) - Number(a.online) || String(a.displayName).localeCompare(String(b.displayName)));
}

export function safeMediaURL(value) {
    if (typeof value !== "string") return "";
    try {
        const url = new URL(value);
        return ["https:", "http:"].includes(url.protocol) ? url.href : "";
    } catch { return ""; }
}

export function relativeTime(timestamp, now = Date.now(), locale = "en") {
    if (!Number.isFinite(timestamp)) return "Just now";
    const seconds = Math.max(0, Math.floor((now - timestamp) / 1000));
    if (seconds < 60) return locale.startsWith("id") ? "Baru saja" : "Just now";
    if (seconds >= 7 * 86400) return new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric" }).format(new Date(timestamp));
    const [unit, divisor] = seconds < 3600 ? ["minute", 60] : seconds < 86400 ? ["hour", 3600] : ["day", 86400];
    return new Intl.RelativeTimeFormat(locale, { numeric: "auto" }).format(-Math.floor(seconds / divisor), unit);
}
