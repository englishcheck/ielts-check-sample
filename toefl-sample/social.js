import { answerQuiz, loadQuizAnswers, subscribeCommunity, subscribePostActivity, savePost, removePost, setPostLike, addComment, deleteComment, reportCommunityContent, setCommunityBlock, setCommunityFollow, loadPrivateMedia, recordExploreInteraction } from "./js/community.js?v=20261226-quiz-answers";
import { getExploreFeed } from "./js/explore-service.js?v=20261104-learning-setup";
import { GROUPS, CATEGORIES, LEARNING_KEYWORDS, selectPosts, selectPeople, safeMediaURL, relativeTime, imageFrameLayout, imageDisplaySettings, validateMediaFile } from "./js/community-model.js?v=20261110-explore-keywords";
import { resolveDisplayName } from "./js/account-menu.js?v=20261030-prefs";
import { db } from "./js/firebase-config.js";
import { equalTo, limitToLast, onValue, orderByChild, query, ref } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js";
import { getFunctions, httpsCallable } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-functions.js";

window.QCPrefs?.addTranslations("id", {
    "All": "Semua", "Posts": "Postingan", "Teacher & Course": "Tutor & Kursus",
    "Find Practice Partner": "Cari Teman Latihan", "Connect with learners with match your learning goals!": "Terhubung dengan pelajar yang cocok dengan tujuan belajarmu!", "See All": "Lihat semua", "{score}% Match": "{score}% Cocok", "{count} answered": "{count} sudah menjawab", "You answered": "Anda sudah menjawab", "Could not save your answer.": "Jawaban Anda tidak bisa disimpan.", "Discover the best teacher or course that matches your learning goals!": "Temukan guru atau kursus terbaik yang sesuai dengan tujuan belajarmu!", "Find Teacher or Course": "Cari Tutor atau Kursus",
    "See all": "Lihat semua", "Connect": "Terhubung",
    "Explore content": "Konten Explore",
    "Connect with learners who share your practice preferences.": "Terhubung dengan pelajar yang memiliki preferensi latihan serupa.",
    "Discover courses matched to your learning interests.": "Temukan kursus sesuai minat belajar Anda.",
    "No practice partners in these recommendations yet.": "Belum ada teman latihan dalam rekomendasi ini.",
    "No courses in these recommendations yet.": "Belum ada kursus dalam rekomendasi ini.",
    "Try refreshing recommendations or updating your learning preferences in account settings.": "Coba perbarui rekomendasi atau preferensi belajar di pengaturan akun.",
    "Learning keywords": "Kata kunci pembelajaran",
    "Choose up to three topics (optional).": "Pilih hingga tiga topik (opsional).",
    "{count} / 3 selected": "{count} / 3 dipilih",
    "Based on eight survey preferences: goals, target level, partner age, partner gender, learning style, test timeline, skills and practice time. Missing answers score zero.": "Berdasarkan delapan preferensi survei: tujuan, target tingkat, usia teman, gender teman, gaya belajar, target waktu ujian, keterampilan, dan waktu latihan. Jawaban kosong bernilai nol.",
    "Following": "Mengikuti", "Follow": "Ikuti", "Unfollow": "Berhenti mengikuti", "Followed.": "Diikuti.", "Unfollowed.": "Tidak lagi diikuti.", "Global": "Global", "Recommended": "Rekomendasi",
    "Refresh recommendations": "Perbarui rekomendasi",
    "Edit learning preferences": "Edit preferensi belajar",
    "Learning goals": "Tujuan belajar", "English proficiency level": "Tingkat kemampuan bahasa Inggris",
    "Practice skills": "Keterampilan latihan", "Learning style": "Gaya belajar",
    "Save preferences": "Simpan preferensi", "Save": "Simpan", "Saved": "Tersimpan",
    "Graphic-focused": "Fokus grafis", "Practice Partner": "Teman latihan", "Practice partner": "Teman latihan", "Teacher or course": "Tutor atau kursus",
    "View course": "Lihat kursus", "{score}% practice match": "Kecocokan latihan {score}%",
    "Based on your selected goals, level, skills and learning style.": "Berdasarkan tujuan, tingkat, keterampilan, dan gaya belajar yang Anda pilih.",
    "Loading recommendations...": "Memuat rekomendasi...",
    "Recommendations unavailable. Showing your accessible posts chronologically.": "Rekomendasi tidak tersedia. Postingan yang dapat Anda akses ditampilkan berdasarkan waktu.",
    "Wait one minute between recommendation refreshes.": "Tunggu satu menit sebelum memperbarui rekomendasi.",
    "Load recommendations before saving preferences.": "Muat rekomendasi sebelum menyimpan preferensi.",
    "Explore preferences saved.": "Preferensi Explore disimpan.",
    "Matching uses goals (40%), level (30%), skills (20%) and learning style (10%). Unanswered fields contribute zero.": "Kecocokan menggunakan tujuan (40%), tingkat (30%), keterampilan (20%), dan gaya belajar (10%). Isian kosong bernilai nol.",
    "Recommend me as a practice partner. My selected practice preferences will be shown to signed-in learners.": "Rekomendasikan saya sebagai teman latihan. Preferensi latihan saya akan ditampilkan kepada pelajar yang masuk.",
    "Personalize recommendations using posts I view for more than 10 seconds or videos I finish.": "Personalisasi rekomendasi menggunakan postingan yang saya lihat lebih dari 10 detik atau video yang saya selesaikan.",
    "Off by default. Likes, comments, saves and shares still inform recommendations. Turning this off stops viewing events and excludes previous views from your learning interests.": "Nonaktif secara bawaan. Suka, komentar, simpan, dan bagikan tetap memengaruhi rekomendasi. Menonaktifkan ini menghentikan pencatatan tampilan dan mengecualikan tampilan sebelumnya dari minat belajar Anda.",
    "Beginner": "Pemula", "Intermediate": "Menengah", "Advanced": "Mahir",
    "IELTS Preparation": "Persiapan IELTS", "TOEFL ITP Preparation": "Persiapan TOEFL ITP", "TOEFL iBT Preparation": "Persiapan TOEFL iBT",
    "Duolingo English Test Preparation": "Persiapan Duolingo English Test", "Scholarship Preparation": "Persiapan beasiswa",
    "Daily English Conversation": "Percakapan bahasa Inggris sehari-hari", "Business English": "Bahasa Inggris bisnis", "Academic English": "Bahasa Inggris akademik",
    "English for Beginners": "Bahasa Inggris untuk pemula", "Voice Call": "Panggilan suara", "Video Call": "Panggilan video",
    "Text Conversation": "Percakapan teks", "Group Discussion": "Diskusi kelompok", "One-on-One Practice": "Latihan satu lawan satu",
    "Speaking": "Berbicara", "Listening": "Mendengarkan", "Pronunciation": "Pelafalan", "Vocabulary": "Kosakata", "Grammar": "Tata bahasa", "Writing": "Menulis"
});
window.QCPrefs?.addTranslations("id", {
    "Photo": "Foto", "Photo uploads": "Unggahan foto",
    "Photo or video": "Foto atau video", "Photo and video uploads": "Unggahan foto dan video",
    "PNG, JPEG or WebP pictures up to 40 MB. Pictures over 2 MB are compressed before upload. MP4 or WebM videos up to 20 MB and 60 seconds.": "Gambar PNG, JPEG atau WebP maksimal 40 MB. Gambar di atas 2 MB dikompresi sebelum diunggah. Video MP4 atau WebM maksimal 20 MB dan 60 detik.",
    "Choose a PNG, JPEG or WebP picture or MP4/WebM video.": "Pilih gambar PNG, JPEG atau WebP, atau video MP4/WebM.",
    "Pictures must be 40 MB or smaller before compression.": "Ukuran gambar sebelum dikompresi harus maksimal 40 MB.",
    "Videos must be 20 MB or smaller.": "Ukuran video harus maksimal 20 MB.",
    "Videos must be 60 seconds or shorter.": "Durasi video harus 60 detik atau kurang.",
    "Wait for video validation to finish before posting.": "Tunggu hingga validasi video selesai sebelum mengirim postingan.",
    "Choose a PNG, JPEG or WebP picture up to 40 MB.": "Pilih gambar PNG, JPEG atau WebP maksimal 40 MB.",
    "PNG, JPEG or WebP pictures up to 40 MB. Pictures over 2 MB are automatically compressed before upload.": "Gambar PNG, JPEG atau WebP maksimal 40 MB. Gambar di atas 2 MB dikompresi otomatis sebelum diunggah.",
    "Tall photos can be cropped to 4:5 or shown whole. Shorter photos keep their natural height.": "Foto tinggi dapat dipotong menjadi 4:5 atau ditampilkan seluruhnya. Foto yang lebih pendek mempertahankan tinggi aslinya.",
    "Photos fill the width. Taller photos crop vertically; shorter photos have padding above and below.": "Foto memenuhi lebar. Foto yang lebih tinggi dipotong vertikal; foto yang lebih pendek memiliki ruang di atas dan bawah.",
    "Photos fill the width. Adjust the vertical position to choose what stays visible.": "Foto memenuhi lebar. Sesuaikan posisi vertikal untuk memilih bagian yang tetap terlihat.",
    "Upload information": "Informasi unggahan",
    "Public photos use a wide frame. Padding keeps the whole image visible when proportions differ.": "Foto publik menggunakan bingkai lebar. Ruang tambahan menjaga seluruh gambar terlihat jika proporsinya berbeda.",
    "Photo layout": "Tata letak foto", "Auto": "Otomatis", "Whole image": "Seluruh gambar",
    "Crop to fill": "Potong sesuai bingkai", "Reset": "Atur ulang",
    "Portrait": "Potret", "Square": "Persegi", "Landscape": "Lanskap",
    "All details visible. Your original stays unchanged.": "Semua detail terlihat. Gambar asli tidak berubah.",
    "Edges are cropped. Use the sliders to position your subject.": "Tepi dipotong. Gunakan penggeser untuk mengatur posisi subjek.",
    "Adjust picture": "Sesuaikan gambar", "Format": "Format", "Display": "Tampilan",
    "Automatic": "Otomatis", "Portrait (4:5)": "Potret (4:5)", "Square (1:1)": "Persegi (1:1)",
    "Landscape (1.91:1)": "Lanskap (1.91:1)", "Show whole picture": "Tampilkan seluruh gambar",
    "Fill frame (crop)": "Isi bingkai (potong)", "Horizontal position": "Posisi horizontal",
    "Vertical position": "Posisi vertikal", "Reset framing": "Atur ulang bingkai",
    "Show whole picture keeps all details visible. Fill frame crops edges; adjust the position to keep your subject in view.": "Tampilkan seluruh gambar agar semua detail terlihat. Isi bingkai memotong tepi; sesuaikan posisi agar subjek tetap terlihat.",
    "Your profile": "Profil Anda", "View your profile": "Lihat profil Anda",
    "Sign in to connect with other learners.": "Masuk untuk terhubung dengan pelajar lain.",
    "Add a bio to introduce yourself.": "Tambahkan bio untuk memperkenalkan diri.",
    "Your profile details could not load. Refresh to retry.": "Detail profil Anda tidak dapat dimuat. Muat ulang untuk mencoba lagi.",
    "Audience": "Audiens",
    "Public": "Publik",
    "Friends only": "Hanya teman",
    "Sign in to read public posts and participate.": "Masuk untuk membaca postingan publik dan berpartisipasi.",
    "Report": "Laporkan", "Block account": "Blokir akun", "Unblock": "Buka blokir",
    "Manage blocked accounts": "Kelola akun yang diblokir", "Blocked accounts": "Akun yang diblokir",
    "You have not blocked any accounts.": "Anda belum memblokir akun apa pun.",
    "Report community content": "Laporkan konten komunitas",
    "Choose the reason that best describes the issue.": "Pilih alasan yang paling sesuai dengan masalah.",
    "Reason": "Alasan", "Spam": "Spam", "Harassment or bullying": "Pelecehan atau perundungan",
    "Inappropriate content": "Konten tidak pantas", "Scam or misleading content": "Penipuan atau konten menyesatkan",
    "Other": "Lainnya", "Send report": "Kirim laporan", "Report submitted for moderator review.": "Laporan dikirim untuk ditinjau moderator.",
    "You have already reported this content.": "Anda sudah melaporkan konten ini.",
    "Block this account?": "Blokir akun ini?",
    "Their posts will be hidden from your community feed, and neither of you can interact with the other's content.": "Postingan mereka akan disembunyikan dari komunitas Anda, dan kalian tidak dapat berinteraksi dengan konten satu sama lain.",
    "Account blocked.": "Akun diblokir.", "Account unblocked.": "Blokir akun dibuka.",
    "This account is blocked.": "Akun ini diblokir.",
    "Community reports": "Laporan komunitas", "Latest 100 open reports": "100 laporan terbuka terbaru",
    "No open reports.": "Tidak ada laporan terbuka.", "Dismiss": "Abaikan",
    "Remove reported content": "Hapus konten yang dilaporkan", "Dismiss this report?": "Abaikan laporan ini?",
    "Remove reported content?": "Hapus konten yang dilaporkan?",
    "This action cannot be undone.": "Tindakan ini tidak dapat dibatalkan.",
    "Report queue could not load. Refresh to retry.": "Antrean laporan tidak dapat dimuat. Muat ulang untuk mencoba lagi.",
    "Moderation action could not be completed.": "Tindakan moderasi tidak dapat diselesaikan.",
    "Reported account: {name}": "Akun yang dilaporkan: {name}",
    "Report resolved.": "Laporan diselesaikan.",
    "Only you and friends with accepted message connections can read this post.": "Hanya Anda dan teman dengan koneksi pesan yang diterima dapat membaca postingan ini.",
    "Audience cannot be changed after publishing. Create a new post instead.": "Audiens tidak dapat diubah setelah diterbitkan. Buat postingan baru.",
    "Posting to everyone": "Posting untuk semua orang",
    "Posting to {group}": "Posting ke {group}",
    "Groups organize posts, not who can see or reply to them.": "Grup mengatur postingan, bukan siapa yang dapat melihat atau membalasnya.",
    "Become a Tutor": "Jadi Tutor",
    "Share Your Knowledge, Earn Income": "Bagikan Pengetahuan, Dapatkan Penghasilan",
    "Join our platform and start teaching what you love.": "Bergabunglah dan mulai mengajar bidang yang Anda sukai.",
    "Tutor registration is not available yet.": "Pendaftaran tutor belum tersedia.",
    "Welcome to Quick Check Explore!": "Selamat datang di Jelajahi Quick Check!",
    "Welcome, {name}!": "Selamat datang, {name}!",
    "Share your progress, ask questions, and connect with learners on the same journey.": "Bagikan progres, ajukan pertanyaan, dan terhubung dengan sesama pelajar.",
    "Connect, share, and grow together with other English learners. Ask questions, get tips, and find your study buddies!": "Terhubung, berbagi, dan berkembang bersama pelajar bahasa Inggris lainnya. Ajukan pertanyaan, dapatkan tips, dan temukan teman belajar!",
    "Ask & Answer": "Tanya & Jawab", "Share Tips": "Bagikan Tips",
    "Find Study Buddies": "Temukan Teman Belajar", "Join Discussions": "Ikuti Diskusi",
    "Share something with the community": "Bagikan sesuatu dengan komunitas",
    "Share something with the community...": "Bagikan sesuatu dengan komunitas...",
    "What would you like to share, {name}?": "Apa yang ingin Anda bagikan, {name}?",
    "What would you like to share about English today, {name}?...": "Apa yang ingin Anda bagikan tentang bahasa Inggris hari ini, {name}?...",
    "English Learner": "Pelajar bahasa Inggris", "Not set yet": "Belum diatur",
    "Upgrade to Premium": "Tingkatkan ke Premium", "Go Premium": "Pilih Premium",
    "Unlock personalized matching, advanced filters & certificate courses": "Buka pencocokan yang dipersonalisasi, filter lanjutan & kursus bersertifikat",
    "Target Level": "Target level", "Test Timeline": "Timeline tes", "Learning Style": "Gaya belajar", "Active Time": "Waktu aktif",
    "Keep learning! You're doing great!": "Terus belajar! Anda hebat!", "Progress": "Progres", "View Progress": "Lihat progres", "Edit": "Ubah",
    "Followers": "Pengikut", "Learning Interests": "Minat belajar", "Practice Goal": "Tujuan latihan", "View Profile": "Lihat profil",
    "Media": "Media", "Tag Topic": "Tag topik", "Question": "Pertanyaan", "Resource": "Sumber", "Create Post": "Buat postingan",
    "Post title": "Judul postingan", "Give your post a title": "Beri judul postingan Anda",
    "Category": "Kategori", "Community group": "Grup komunitas", "Everyone": "Semua orang",
    "Tips & Resources": "Tips & Sumber Belajar", "Questions": "Pertanyaan",
    "Study Buddies": "Teman Belajar", "Announcements": "Pengumuman",
    "Ask a Question": "Ajukan Pertanyaan", "Create a Post": "Buat Postingan",
    "Post": "Kirim", "All Posts": "Semua Postingan", "Sort posts": "Urutkan postingan",
    "Latest": "Terbaru", "Most liked": "Paling disukai", "Oldest": "Terlama",
    "Community Groups": "Grup Komunitas", "View All": "Lihat Semua", "Show Less": "Lihat Lebih Sedikit",
    "English General Discussion": "Diskusi Umum Bahasa Inggris", "Speaking Practice": "Latihan Speaking",
    "Writing Support": "Bantuan Writing", "Listening Tips": "Tips Listening", "Reading Strategies": "Strategi Reading",
    "People Online": "Pelajar Online", "Study Buddy Match": "Pencocokan Teman Belajar",
    "Find Study Buddy": "Cari Teman Belajar", "English learner": "Pelajar bahasa Inggris",
    "Community learner": "Pelajar komunitas", "Level {level}": "Level {level}",
    "{count} members": "{count} anggota", "{count} member": "{count} anggota",
    "Join": "Gabung", "Joined": "Bergabung", "Leave": "Keluar", "Online": "Online",
    "Sign in to join": "Masuk untuk bergabung", "Sign in to see online learners.": "Masuk untuk melihat pelajar online.",
    "Loading online learners...": "Memuat pelajar online...",
    "No other learners are online right now. Find a study buddy to connect later.": "Belum ada pelajar lain yang online. Cari teman belajar untuk dihubungi nanti.",
    "Find the perfect study buddy based on your goals and learning level.": "Temukan teman belajar sesuai tujuan dan level Anda.",
    "Find learners at level {level} and plan your next practice session together.": "Temukan pelajar di level {level} dan rencanakan latihan bersama.",
    "Search learners": "Cari pelajar", "Name, country, or learning level": "Nama, negara, atau level belajar",
    "Message a learner to connect and plan your next practice session.": "Kirim pesan untuk terhubung dan merencanakan latihan bersama.",
    "Learners at your level appear first. Send a message request to start practicing together.": "Pelajar dengan level yang sama ditampilkan lebih dulu. Kirim permintaan pesan untuk mulai berlatih bersama.",
    "No learners match your search. Try a different name or level.": "Tidak ada pelajar yang cocok. Coba nama atau level lain.",
    "Sign in to take part in the community.": "Masuk untuk berpartisipasi dalam komunitas.",
    "Sign in to find study buddies.": "Masuk untuk mencari teman belajar.",
    "Loading your community...": "Memuat komunitas Anda...", "You're connected to the community.": "Anda terhubung ke komunitas.",
    "You are offline. Reconnect before making changes.": "Anda sedang offline. Hubungkan kembali sebelum membuat perubahan.",
    "Community sync failed. Refresh to retry.": "Sinkronisasi komunitas gagal. Muat ulang untuk mencoba lagi.",
    "Your community starts here": "Komunitas Anda dimulai di sini",
    "Sign in to share posts, join groups, and find real study buddies.": "Masuk untuk berbagi postingan, bergabung dengan grup, dan mencari teman belajar.",
    "Start the conversation": "Mulai percakapan",
    "No posts here yet. Share a question, a useful tip, or your study goals.": "Belum ada postingan. Bagikan pertanyaan, tips, atau tujuan belajar Anda.",
    "See more": "Lihat selengkapnya", "Share": "Bagikan", "Link copied": "Tautan disalin",
    "Like post": "Sukai postingan", "Unlike post": "Batalkan suka", "Comments": "Komentar",
    "Add a comment": "Tambahkan komentar", "Write a comment...": "Tulis komentar...", "Reply": "Balas",
    "Remove": "Hapus", "Edit": "Edit", "edited": "diedit", "Post actions": "Tindakan postingan",
    "Remove this post?": "Hapus postingan ini?", "Remove post": "Hapus postingan", "Cancel": "Batal",
    "It will no longer appear in the community feed. This cannot be undone.": "Postingan tidak lagi muncul di komunitas. Tindakan ini tidak dapat dibatalkan.",
    "Saving...": "Menyimpan...", "Save changes": "Simpan perubahan", "Your post has been saved.": "Postingan Anda telah disimpan.",
    "Recommendations use a recent sample. Other sorts show up to 100 posts.": "Rekomendasi menggunakan sampel terbaru. Urutan lain menampilkan hingga 100 postingan.",
    "Showing the latest 100 comments.": "Menampilkan 100 komentar terbaru.",
    "Show all groups": "Tampilkan semua grup", "Open this group to read and share posts.": "Buka grup untuk membaca dan berbagi postingan.",
    "You left the group.": "Anda keluar dari grup.", "You joined the group.": "Anda bergabung dengan grup.",
    "Comment posted.": "Komentar dikirim.", "Comment removed.": "Komentar dihapus.", "Post removed.": "Postingan dihapus.",
    "Post link shared.": "Tautan postingan dibagikan.", "Remove attachment": "Hapus lampiran",
    "Community post attachment": "Lampiran postingan komunitas", "Attachment preview": "Pratinjau lampiran",
    "This attachment could not load.": "Lampiran tidak dapat dimuat.",
    "Compressing picture...": "Mengompresi gambar...",
    "This picture could not be compressed. Choose another picture and try again.": "Gambar ini tidak dapat dikompresi. Pilih gambar lain dan coba lagi.",
    "Sign in and connect before posting.": "Masuk dan hubungkan sebelum mengirim postingan."
});
const $ = (id) => document.getElementById(id);
const tr = (text, vars) => window.QCPrefs?.t(text, vars) || text;
const locale = () => window.QCPrefs?.locale() || "en";
const profileAuthor = new URLSearchParams(location.search).get("profile");
const embeddedProfile = new URLSearchParams(location.search).get("embedded") === "1" && Boolean(profileAuthor);
if (embeddedProfile) {
    document.documentElement.classList.add("profile-embedded");
    document.querySelector(".welcome").hidden = true;
    document.querySelector(".community-sidebar").hidden = true;
    document.querySelector(".feed-toolbar").hidden = true;
    const reportHeight = () => window.parent.postMessage({ type: "qc:profile-feed-height", height: document.querySelector(".community-page").getBoundingClientRect().height + 2 }, location.origin);
    new ResizeObserver(reportHeight).observe(document.querySelector(".community-page"));
    window.addEventListener("message", (event) => {
        if (event.origin !== location.origin || event.source !== window.parent || event.data?.type !== "qc:profile-theme") return;
        if (["light", "dark"].includes(event.data.theme)) document.documentElement.dataset.theme = event.data.theme;
        reportHeight();
    });
}
const element = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
};
const icon = (name) => {
    const node = element("i", `ti ti-${name}`);
    node.setAttribute("aria-hidden", "true");
    return node;
};
const button = (text, className, action) => {
    const node = element("button", className, text);
    node.type = "button";
    node.addEventListener("click", action);
    return node;
};
let state = { uid: null, user: null, loading: true, connected: false, profile: {}, profiles: {}, posts: {}, members: {}, blocks: {} };
let developer = false;
let authVersion = 0;
let category = "all";
let contentType = "all";
let groupId = "";
let composerCategory = "tips";
let composerGroupId = "";
let peopleMode = "buddies";
let editingId = null;
let deleteId = null;
let reportTarget = null;
let blockTarget = null;
let moderationTarget = null;
let moderationStop = null;
let moderationUid = null;
let file = null;
let extraFiles = [];
let extraPreviewURLs = [];
let previewURL = "";
let mediaValidationPending = false;
let publishing = false;
let syncError = false;
let exploreMode = "global", exploreData = null, exploreBusy = false, exploreRequest = 0, lastExploreRefresh = 0;
const viewedPosts = new Set(), visiblePosts = new Map();
const viewObserver = new IntersectionObserver(entries => {
    for (const entry of entries) {
        const id = entry.target.dataset.viewPost;
        if (entry.isIntersecting && entry.intersectionRatio >= .5 && !document.hidden) visiblePosts.set(id, performance.now());
        else visiblePosts.delete(id);
    }
}, { threshold: [.5] });
async function recordView(id, details) {
    if (!exploreData?.preferences.viewTracking || viewedPosts.has(id) || !state.connected || document.hidden || !document.hasFocus()) return;
    viewedPosts.add(id);
    const version = authVersion;
    try { await recordExploreInteraction(id, "view", true, details); }
    catch (error) {
        if (version !== authVersion) return;
        viewedPosts.delete(id);
        showError(error, $("exploreError"));
    }
}
const viewClock = setInterval(() => {
    if (document.hidden || !document.hasFocus() || !exploreData?.preferences.viewTracking) { visiblePosts.clear(); return; }
    for (const [id, started] of visiblePosts) if (performance.now() - started > 10000) {
        visiblePosts.delete(id);
        recordView(id, { visibleMs: performance.now() - started });
    }
}, 1000);
document.addEventListener("visibilitychange", () => {
    visiblePosts.clear();
    if (!document.hidden) cards.forEach(entry => { viewObserver.unobserve(entry.node); viewObserver.observe(entry.node); });
});
window.addEventListener("focus", () => cards.forEach(entry => { viewObserver.unobserve(entry.node); viewObserver.observe(entry.node); }));
window.addEventListener("blur", () => visiblePosts.clear());
const activity = new Map();
const cards = new Map();
const openedComments = new Set();
const commentDrafts = new Map();
const expandedPosts = new Set();
const pending = new Set();
const privateMedia = new Map();
let composerKeywords = [];
function syncQuickTopics() {
    document.querySelectorAll("[data-quick-topic]").forEach((chip) => {
        chip.setAttribute("aria-pressed", String(composerKeywords.includes(chip.dataset.quickTopic)));
    });
}
function toggleTopic(keyword) {
    if (publishing || !state.uid) return;
    const selected = composerKeywords.includes(keyword);
    if (!selected && composerKeywords.length >= 3) return;
    composerKeywords = selected ? composerKeywords.filter((value) => value !== keyword) : [...composerKeywords, keyword];
    renderKeywordChoices();
}
document.querySelectorAll("[data-quick-topic]").forEach((chip) => chip.addEventListener("click", () => toggleTopic(chip.dataset.quickTopic)));
$("tagTopicButton").addEventListener("click", () => {
    const panel = $("postKeywordsPanel");
    panel.open = !panel.open;
    $("tagTopicButton").setAttribute("aria-expanded", String(panel.open));
});
function renderKeywordChoices() {
    syncQuickTopics();
    const root = $("postKeywords");
    root.replaceChildren();
    for (const keyword of LEARNING_KEYWORDS) {
        const label = element("label", "keyword-choice");
        const input = document.createElement("input");
        input.type = "checkbox";
        input.value = keyword;
        input.checked = composerKeywords.includes(keyword);
        input.disabled = !state.uid || publishing || (!input.checked && composerKeywords.length >= 3);
        input.addEventListener("change", () => {
            composerKeywords = [...root.querySelectorAll("input:checked")].map(option => option.value);
            root.querySelectorAll("input").forEach(option => option.disabled = publishing || (!option.checked && composerKeywords.length >= 3));
            $("keywordCount").textContent = tr("{count} / 3 selected", { count: composerKeywords.length });
            syncQuickTopics();
        });
        label.append(input, element("span", "", keyword));
        root.append(label);
    }
    $("keywordCount").textContent = tr("{count} / 3 selected", { count: composerKeywords.length });
}
function setExploreBusy(busy) {
    exploreBusy = busy;
    $("refreshExplore").disabled = busy;
    document.querySelectorAll("[data-explore-mode]").forEach(button => { button.disabled = busy; });
}
async function loadExplore(force = false) {
    if (!state.uid || embeddedProfile || exploreBusy) return;
    if (!force && Date.now() - lastExploreRefresh < 60000) return;
    const version = authVersion, request = ++exploreRequest;
    setExploreBusy(true);
    $("exploreError").hidden = true;
    $("exploreStatus").textContent = tr("Loading recommendations...");
    $("exploreControls").dataset.exploreState = "loading";
    try {
        const data = await getExploreFeed(exploreMode);
        if (version !== authVersion || request !== exploreRequest) return;
        if (!data || !Array.isArray(data.items) || !Array.isArray(data.keywords) || !data.preferences || !data.practiceOptions || !data.actions) throw new Error("Explore returned an invalid response. Retry recommendations.");
        exploreData = data;
        lastExploreRefresh = Date.now();
        $("exploreStatus").textContent = "";
        $("exploreControls").dataset.exploreState = "ready";
        visiblePosts.clear();
        cards.forEach(entry => { viewObserver.unobserve(entry.node); entry.node.remove(); });
        cards.clear();
        renderFeed();
    } catch (error) {
        if (version !== authVersion || request !== exploreRequest) return;
        exploreData = null;
        $("exploreStatus").textContent = tr("Recommendations unavailable. Showing your accessible posts chronologically.");
        $("exploreControls").dataset.exploreState = "error";
        showError(error, $("exploreError"));
        renderFeed();
    } finally {
        if (version === authVersion && request === exploreRequest) {
            setExploreBusy(false);
        }
    }
}
function releasePrivateMedia(id) {
    const entry = privateMedia.get(id);
    if (!entry) return;
    entry.controller.abort();
    if (entry.url) URL.revokeObjectURL(entry.url);
    privateMedia.delete(id);
}

for (const root of [document.querySelector(".community-page"), ...document.querySelectorAll("dialog")].filter(Boolean)) {
    root.querySelectorAll("button, label, legend, h1, h2, p, option").forEach((node) => {
        if (node.tagName === "OPTION") {
            node.setAttribute("data-i18n", node.textContent.trim());
            return;
        }
        [...node.childNodes].filter((child) => child.nodeType === Node.TEXT_NODE && child.textContent.trim()).forEach((child) => {
            const span = element("span", "", child.textContent);
            span.setAttribute("data-i18n", child.textContent.trim());
            child.replaceWith(span);
        });
    });
    root.querySelectorAll("input[placeholder]").forEach((node) => node.setAttribute("data-i18n-attr", "placeholder"));
}
window.QCPrefs?.apply();

function showError(error, target = $("communityStatus")) {
    console.error("[Community]", error);
    target.textContent = error.message || tr("Something went wrong. Please try again.");
    target.hidden = false;
    target.dataset.state = "error";
}
async function perform(target, action, success = "") {
    if (!state.uid) {
        showError(new Error(tr("Sign in to take part in the community.")));
        return;
    }
    if (!state.connected) {
        showError(new Error(tr("You are offline. Reconnect before making changes.")));
        return;
    }
    if (target.disabled || pending.has(target)) return;
    pending.add(target);
    target.disabled = true;
    try {
        await action();
        if (success) $("liveStatus").textContent = success;
    } catch (error) { showError(error); }
    finally { pending.delete(target); target.disabled = false; }
}
function person(id) {
    if (id === state.uid) return { displayName: resolveDisplayName(state.user, state.profile), photoURL: state.user?.photoURL || state.profile.photoURL || "", level: state.profile.cefrLevel || state.profile.cefr_level || "" };
    return state.profiles[id] || { displayName: tr("Community learner"), photoURL: "", level: "" };
}
function avatar(profile) {
    const name = profile.displayName || tr("Community learner");
    const node = element("span", "avatar", name.split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase());
    const url = safeMediaURL(profile.photoURL);
    if (url) {
        const image = element("img");
        image.src = url;
        image.alt = "";
        image.loading = "lazy";
        image.addEventListener("error", () => image.remove(), { once: true });
        node.append(image);
    }
    return node;
}
function personRow(profile, showMessage = false) {
    const row = element("a", "person-row");
    row.href = `message.html?to=${encodeURIComponent(profile.id)}`;
    row.setAttribute("aria-label", `${tr("Message")} ${profile.displayName}`);
    const copy = element("span", "person-copy");
    copy.append(element("strong", "", profile.displayName));
    copy.append(element("small", "", [profile.level ? tr("Level {level}", { level: profile.level }) : tr("English learner"), profile.nationality].filter(Boolean).join(" \u00b7 ")));
    row.append(avatar(profile), copy);
    if (showMessage) row.append(element("span", "secondary-button", tr("Message")));
    else {
        const dot = element("span", "online-dot");
        dot.setAttribute("aria-label", tr("Online"));
        row.append(dot);
    }
    return row;
}
function renderPeople() {
    const list = $("onlineList");
    list.replaceChildren();
    if (!state.uid || state.loading) {
        list.append(element("p", "helper", tr(state.loading ? "Loading online learners..." : "Sign in to see online learners.")));
    } else {
        const people = selectPeople(state.profiles, state.uid, { onlineOnly: true }).filter((profile) => !state.blocks?.[profile.id]);
        if (!people.length) list.append(element("p", "helper", tr("No other learners are online right now. Find a study buddy to connect later.")));
        people.slice(0, 5).forEach((profile) => list.append(personRow(profile)));
    }
    renderSideSections();
    if ($("peopleDialog").open) renderPeopleResults();
}
function suggestedRow(profile) {
    const row = element("div", "suggested-row");
    const followed = state.follows?.[profile.id] === true;
    const info = element("a", "suggested-person");
    info.href = `profile.html?uid=${encodeURIComponent(profile.id)}`;
    info.append(element("strong", "", profile.displayName), element("span", "", profile.level || ""));
    row.append(avatar(profile), info, button(tr(followed ? "Following" : "Follow"), followed ? "secondary-button follow-button" : "primary-button follow-button", () => updateFollow(profile.id, !followed)));
    return row;
}
function renderSideSections() {
    const signedIn = Boolean(state.uid) && !state.loading;
    const suggested = $("suggestedList");
    suggested.replaceChildren();
    if (!signedIn) suggested.append(element("p", "helper", tr("Sign in to see suggested learners.")));
    else {
        const people = selectPeople(state.profiles, state.uid, { level: person(state.uid).level }).filter((profile) => !state.blocks?.[profile.id]).slice(0, 3);
        if (!people.length) suggested.append(element("p", "helper", tr("No suggestions yet.")));
        people.forEach((profile) => suggested.append(suggestedRow(profile)));
    }
    const courses = $("popularCourseList");
    courses.replaceChildren();
    const items = (exploreData?.items || []).filter((item) => item.type === "course").slice(0, 3);
    if (!items.length) courses.append(element("p", "helper", tr("Courses will appear here.")));
    items.forEach((item) => {
        const link = element("a", "popular-course");
        link.href = `tutor-check.html?course=${encodeURIComponent(item.id)}`;
        const title = element("h3", "", item.course.title);
        title.title = item.course.title;
        link.append(title, element("p", "helper", item.course.teacherName || ""));
        courses.append(link);
    });
    $("statFollowing").textContent = signedIn ? Object.keys(state.follows || {}).length : "–";
    $("statFollowers").textContent = signedIn ? Object.keys(state.followers || {}).length : "–";
    $("statPosts").textContent = signedIn ? Object.values(state.posts || {}).filter((post) => post.authorId === state.uid).length : "–";
    const prefs = signedIn ? exploreData?.preferences : null;
    const rows = [["Target Level", prefs?.level], ["Test Timeline", prefs?.timeline], ["Learning Style", (prefs?.styles || []).join(", ")], ["Active Time", (prefs?.activity || []).join(", ")]];
    $("partnerPrefRows").replaceChildren(...rows.map(([label, value]) => {
        const row = element("div", "pref-row");
        row.append(element("span", "", tr(label)), element("strong", "", value || "–"));
        return row;
    }));
}
function renderPeopleResults() {
    const people = selectPeople(state.profiles, state.uid, {
        onlineOnly: peopleMode === "online",
        search: $("peopleSearch").value,
        level: person(state.uid).level
    }).filter((profile) => !state.blocks?.[profile.id]);
    $("peopleResults").replaceChildren(...people.map((profile) => personRow(profile, true)));
    if (!people.length) $("peopleResults").append(element("p", "helper", tr("No learners match your search. Try a different name or level.")));
}
function openPeople(mode) {
    if (!state.uid) {
        showError(new Error(tr("Sign in to find study buddies.")));
        return;
    }
    peopleMode = mode;
    $("peopleTitle").textContent = tr(mode === "online" ? "People Online" : "Find Study Buddies");
    $("peopleDescription").textContent = tr(person(state.uid).level && mode !== "online"
        ? "Learners at your level appear first. Send a message request to start practicing together."
        : "Message a learner to connect and plan your next practice session.");
    $("peopleSearch").value = "";
    renderPeopleResults();
    $("peopleDialog").showModal();
}
function chooseGroup(id) {
    groupId = id;
    category = "all";
    contentType = "posts";
    renderFilters();
    renderFeed();
    $("postFeed").scrollIntoView({ block: "start", behavior: "instant" });
}
function renderFilters() {
    document.querySelectorAll("[data-filter]").forEach((node) => node.setAttribute("aria-pressed", String(node.dataset.filter === category)));
    document.querySelectorAll("[data-content-type]").forEach(node => node.setAttribute("aria-pressed", String(node.dataset.contentType === contentType)));
    $("postSort").disabled = contentType === "partner" || contentType === "course";
    $("groupFilter").hidden = !groupId;
    $("groupFilterLabel").textContent = tr(GROUPS.find((group) => group.id === groupId)?.name || "");
}
function emptyFeed(title, copy) {
    const node = element("div", "card empty-feed");
    node.append(icon("messages"), element("h2", "", tr(title)), element("p", "helper", tr(copy)));
    if (!state.uid) {
        const link = element("a", "primary-button", tr("Sign in"));
        link.href = "signup.html";
        if (embeddedProfile) link.target = "_top";
        node.append(link);
    } else node.append(button(tr("Create a Post"), "secondary-button", () => startComposer(category === "all" ? "tips" : category)));
    return node;
}
let searchQuery = "";
function matchesSearch(post) {
    const text = [post.body, ...(post.keywords || []), person(post.authorId).displayName].join(" ").toLocaleLowerCase();
    return text.includes(searchQuery.replace(/^#/, ""));
}
$("exploreSearchForm").addEventListener("submit", (event) => event.preventDefault());
$("suggestedSeeAll").addEventListener("click", () => openPeople("all"));
$("popularSeeAll").addEventListener("click", () => {
    selectContentType("course");
    $("postFeed").scrollIntoView({ block: "start", behavior: "instant" });
});
$("exploreSearch").addEventListener("input", () => {
    searchQuery = $("exploreSearch").value.trim().toLocaleLowerCase();
    renderFeed();
});
function renderFeed() {
    renderSideSections();
    if (syncError && state.uid && !Object.keys(state.posts).length) {
        const errorPanel = element("div", "card empty-feed");
        errorPanel.append(element("p", "form-error", tr("Community sync failed. Refresh to retry.")), button(tr("Retry"), "secondary-button", () => location.reload()));
        $("postFeed").replaceChildren(errorPanel);
        $("postFeed").setAttribute("aria-busy", "false");
        return;
    }
    if (state.loading && !Object.keys(state.posts).length) return;
    const likes = Object.fromEntries([...activity].map(([id, value]) => [id, value.likes]));
    let posts = selectPosts(state.posts, { category, groupId, sort: "latest", likes }).filter((post) => !profileAuthor || post.authorId === profileAuthor)
        .filter((post) => !searchQuery || matchesSearch(post)).slice(0, 100);
    const recommended = !profileAuthor && category === "all" && !groupId && !searchQuery &&
        (contentType === "all" || ["partner", "course"].includes(contentType)) && exploreData;
    let items = posts.map(post => ({ type: "post", id: post.id }));
    if (recommended) {
        items = exploreData.items.filter(item => item.type === "post" ? state.posts[item.id] && !state.posts[item.id].deletedAt :
            !state.blocks[item.type === "partner" ? item.id : item.course.teacherId]);
        if (contentType === "all") items = toSlotRows(items);
    }
    if (contentType !== "all" && !profileAuthor) items = items.filter(item => item.type === (contentType === "posts" ? "post" : contentType));
    posts = items.filter(item => item.type === "post").map(item => ({ ...state.posts[item.id], id: item.id }));
    const grouped = new Set();
    const displayItems = items.flatMap(item => {
        if (item.type === "post" || item.type === "partner-row" || item.type === "course-row") return [item];
        if (grouped.has(item.type)) return [];
        grouped.add(item.type);
        return [{ type: item.type, rows: items.filter(candidate => candidate.type === item.type) }];
    });
    $("postFeed").setAttribute("aria-busy", "false");
    $("postFeed").querySelectorAll(".skeleton, .empty-feed, .explore-recommendation, .explore-rail-section").forEach((node) => node.remove());
    const visible = new Set(posts.map((post) => post.id));
    cards.forEach((entry, id) => { if (!visible.has(id)) { viewObserver.unobserve(entry.node); visiblePosts.delete(id); entry.node.remove(); releasePrivateMedia(id); cards.delete(id); } });
    if (!items.length) {
        if (["partner", "course"].includes(contentType)) {
            const empty = element("div", "card empty-feed");
            empty.append(element("h2", "", tr(contentType === "partner" ? "No practice partners in these recommendations yet." : "No courses in these recommendations yet.")),
                element("p", "helper", tr("Try refreshing recommendations or updating your learning preferences in account settings.")));
            $("postFeed").append(empty);
        } else $("postFeed").append(emptyFeed("Start the conversation", "No posts here yet. Share a question, a useful tip, or your study goals."));
        return;
    }
    posts.forEach((post) => {
        const author = person(post.authorId);
        const signature = JSON.stringify([post, author.displayName, author.photoURL, author.level, developer, locale(), state.uid, state.follows?.[post.authorId] === true, state.blocks?.[post.authorId] === true]);
        let entry = cards.get(post.id);
        if (!entry || entry.signature !== signature) {
            releasePrivateMedia(post.id);
            const node = makePost(post);
            node.dataset.viewPost = post.id;
            if (entry) { viewObserver.unobserve(entry.node); entry.node.replaceWith(node); }
            entry = { node, signature };
            cards.set(post.id, entry);
            viewObserver.observe(node);
            node.querySelector("video")?.addEventListener("ended", event => {
                const video = event.target;
                let played = 0;
                for (let index = 0; index < video.played.length; index++) played += video.played.end(index) - video.played.start(index);
                if (video.duration > 0 && played >= video.duration * .95) recordView(post.id, { completed: true });
            });
        }
        const index = displayItems.findIndex(item => item.type === "post" && item.id === post.id);
        if ($("postFeed").children[index] !== entry.node) $("postFeed").insertBefore(entry.node, $("postFeed").children[index] || null);
        paintActivity(post.id);
    });
    displayItems.forEach((item, index) => {
        if (item.type === "post") return;
        const node = item.type === "partner-row" ? partnerRowNode(item.rows)
            : item.type === "course-row" ? courseRowNode(item.rows) : recommendationSection(item.type, item.rows);
        $("postFeed").insertBefore(node, $("postFeed").children[index] || null);
    });
}
function selectContentType(type) {
    contentType = type;
    category = "all";
    groupId = "";
    renderFilters();
    renderFeed();
}
function rowFrom(pool, first, cursor) {
    const rows = [first];
    for (let index = 0; rows.length < 4 && index < pool.length; index++) {
        const candidate = pool[(cursor + index) % pool.length];
        if (!rows.includes(candidate)) rows.push(candidate);
    }
    return rows;
}
function toSlotRows(items) {
    const pool = exploreData?.items || [];
    const partnerPool = pool.filter(item => item.type === "partner");
    const coursePool = pool.filter(item => item.type === "course");
    let partnerCursor = 0;
    let courseCursor = 0;
    return items.map(item => {
        if (item.type === "partner") return { type: "partner-row", rows: rowFrom(partnerPool, item, partnerCursor++) };
        if (item.type === "course") return { type: "course-row", rows: rowFrom(coursePool, item, courseCursor++) };
        return item;
    });
}
function courseRowNode(rows) {
    const section = element("section", "card explore-rail-section partner-row course-row");
    section.dataset.recommendation = "course-row";
    const head = element("div", "partner-row-head");
    const copy = element("div");
    const title = element("h2", "", tr("Find Teacher or Course"));
    title.prepend(icon("school"));
    copy.append(title, element("p", "helper", tr("Discover the best teacher or course that matches your learning goals!")));
    head.append(copy, button(tr("See All") + " \u2192", "text-button", () => {
        selectContentType("course");
        $("postFeed").scrollIntoView({ block: "start", behavior: "instant" });
    }));
    const grid = element("div", "partner-row-grid");
    for (const item of rows) {
        const course = item.course;
        const card = element("article", "partner-card course-card");
        card.dataset.recommendationId = item.id;
        const link = element("a", "course-view", tr("View course") + " \u2192");
        link.href = `tutor-check.html?course=${encodeURIComponent(item.id)}`;
        link.setAttribute("aria-label", `${tr("View course")}: ${course.title}`);
        card.append(element("h3", "", course.title), element("p", "partner-meta", course.teacherName || ""),
            element("p", "course-summary", course.summary || ""), link);
        grid.append(card);
    }
    section.append(head, grid);
    return section;
}
function partnerRowNode(rows) {
    const section = element("section", "card explore-rail-section partner-row");
    section.dataset.recommendation = "partner-row";
    const head = element("div", "partner-row-head");
    const copy = element("div");
    const title = element("h2", "", tr("Find Practice Partner"));
    title.prepend(icon("users"));
    copy.append(title, element("p", "helper", tr("Connect with learners with match your learning goals!")));
    head.append(copy, button(tr("See All") + " \u2192", "text-button", () => {
        selectContentType("partner");
        $("postFeed").scrollIntoView({ block: "start", behavior: "instant" });
    }));
    const grid = element("div", "partner-row-grid");
    for (const item of rows) {
        const card = element("article", "partner-card");
        card.dataset.recommendationId = item.id;
        const top = element("div", "partner-card-top");
        top.append(avatar(item.profile));
        const info = element("div", "partner-card-info");
        info.append(element("h3", "", item.profile.displayName), element("span", "partner-match", tr("{score}% Match", { score: item.matchingScore })));
        top.append(info);
        const skill = (item.practice?.skills || [])[0] || "";
        const meta = [item.practice?.level || item.profile.level, skill].filter(Boolean).map(value => tr(value)).join(" \u2022 ");
        const connect = element("a", "partner-connect", tr("Connect"));
        connect.href = `message.html?to=${encodeURIComponent(item.id)}`;
        connect.setAttribute("aria-label", `${tr("Connect")}: ${item.profile.displayName}`);
        card.append(top, element("p", "partner-meta", meta), connect);
        grid.append(card);
    }
    section.append(head, grid);
    return section;
}
function recommendationSection(type, rows) {
    const partner = type === "partner";
    const section = element("section", "card explore-rail-section");
    section.dataset.recommendation = type;
    const heading = element("div", "explore-rail-heading");
    const copy = element("div");
    const title = element("h2", "", tr(partner ? "Find Practice Partner" : "Find Teacher or Course"));
    title.prepend(icon(partner ? "users" : "school"));
    copy.append(title, element("p", "helper", tr(partner ? "Connect with learners who share your practice preferences." : "Discover courses matched to your learning interests.")));
    heading.append(copy, button(tr("See all"), "text-button", () => {
        selectContentType(type);
        $("postFeed").scrollIntoView({ block: "start", behavior: "instant" });
        document.querySelector(`[data-content-type="${type}"]`).focus({ preventScroll: true });
    }));
    const rail = element("div", "explore-card-rail");
    rail.tabIndex = 0;
    rail.setAttribute("role", "group");
    rail.setAttribute("aria-label", title.textContent);
    for (const item of rows) {
        const card = element("article", "explore-mini-card");
        card.dataset.recommendationId = item.id;
        if (partner) {
            const profile = element("a", "explore-partner-profile");
            profile.href = `profile.html?uid=${encodeURIComponent(item.id)}`;
            profile.append(avatar(item.profile), element("h3", "", item.profile.displayName));
            const match = element("p", "explore-match", tr("{score}% practice match", { score: item.matchingScore }));
            const explanation = tr("Based on eight survey preferences: goals, target level, partner age, partner gender, learning style, test timeline, skills and practice time. Missing answers score zero.");
            match.title = explanation;
            const connect = element("a", "primary-button", tr("Connect"));
            connect.href = `message.html?to=${encodeURIComponent(item.id)}`;
            connect.setAttribute("aria-label", `${tr("Connect")}: ${item.profile.displayName}`);
            card.append(profile, match,
                element("p", "helper", [item.practice?.level || item.profile.level, ...(item.practice?.skills || []), ...(item.practice?.goals || [])].filter(Boolean).map(value => tr(value)).join(" \u00b7 ")),
                connect);
        } else {
            const course = item.course;
            const picture = element("div", "explore-course-picture");
            const url = safeMediaURL(course.coverURL || (course.previewType === "image" ? course.previewURL : ""));
            if (url) {
                const image = element("img");
                image.src = url;
                image.alt = course.title;
                image.loading = "lazy";
                image.addEventListener("error", () => image.replaceWith(icon("school")), { once: true });
                picture.append(image);
            } else picture.append(icon("school"));
            const link = element("a", "primary-button", tr("View course"));
            link.href = `tutor-check.html?course=${encodeURIComponent(item.id)}`;
            link.setAttribute("aria-label", `${tr("View course")}: ${course.title}`);
            card.append(picture, element("h3", "", course.title), element("p", "helper", course.teacherName || ""),
                element("p", "helper", course.summary || ""),
                element("p", "explore-course-price", new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(course.price)), link);
        }
        rail.append(card);
    }
    section.append(heading, rail);
    return section;
}
function clampText(body, picture) {
    unclampText(body);
    if (body.offsetHeight <= picture.offsetHeight) return false;
    const style = getComputedStyle(body);
    const lineHeight = parseFloat(style.lineHeight) || parseFloat(style.fontSize) * 1.4;
    body.style.display = "-webkit-box";
    body.style.webkitBoxOrient = "vertical";
    body.style.overflow = "hidden";
    body.style.webkitLineClamp = String(Math.max(1, Math.floor(picture.offsetHeight / lineHeight)));
    return true;
}
function unclampText(body) {
    body.style.webkitLineClamp = "";
    body.style.display = "";
    body.style.overflow = "";
}
function buildGallery(post) {
    if (post.visibility === "friends" || post.mediaType !== "image" || !post.mediaGallery) return null;
    const urls = [post.mediaURL, ...Object.keys(post.mediaGallery).sort().map((key) => post.mediaGallery[key]?.mediaURL)]
        .map(safeMediaURL).filter(Boolean).slice(0, 4);
    if (urls.length < 2) return null;
    const gallery = element("div", `post-gallery count-${urls.length}`);
    urls.forEach((url) => {
        const image = element("img", "post-gallery-item");
        image.src = url;
        image.alt = tr("Community post attachment");
        image.loading = "lazy";
        gallery.append(image);
    });
    return gallery;
}
function makePost(post) {
    const node = element("article", "card post-card");
    node.id = `post-${post.id}`;
    const header = element("header", "post-header");
    const author = person(post.authorId);
    const copy = element("div", "post-author");
    const authorName = element("div", "post-author-name");
    const authorLink = element("a", "", author.displayName);
    authorLink.href = `profile.html?uid=${encodeURIComponent(post.authorId)}`;
    if (embeddedProfile) authorLink.target = "_top";
    authorName.append(authorLink);
    authorName.append(element("span", "learner-badge", author.level ? tr("Level {level}", { level: author.level }) : tr("English learner")));
    const time = element("time", "post-time", relativeTime(post.createdAt, Date.now(), locale()));
    if (Number.isFinite(post.createdAt)) time.dateTime = new Date(post.createdAt).toISOString();
    if (post.updatedAt) time.append(document.createTextNode(` (${tr("edited")})`));
    copy.append(authorName, time);
    copy.append(element("span", "post-audience", tr(post.visibility === "friends" ? "Friends only" : "Public")));
    header.append(avatar(author), copy, element("span", `category-badge category-${post.category}`, tr(CATEGORIES[post.category] || "Post")));
    if (post.practice) header.append(element("span", "practice-badge", `${tr("Open to practice")} · ${post.practice.minutes} ${tr("min")}`));
    if (state.uid && post.authorId !== state.uid && !state.blocks?.[post.authorId]) {
        const followed = state.follows?.[post.authorId] === true;
        header.append(button(tr(followed ? "Following" : "Follow"), followed ? "secondary-button post-follow" : "primary-button post-follow", () => updateFollow(post.authorId, !followed)));
    }
    if (state.uid) {
        const menu = element("details", "post-menu");
        const summary = element("summary");
        summary.setAttribute("aria-label", tr("Post actions"));
        summary.append(icon("dots-vertical"));
        const actions = element("div", "post-menu-content");
        if (post.authorId === state.uid) actions.append(button(tr("Edit"), "", () => editPost(post)));
        else {
            actions.append(button(tr("Report"), "", () => reportContent(post.id, "post", post.id)));
            const blocked = state.blocks?.[post.authorId] === true;
            actions.append(button(tr(blocked ? "Unblock" : "Block account"), "", () => {
                if (blocked) updateBlock(post.authorId, false);
                else confirmBlock(post.authorId);
            }));
        }
        if (post.authorId === state.uid || (developer && post.visibility !== "friends")) actions.append(button(tr("Remove"), "", () => {
            deleteId = post.id;
            $("deleteError").hidden = true;
            $("deleteDialog").showModal();
        }));
        menu.append(summary, actions);
        header.append(menu);
    }
    const text = element("div", "post-text");
    const mainRow = element("div", "post-main");
    if (post.postLayout === "graphic") mainRow.classList.add("layout-graphic");
    mainRow.append(text);
    node.append(header, mainRow);
    const body = element("p", "post-body");
    const full = post.body || "";
    const expanded = expandedPosts.has(post.id);
    const sideLayout = post.mediaType === "image" && post.postLayout !== "graphic" && !post.mediaGallery && Boolean(safeMediaURL(post.mediaURL));
    body.textContent = sideLayout || expanded || full.length <= 240 ? full : `${full.slice(0, 240)}...`;
    text.append(body);
    if (sideLayout) {
        const more = button(tr("See more"), "text-button", () => {
            const open = more.getAttribute("aria-expanded") === "true";
            const picture = node.querySelector(".post-media");
            if (open) {
                more.setAttribute("aria-expanded", "false");
                more.textContent = tr("See more");
                if (picture) clampText(body, picture);
            } else {
                more.setAttribute("aria-expanded", "true");
                more.textContent = tr("Show Less");
                unclampText(body);
            }
        });
        more.hidden = true;
        more.setAttribute("aria-expanded", "false");
        text.append(more);
        requestAnimationFrame(() => {
            const picture = node.querySelector(".post-media");
            if (!picture || !body.isConnected) return;
            more.hidden = !clampText(body, picture);
        });
    } else if (full.length > 240) {
        const more = button(tr(expanded ? "Show Less" : "See more"), "text-button", () => {
            const wasExpanded = expandedPosts.has(post.id);
            if (wasExpanded) expandedPosts.delete(post.id); else expandedPosts.add(post.id);
            body.textContent = wasExpanded ? `${full.slice(0, 240)}...` : full;
            more.textContent = tr(wasExpanded ? "See more" : "Show Less");
            more.setAttribute("aria-expanded", String(!wasExpanded));
        });
        more.setAttribute("aria-expanded", String(expanded));
        text.append(more);
    }
    if (post.groupId) text.append(button(tr(GROUPS.find((group) => group.id === post.groupId)?.name || ""), "text-button post-group-link", () => chooseGroup(post.groupId)));
    const multiMedia = buildGallery(post);
    if (multiMedia) mainRow.append(multiMedia);
    const url = multiMedia ? "" : safeMediaURL(post.mediaURL);
    if (url) {
        const media = element(post.mediaType === "video" ? "video" : "img", "post-media");
        if (post.mediaType !== "video") formatFeedImage(media, post);
        if (post.visibility === "friends") {
            const entry = { controller: new AbortController(), url: "" };
            privateMedia.set(post.id, entry);
            loadPrivateMedia(post, entry.controller.signal).then((blob) => {
                if (privateMedia.get(post.id) !== entry) return;
                entry.url = URL.createObjectURL(blob);
                media.src = entry.url;
            }).catch((error) => {
                if (error.name === "AbortError") return;
                media.replaceWith(element("p", "form-error", tr("This attachment could not load.")));
                console.error("[Community] Private attachment failed:", error);
            });
        } else media.src = url;
        if (post.mediaType === "video") { media.controls = true; media.preload = "metadata"; media.playsInline = true; }
        else { media.alt = tr("Community post attachment"); media.loading = "lazy"; }
        media.addEventListener("error", () => {
            media.replaceWith(element("p", "form-error", tr("This attachment could not load.")));
        }, { once: true });
        mainRow.append(media);
    }
    const actions = element("div", "post-actions");
    const like = button("", "", () => perform(like, () => setPostLike(post.id, !activity.get(post.id)?.likes[state.uid])));
    like.dataset.like = post.id;
    like.setAttribute("aria-label", tr("Like post"));
    const comments = button("", "", () => {
        if (openedComments.has(post.id)) openedComments.delete(post.id); else openedComments.add(post.id);
        panel.hidden = !openedComments.has(post.id);
        comments.setAttribute("aria-expanded", String(!panel.hidden));
        if (!panel.hidden) panel.querySelector("input").focus();
    });
    comments.dataset.comments = post.id;
    comments.setAttribute("aria-expanded", String(openedComments.has(post.id)));
    const share = button(tr("Share"), "", () => sharePost(post, share));
    share.replaceChildren(icon("share-3"), element("span", "action-label", tr("Share")));
    const actionKey = post.visibility === "friends" ? `private:${post.authorId}:${post.id}` : post.id;
    const saved = Boolean(exploreData?.actions[actionKey]?.save);
    const save = button(tr(saved ? "Saved" : "Save"), "", () => perform(save, async () => {
        if (!exploreData) throw new Error(tr("Load recommendations before saving preferences."));
        const enabled = !exploreData?.actions[actionKey]?.save, version = authVersion;
        await recordExploreInteraction(post.id, "save", enabled);
        if (version !== authVersion || !exploreData) return;
        (exploreData.actions[actionKey] ||= {}).save = enabled;
        save.querySelector(".action-label").textContent = tr(enabled ? "Saved" : "Save");
        save.setAttribute("aria-pressed", String(enabled));
    }));
    save.setAttribute("aria-pressed", String(saved));
    save.disabled = !state.uid || !exploreData;
    save.replaceChildren(icon("bookmark"), element("span", "action-label", tr(saved ? "Saved" : "Save")));
    if (post.postType === "quiz" && post.quiz) {
        const quizBox = element("div", "quiz-card");
        quizBox.append(element("span", "quiz-badge", `${tr("Quick Quiz")} · ${post.quiz.level}`));
        const choices = element("div", "quiz-choices");
        const explanation = element("p", "quiz-explanation", post.quiz.explanation || "");
        explanation.hidden = true;
        const note = element("p", "quiz-note");
        note.setAttribute("role", "status");
        const reveal = (chosen) => {
            quizBox.dataset.answered = "1";
            choices.querySelectorAll(".quiz-choice").forEach((node, position) => {
                node.disabled = true;
                if (position === post.quiz.correct) node.classList.add("correct");
                else if (position === chosen) node.classList.add("wrong");
            });
            explanation.hidden = !explanation.textContent;
        };
        const showResults = (answers) => {
            const entries = Object.values(answers || {});
            const total = entries.length;
            const mine = answers?.[state.uid];
            choices.querySelectorAll(".quiz-choice").forEach((node, position) => {
                const count = entries.filter(entry => entry.choice === position).length;
                let share = node.querySelector(".quiz-share");
                if (!share) { share = element("span", "quiz-share"); node.append(share); }
                share.textContent = `${total ? Math.round(count / total * 100) : 0}%`;
            });
            note.textContent = tr("{count} answered", { count: total });
            if (mine) reveal(mine.choice);
        };
        post.quiz.options.forEach((text, index) => {
            choices.append(button(text, "quiz-choice", async () => {
                if (quizBox.dataset.answered || !state.uid) return;
                reveal(index);
                try {
                    await answerQuiz(post.id, index, index === post.quiz.correct);
                    showResults(await loadQuizAnswers(post.id));
                } catch (error) {
                    console.error("[Community] Quiz answer failed:", error);
                    note.textContent = tr("Could not save your answer.");
                }
            }));
        });
        quizBox.append(choices, explanation, note);
        text.append(quizBox);
        if (state.uid) loadQuizAnswers(post.id).then(showResults).catch(() => {});
    }
    if (post.keywords?.length) text.append(element("p", "post-keywords", post.keywords.join(", ")));
    actions.append(like, comments, save, share);
    const panel = element("section", "comments");
    panel.hidden = !openedComments.has(post.id);
    panel.setAttribute("aria-label", tr("Comments"));
    panel.append(element("div", "comment-list"));
    const form = element("form", "comment-form");
    const input = element("input");
    input.id = `comment-${post.id}`;
    input.maxLength = 2000;
    input.required = true;
    input.value = commentDrafts.get(post.id) || "";
    input.placeholder = tr("Write a comment...");
    input.addEventListener("input", () => commentDrafts.set(post.id, input.value));
    const label = element("label", "", tr("Add a comment"));
    label.htmlFor = input.id;
    const send = element("button", "secondary-button", tr("Reply"));
    send.type = "submit";
    const errorNode = element("p", "form-error");
    errorNode.setAttribute("role", "alert");
    errorNode.hidden = true;
    form.append(label, input, send, errorNode);
    form.addEventListener("submit", async (event) => {
        event.preventDefault();
        if (!state.uid) return showError(new Error(tr("Sign in to take part in the community.")), errorNode);
        if (!state.connected || pending.has(post.id)) return showError(new Error(tr("You are offline or a reply is still sending.")), errorNode);
        pending.add(post.id);
        send.disabled = true;
        errorNode.hidden = true;
        try {
            await addComment(post.id, input.value);
            input.value = "";
            commentDrafts.delete(post.id);
            $("liveStatus").textContent = tr("Comment posted.");
        } catch (error) { showError(error, errorNode); }
        finally { pending.delete(post.id); send.disabled = false; }
    });
    panel.append(form, element("p", "helper", tr("Showing the latest 100 comments.")));
    node.append(actions, panel);
    return node;
}
function paintActivity(id) {
    const entry = cards.get(id);
    if (!entry) return;
    const data = activity.get(id) || { likes: {}, comments: {} };
    const like = entry.node.querySelector("[data-like]");
    const liked = Boolean(data.likes[state.uid]);
    like.replaceChildren(icon(liked ? "heart-filled" : "heart"), document.createTextNode(String(Object.keys(data.likes).length)));
    like.setAttribute("aria-pressed", String(liked));
    like.setAttribute("aria-label", tr(liked ? "Unlike post" : "Like post"));
    const toggle = entry.node.querySelector("[data-comments]");
    toggle.replaceChildren(icon("message-circle"), document.createTextNode(String(Object.keys(data.comments).length)));
    toggle.setAttribute("aria-label", tr("Comments"));
    const list = entry.node.querySelector(".comment-list");
    const signature = JSON.stringify([data.comments, state.profiles, state.profile, state.blocks, locale()]);
    if (list.dataset.signature === signature) return;
    list.dataset.signature = signature;
    list.replaceChildren();
    Object.entries(data.comments).filter(([, comment]) => !state.blocks?.[comment.authorId])
        .sort((a, b) => a[1].createdAt - b[1].createdAt).forEach(([commentId, comment]) => {
        const row = element("div", "comment");
        const copy = element("div", "comment-copy");
        copy.append(element("strong", "", person(comment.authorId).displayName), element("p", "", comment.body), element("small", "post-time", relativeTime(comment.createdAt, Date.now(), locale())));
        row.append(avatar(person(comment.authorId)), copy);
        const controls = element("div", "comment-controls");
        if (comment.authorId !== state.uid && state.uid) {
            controls.append(button(tr("Report"), "text-button", () => reportContent(id, "comment", commentId)));
            const blocked = state.blocks?.[comment.authorId] === true;
            controls.append(button(tr(blocked ? "Unblock" : "Block account"), "text-button", () => {
                if (blocked) updateBlock(comment.authorId, false);
                else confirmBlock(comment.authorId);
            }));
        }
        if (comment.authorId === state.uid || developer) {
            const remove = button(tr("Remove"), "text-button", () => perform(remove, () => deleteComment(id, commentId), tr("Comment removed.")));
            controls.append(remove);
        }
        if (controls.childElementCount) row.append(controls);
        list.append(row);
    });
}
async function sharePost(post, target) {
    const url = new URL(embeddedProfile ? "social.html" : location.href, location.href);
    url.hash = `post-${post.id}`;
    try {
        if (navigator.share) await navigator.share({ title: post.title, url: url.href });
        else {
            await navigator.clipboard.writeText(url.href);
            target.querySelector(".action-label").textContent = tr("Link copied");
            setTimeout(() => { target.replaceChildren(icon("share-3"), element("span", "action-label", tr("Share"))); }, 2000);
        }
        $("liveStatus").textContent = tr("Post link shared.");
        await recordExploreInteraction(post.id, "share");
    } catch (error) { if (error.name !== "AbortError") showError(error); }
}
function startComposer(value) {
    if (publishing) return;
    if (!state.uid) return showError(new Error(tr("Sign in to take part in the community.")));
    if (value === "announcements" && !developer) value = "tips";
    if (!editingId) composerCategory = value;
    $("postBody").focus();
}
function checkExtraFiles(selectedFiles, mediaKind) {
    const extras = selectedFiles.slice(1);
    if (!extras.length) return [];
    if (mediaKind !== "image" || $("postVisibility").value === "friends") throw new Error("Multiple attachments must be pictures on a public post.");
    if (selectedFiles.length > 4) throw new Error("Choose up to 4 pictures.");
    for (const extra of extras) if (validateMediaFile(extra) !== "image") throw new Error("Choose pictures only for multiple attachments.");
    return extras;
}
function clearPreview() {
    if (previewURL) URL.revokeObjectURL(previewURL);
    previewURL = "";
    extraPreviewURLs.forEach((url) => URL.revokeObjectURL(url));
    extraPreviewURLs = [];
    extraFiles = [];
    file = null;
    mediaValidationPending = false;
    $("mediaInput").value = "";
    $("mediaPreview").replaceChildren();
    $("mediaPreview").hidden = true;
    $("imageFraming").hidden = true;
    resetImageFraming();
}
function updatePublishAvailability() {
    $("publishButton").disabled = !state.uid || state.loading || !state.connected || publishing || mediaValidationPending;
    $("postKeywords").querySelectorAll("input").forEach(input =>
        input.disabled = !state.uid || publishing || (!input.checked && composerKeywords.length >= 3));
}
function updateComposerUI() {
    const body = $("postBody");
    $("composerCount").textContent = `${body.value.length} / ${body.maxLength}`;
    $("composerCount").dataset.limit = body.value.length >= body.maxLength * .9 ? "near" : "";
    $("postVisibility").disabled = !state.uid || publishing || Boolean(editingId);
    $("postVisibilityIcon").className = `ti ti-${$("postVisibility").value === "friends" ? "lock" : "world"}`;
    document.querySelectorAll(".composer-tools button[data-tooltip]").forEach((tool) => {
        tool.dataset.tooltip = tr(tool.querySelector("[data-i18n]").dataset.i18n);
    });
    $("postVisibilityHint").textContent = tr(editingId
        ? "Audience cannot be changed after publishing. Create a new post instead."
        : $("postVisibility").value === "friends"
            ? "Only you and friends with accepted message connections can read this post."
            : "Sign in to read public posts and participate.");
    updatePublishAvailability();
}
function readQuiz() {
    if (!$("quizToggle").checked) return null;
    const slots = [...document.querySelectorAll(".quiz-option")].map(input => input.value.trim());
    const correctSlot = Number(document.querySelector('input[name="quizCorrect"]:checked')?.value ?? 0);
    const kept = slots.map((text, index) => ({ text, index })).filter(option => option.text);
    const correct = kept.findIndex(option => option.index === correctSlot);
    return { question: $("quizQuestion").value.trim(), options: kept.map(option => option.text), correct,
        explanation: $("quizExplanation").value.trim(), level: $("quizLevel").value };
}
function readPractice() {
    if (!$("practiceToggle").checked) return null;
    return { topic: $("practiceTopic").value, method: $("practiceMethod").value, minutes: Number($("practiceMinutes").value) };
}
function resetComposer() {
    $("postForm").reset();
    $("quizFields").hidden = true;
    $("practiceFields").hidden = true;
    editingId = null;
    clearPreview();
    $("editingHint").hidden = true;
    $("composerError").hidden = true;
    $("publishLabel").textContent = tr("Create Post");
    composerCategory = "tips";
    composerGroupId = "";
    composerKeywords = [];
    renderKeywordChoices();
    $("attachButton").disabled = !state.uid;
    updateComposerUI();
}
function editPost(post) {
    if (publishing) return;
    resetComposer();
    editingId = post.id;
    $("postBody").value = post.body;
    composerCategory = post.category;
    composerGroupId = post.groupId || "";
    $("postVisibility").value = post.visibility || "public";
    $("postGraphic").checked = post.postLayout === "graphic";
    $("quizToggle").checked = post.postType === "quiz";
    composerKeywords = Array.isArray(post.keywords) ? [...post.keywords] : [];
    renderKeywordChoices();
    if (post.mediaType === "image" && post.mediaURL) {
        $("imageFit").value = post.imageFit || "cover";
        $("imageY").value = post.imageY ?? 50;
        $("imageFraming").hidden = false;
        const existing = document.getElementById(`post-${post.id}`)?.querySelector("img.post-media");
        if (existing) {
            const preview = element("img");
            preview.alt = tr("Attachment preview");
            formatFeedImage(preview, post);
            const show = () => {
                if (editingId !== post.id || !existing.getAttribute("src")) return;
                preview.src = existing.src;
                $("mediaPreview").replaceChildren(preview);
                $("mediaPreview").hidden = false;
            };
            show();
            existing.addEventListener("load", show, { once: true });
        }
        updateImageFraming();
    }
    $("editingHint").hidden = false;
    $("attachButton").disabled = true;
    $("publishLabel").textContent = tr("Save changes");
    startComposer(post.category);
    updateComposerUI();
    $("postForm").scrollIntoView({ block: "center", behavior: "instant" });
}
const subscriptions = new Map();
let stopProfileDetails;
let profileDetails = {};
function renderProfileCard() {
    if (embeddedProfile) return;
    const signedIn = Boolean(state.uid);
    const profile = person(state.uid);
    const name = signedIn ? resolveDisplayName(state.user, state.profile) : tr("Your profile");
    const href = signedIn ? "profile.html" : "signup.html";
    const portrait = $("exploreProfileAvatar");
    portrait.replaceChildren(avatar(signedIn ? profile : { displayName: tr("Your profile"), photoURL: "" }));
    portrait.href = href;
    portrait.setAttribute("aria-label", tr(signedIn ? "View your profile" : "Sign in"));
    const nameLink = $("exploreProfileName");
    nameLink.textContent = name;
    nameLink.title = name;
    nameLink.href = href;
    $("exploreProfileBio").textContent = signedIn ? profileDetails.bio || tr("Add a bio to introduce yourself.") : tr("Sign in to connect with other learners.");
    const location = signedIn ? profileDetails.location || state.profiles[state.uid]?.nationality || "" : "";
    $("exploreProfileLocation").textContent = location;
    $("exploreProfileLocation").hidden = !location;
    const level = $("exploreProfileLevel");
    level.replaceChildren(element("span", "", [signedIn && profile.level ? profile.level : "", tr("English Learner")].filter(Boolean).join(" \u2022 ")));
    level.hidden = false;
    $("exploreProfileLink").href = href;
    $("exploreProfileLink").textContent = tr(signedIn ? "View Profile" : "Sign in");
    const interests = signedIn ? String(profileDetails.interests || "").split(",").map((value) => value.trim()).filter(Boolean).slice(0, 6) : [];
    $("profileInterests").replaceChildren(...interests.map((value) => element("span", "profile-chip", `#${value.replace(/\s+/g, "")}`)));
    $("profileInterestsSection").hidden = !interests.length;
    const preferences = signedIn ? exploreData?.preferences : null;
    const goal = [preferences?.goals?.[0], preferences?.styles?.[0]].filter(Boolean).join(" - ");
    $("profileGoal").textContent = goal || (signedIn ? tr("Not set yet") : "\u2013");
    $("profileGoalSection").hidden = false;
    $("exploreProfileLink").textContent = tr(signedIn ? "View your profile" : "Sign in");
    $("manageBlocks").hidden = !signedIn || embeddedProfile;
}
function reportContent(postId, targetType, targetId) {
    if (!state.uid) return showError(new Error(tr("Sign in to take part in the community.")));
    if (!state.connected) return showError(new Error(tr("You are offline. Reconnect before making changes.")));
    reportTarget = { postId, targetType, targetId };
    $("reportError").hidden = true;
    $("reportReason").value = "spam";
    $("reportDialog").showModal();
}
// Follow or unfollow, then reload the Explore feed so the Following tab reflects it.
async function updateFollow(uid, enabled) {
    if (!state.connected) return showError(new Error(tr("You are offline. Reconnect before making changes.")));
    try {
        await setCommunityFollow(uid, enabled);
        $("liveStatus").textContent = tr(enabled ? "Followed." : "Unfollowed.");
        loadExplore(true);
    } catch (error) {
        showError(error);
    }
}
async function updateBlock(uid, blocked) {
    if (!state.uid) return showError(new Error(tr("Sign in to take part in the community.")));
    if (!state.user?.emailVerified) return showError(new Error(tr("Verify your email before participating.")));
    if (!state.connected) return showError(new Error(tr("You are offline. Reconnect before making changes.")));
    try {
        await setCommunityBlock(uid, blocked);
        $("liveStatus").textContent = tr(blocked ? "Account blocked." : "Account unblocked.");
        $("blockDialog").close();
    } catch (error) { showError(error, $("blockError")); }
}
function confirmBlock(uid) {
    if (uid === state.uid) return;
    blockTarget = uid;
    $("blockTitle").textContent = tr("Block this account?");
    $("blockDescription").textContent = tr("Their posts will be hidden from your community feed, and neither of you can interact with the other's content.");
    $("blockError").hidden = true;
    $("confirmBlock").textContent = tr("Block account");
    $("blockDialog").showModal();
}
function renderBlockedAccounts() {
    const list = $("blockedAccounts");
    if (!list) return;
    const uids = Object.keys(state.blocks || {}).filter((uid) => state.blocks[uid] === true);
    list.replaceChildren(...uids.map((uid) => {
        const row = element("div", "blocked-account-row");
        row.append(element("span", "", person(uid).displayName));
        row.append(button(tr("Unblock"), "secondary-button", () => updateBlock(uid, false)));
        return row;
    }));
    $("blockedEmpty").hidden = uids.length > 0;
}
function renderModerationQueue(reports) {
    const queue = $("moderationReports");
    const entries = Object.entries(reports || {}).filter(([, report]) => report?.status === "open")
        .sort((a, b) => (b[1].createdAt || 0) - (a[1].createdAt || 0));
    queue.replaceChildren(...entries.map(([reportId, report]) => {
        const card = element("article", "moderation-report");
        const heading = element("div", "moderation-report-heading");
        heading.append(element("strong", "", tr(report.targetType === "comment" ? "Comment" : "Post")));
        const reasonLabel = ({ spam: "Spam", harassment: "Harassment or bullying", inappropriate: "Inappropriate content", scam: "Scam or misleading content", other: "Other" })[report.reason] || "Other";
        heading.append(element("span", "category-badge", tr(reasonLabel)));
        const excerpt = element("p", "", report.excerpt || "");
        const meta = element("p", "helper", tr("Reported account: {name}", { name: person(report.targetAuthorId).displayName }));
        const actions = element("div", "moderation-actions");
        actions.append(button(tr("Dismiss"), "secondary-button", () => resolveReport(reportId, "dismiss")));
        actions.append(button(tr("Remove reported content"), "text-button", () => {
            moderationTarget = reportId;
            $("moderationDialog").showModal();
        }));
        card.append(heading, excerpt, meta, actions);
        return card;
    }));
    $("moderationEmpty").hidden = entries.length > 0;
    $("moderationError").hidden = true;
}
async function resolveReport(reportId, action) {
    if (!state.user || !developer) return;
    const buttonNode = $("confirmModeration");
    if (action === "remove") buttonNode.disabled = true;
    try {
        const functions = getFunctions(state.user.app, "asia-southeast1");
        await httpsCallable(functions, "moderateCommunityReport")({ reportId, action });
        if (action === "remove") $("moderationDialog").close();
        $("liveStatus").textContent = tr("Report resolved.");
    } catch (error) {
        $("moderationError").textContent = `${tr("Moderation action could not be completed.")} ${error.message || ""}`;
        $("moderationError").hidden = false;
    } finally {
        if (action === "remove") buttonNode.disabled = false;
    }
}
function syncModerationQueue() {
    const shouldSubscribe = Boolean(state.uid && developer && !embeddedProfile);
    if (!shouldSubscribe) {
        moderationStop?.();
        moderationStop = null;
        moderationUid = null;
        $("moderationQueue").hidden = true;
        $("moderationReports").replaceChildren();
        return;
    }
    if (moderationStop && moderationUid === state.uid) return;
    moderationStop?.();
    moderationUid = state.uid;
    $("moderationQueue").hidden = false;
    $("moderationError").hidden = true;
    moderationStop = onValue(query(ref(db, "community_reports"), orderByChild("status"), equalTo("open"), limitToLast(100)), (snapshot) => {
        renderModerationQueue(snapshot.val() || {});
    }, (error) => {
        $("moderationError").textContent = `${tr("Report queue could not load. Refresh to retry.")} ${error.message || ""}`;
        $("moderationError").hidden = false;
    });
}
function renderIdentity() {
    renderProfileCard();
    if (profileAuthor) {
        $("postForm").hidden = state.uid !== profileAuthor;
        if (embeddedProfile) $("communityStatus").hidden = true;
    }
    const name = state.uid ? resolveDisplayName(state.user, state.profile) : "";
    $("welcomeTitle").textContent = name ? tr("Welcome, {name}!", { name }) : tr("Welcome to Quick Check Explore!");
    $("welcomeCopy").textContent = state.uid
        ? tr("Share your progress, ask questions, and connect with learners on the same journey.")
        : tr("Connect, share, and grow together with other English learners. Ask questions, get tips, and find your study buddies!");
    $("composerAvatar").replaceWith(Object.assign(avatar(person(state.uid)), { id: "composerAvatar" }));
    $("postBody").placeholder = name ? tr("What would you like to share about English today, {name}?...", { name }) : tr("Share something with the community...");
    const level = person(state.uid).level;
    $("buddyCopy").textContent = level
        ? tr("Find learners at level {level} and plan your next practice session together.", { level })
        : tr("Find the perfect study buddy based on your goals and learning level.");
    if (!publishing) $("publishLabel").textContent = tr(editingId ? "Save changes" : "Create Post");
    updateComposerUI();
    if (!syncError) {
        $("communityStatus").textContent = tr(!state.uid ? "Sign in to take part in the community." : state.loading ? "Loading your community..." : state.connected ? "You're connected to the community." : "You are offline. Reconnect before making changes.");
        $("communityStatus").dataset.state = state.connected || !state.uid ? "" : "error";
        $("communityStatus").hidden = Boolean(state.uid) && state.connected && !state.loading;
    }
}
const unsubscribe = subscribeCommunity(async (next) => {
    const accountChanged = state.uid !== next.uid;
    state = next;
    if (accountChanged) {
        syncError = false;
        const version = ++authVersion;
        exploreRequest++; exploreData = null; setExploreBusy(false); lastExploreRefresh = 0;
        viewedPosts.clear(); visiblePosts.clear(); viewObserver.disconnect();
        $("exploreControls").hidden = embeddedProfile || !next.uid;
        stopProfileDetails?.();
        stopProfileDetails = null;
        profileDetails = {};
        $("exploreProfileError").hidden = true;
        if (next.uid && !embeddedProfile) {
            stopProfileDetails = onValue(ref(db, `community_profiles/${next.uid}`), (snapshot) => {
                if (version !== authVersion) return;
                profileDetails = snapshot.val() || {};
                renderProfileCard();
            }, (error) => {
                if (version !== authVersion) return;
                profileDetails = {};
                console.error("[Community] Profile card could not sync:", error);
                $("exploreProfileError").textContent = tr("Your profile details could not load. Refresh to retry.");
                $("exploreProfileError").hidden = false;
                renderProfileCard();
            });
        }
        subscriptions.forEach((stop) => stop());
        subscriptions.clear();
        activity.clear();
        privateMedia.forEach((_, id) => releasePrivateMedia(id));
        cards.clear();
        $("postFeed").replaceChildren();
        openedComments.clear();
        commentDrafts.clear();
        expandedPosts.clear();
        resetComposer();
        developer = false;
        if (next.user) {
            try {
                const token = await next.user.getIdTokenResult();
                if (version !== authVersion) return;
                developer = token.claims.role === "developer" && next.user.email === "quickcheck.edu@gmail.com" && next.user.emailVerified;
            } catch (error) { showError(error); }
        }
    }
    renderIdentity();
    renderBlockedAccounts();
    syncModerationQueue();
    updatePublishAvailability();
    $("postBody").disabled = !state.uid;
    $("attachButton").disabled = !state.uid || Boolean(editingId) || publishing;
    Object.entries(state.posts).forEach(([id, post]) => {
        if (post.deletedAt || subscriptions.has(id)) return;
        const version = authVersion;
        subscriptions.set(id, subscribePostActivity(id, (data) => {
            if (version !== authVersion) return;
            activity.set(id, data);
            paintActivity(id);
            if ($("postSort").value === "popular") renderFeed();
        }, showError));
    });
    subscriptions.forEach((stop, id) => {
        if (!state.posts[id] || state.posts[id].deletedAt) {
            stop();
            subscriptions.delete(id);
            activity.delete(id);
            cards.get(id)?.node.remove();
            releasePrivateMedia(id);
            cards.delete(id);
        }
    });
    renderPeople();
    renderFeed();
    if (accountChanged && next.uid && !embeddedProfile) loadExplore(true);
    const linked = document.getElementById(location.hash.slice(1));
    if (linked?.classList.contains("post-card") && !linked.dataset.linkOpened) {
        linked.dataset.linkOpened = "true";
        linked.scrollIntoView({ block: "center", behavior: "instant" });
    }
}, (error) => {
    syncError = true;
    showError(new Error(`${tr("Community sync failed. Refresh to retry.")} ${error.message || ""}`));
    $("postFeed").setAttribute("aria-busy", "false");
    renderFeed();
});

document.querySelectorAll("[data-filter]").forEach((node) => node.addEventListener("click", () => {
    category = node.dataset.filter;
    renderFilters();
    renderFeed();
}));
document.querySelectorAll("[data-content-type]").forEach(node => node.addEventListener("click", () => selectContentType(node.dataset.contentType)));
document.querySelectorAll("[data-explore-mode]").forEach(node => node.addEventListener("click", async () => {
    if (exploreBusy || node.dataset.exploreMode === exploreMode) return;
    exploreMode = node.dataset.exploreMode;
    exploreData = null;
    document.querySelectorAll("[data-explore-mode]").forEach(button => button.setAttribute("aria-pressed", String(button.dataset.exploreMode === exploreMode)));
    await loadExplore(true);
}));
$("refreshExplore").addEventListener("click", () => {
    if (Date.now() - lastExploreRefresh < 60000) {
        $("exploreStatus").textContent = tr("Wait one minute between recommendation refreshes.");
        return;
    }
    loadExplore();
});
document.querySelectorAll("[data-compose]").forEach((node) => node.addEventListener("click", () => startComposer(node.dataset.compose)));
$("postBody").addEventListener("focus", updateComposerUI);
$("postBody").addEventListener("input", updateComposerUI);
$("postVisibility").addEventListener("change", () => {
    updateComposerUI();
    updateImageFraming();
});
$("postSort").addEventListener("change", renderFeed);
document.querySelectorAll("[data-hashtag]").forEach((chip) => chip.addEventListener("click", () => {
    $("exploreSearch").value = `#${chip.dataset.hashtag}`;
    $("exploreSearch").dispatchEvent(new Event("input"));
}));
$("clearGroup").addEventListener("click", () => { groupId = ""; renderFilters(); renderFeed(); });
$("viewPeople").addEventListener("click", () => openPeople("online"));
$("findBuddy").addEventListener("click", () => openPeople("buddies"));
$("manageBlocks").addEventListener("click", () => {
    renderBlockedAccounts();
    $("blockedDialog").showModal();
});
$("reportForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!reportTarget) return;
    const submit = $("submitReport");
    submit.disabled = true;
    $("reportError").hidden = true;
    try {
        await reportCommunityContent(reportTarget.postId, reportTarget.targetType, reportTarget.targetId, $("reportReason").value);
        $("reportDialog").close();
        $("liveStatus").textContent = tr("Report submitted for moderator review.");
    } catch (error) { showError(error, $("reportError")); }
    finally { submit.disabled = false; }
});
$("confirmBlock").addEventListener("click", () => {
    if (blockTarget) updateBlock(blockTarget, true);
});
$("confirmModeration").addEventListener("click", () => {
    if (moderationTarget) resolveReport(moderationTarget, "remove");
});
$("reportDialog").addEventListener("close", () => { reportTarget = null; });
$("blockDialog").addEventListener("close", () => { blockTarget = null; });
$("moderationDialog").addEventListener("close", () => { moderationTarget = null; });
$("peopleSearch").addEventListener("input", renderPeopleResults);
$("cancelEdit").addEventListener("click", resetComposer);
$("attachButton").addEventListener("click", () => $("mediaInput").click());
function closeUploadInfo() {
    $("uploadInfoPopup").hidden = true;
    $("uploadInfoButton").setAttribute("aria-expanded", "false");
}
$("uploadInfoButton").addEventListener("click", () => {
    const open = $("uploadInfoPopup").hidden;
    $("uploadInfoPopup").hidden = !open;
    $("uploadInfoButton").setAttribute("aria-expanded", String(open));
});
document.addEventListener("click", event => {
    if (!event.target.closest(".upload-info")) closeUploadInfo();
});
document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !$("uploadInfoPopup").hidden) {
        closeUploadInfo();
        $("uploadInfoButton").focus();
    }
});
function formatFeedImage(image, settings = {}) {
    settings = imageDisplaySettings(settings);
    image.dataset.feedFormat = settings.imageFormat;
    image.style.objectFit = settings.imageFit;
    image.style.objectPosition = `50% ${settings.imageY}%`;
    const sizeFrame = () => {
        applyImageLayout(image, settings);
        if (image.parentElement === $("mediaPreview")) updateImageFraming();
    };
    image.addEventListener("load", sizeFrame);
    if (image.naturalWidth && image.naturalHeight) sizeFrame();
}
function applyImageLayout(image, settings) {
    const layout = imageFrameLayout(image.naturalWidth, image.naturalHeight, settings);
    image.style.aspectRatio = String(layout.ratio);
    image.style.objectFit = layout.fit;
    image.style.objectPosition = layout.fit === "contain" ? "50% 50%" : `50% ${settings.imageY}%`;
    return layout;
}
function framingSettings() {
    return imageDisplaySettings({ imageFit: $("imageFit").value, imageY: Number($("imageY").value) });
}
function updateImageFraming() {
    const settings = framingSettings();
    $("imageYValue").textContent = `${settings.imageY}%`;
    $("imageFramingHint").textContent = tr("Tall photos can be cropped to 4:5 or shown whole. Shorter photos keep their natural height.");
    document.querySelectorAll("[data-image-fit]").forEach(button => button.setAttribute("aria-pressed", String(button.dataset.imageFit === settings.imageFit)));
    const preview = $("mediaPreview").querySelector("img");
    if (!preview?.naturalWidth) return;
    const layout = applyImageLayout(preview, settings);
    $("imageFitChoices").hidden = !layout.tall;
    $("imagePosition").hidden = !layout.tall || layout.fit !== "cover";
    $("resetImageFraming").hidden = !layout.tall;
}
function resetImageFraming() {
    $("imageFit").value = "cover";
    $("imageY").value = "50";
    updateImageFraming();
}
$("imageY").addEventListener("input", updateImageFraming);
document.querySelectorAll("[data-image-fit]").forEach(button => button.addEventListener("click", () => {
    $("imageFit").value = button.dataset.imageFit;
    updateImageFraming();
}));
$("resetImageFraming").addEventListener("click", resetImageFraming);
$("mediaInput").addEventListener("change", () => {
    const selectedFiles = [...$("mediaInput").files];
    const selected = selectedFiles[0];
    if (!selected) return;
    clearPreview();
    let mediaKind;
    try {
        mediaKind = validateMediaFile(selected);
        extraFiles = checkExtraFiles(selectedFiles, mediaKind);
    }
    catch (error) {
        showError(new Error(tr(error.message)), $("composerError"));
        return;
    }
    file = selected;
    mediaValidationPending = mediaKind === "video";
    previewURL = URL.createObjectURL(selected);
    const preview = element(mediaKind === "video" ? "video" : "img");
    if (mediaKind === "video") {
        preview.controls = true;
        preview.preload = "metadata";
        preview.playsInline = true;
        preview.addEventListener("loadedmetadata", () => {
            if (file !== selected) return;
            try {
                validateMediaFile(selected, preview.duration);
                mediaValidationPending = false;
                updatePublishAvailability();
                $("composerError").hidden = true;
            } catch (error) {
                clearPreview();
                showError(new Error(tr(error.message)), $("composerError"));
            }
        }, { once: true });
    } else {
        formatFeedImage(preview, { visibility: $("postVisibility").value });
        $("imageFraming").hidden = false;
    }
    preview.addEventListener("error", () => {
        if (file !== selected) return;
        clearPreview();
        showError(new Error(tr("This attachment could not load.")), $("composerError"));
    }, { once: true });
    preview.src = previewURL;
    if (mediaKind === "image") preview.alt = tr("Attachment preview");
    $("mediaPreview").append(preview, button(tr("Remove attachment"), "text-button", clearPreview));
    extraFiles.forEach((extra) => {
        const thumb = element("img", "extra-preview");
        thumb.src = URL.createObjectURL(extra);
        extraPreviewURLs.push(thumb.src);
        thumb.alt = tr("Attachment preview");
        $("mediaPreview").append(thumb);
    });
    $("mediaPreview").hidden = false;
    if (mediaKind === "image") updateImageFraming();
    updatePublishAvailability();
    $("composerError").hidden = true;
});
$("quizToggle").addEventListener("change", () => { $("quizFields").hidden = !$("quizToggle").checked; });
$("practiceToggle").addEventListener("change", () => { $("practiceFields").hidden = !$("practiceToggle").checked; });
$("postForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    if (publishing) return;
    if (mediaValidationPending) return showError(new Error(tr("Wait for video validation to finish before posting.")), $("composerError"));
    if (!state.uid || !state.connected) return showError(new Error(tr("Sign in and connect before posting.")), $("composerError"));
    publishing = true;
    const version = authVersion;
    const submit = $("publishButton");
    submit.disabled = true;
    $("publishLabel").textContent = tr(file?.type.startsWith("image/") && file.size > 2 * 1024 * 1024 ? "Compressing picture..." : "Saving...");
    $("composerError").hidden = true;
    const fields = [...$("postForm").querySelectorAll("input, textarea, select, button")];
    const disabled = fields.map((field) => field.disabled);
    const quiz = readQuiz();
    const practice = readPractice();
    const input = { title: $("postBody").value.trim().slice(0, 80).split("\n")[0], body: quiz ? quiz.question : $("postBody").value, quiz, practice, category: composerCategory, groupId: composerGroupId, visibility: $("postVisibility").value, postLayout: $("postGraphic").checked ? "graphic" : "text", keywords: composerKeywords, ...framingSettings() };
    closeUploadInfo();
    fields.forEach((field) => { field.disabled = true; });
    try {
        const id = await savePost(input, file, developer, editingId, extraFiles);
        if (version !== authVersion) return;
        resetComposer();
        category = "all";
        groupId = "";
        renderFilters();
        renderFeed();
        lastExploreRefresh = 0;
        await loadExplore(true);
        $("liveStatus").textContent = tr("Your post has been saved.");
        document.getElementById(`post-${id}`)?.scrollIntoView({ block: "center", behavior: "instant" });
    } catch (error) { if (version === authVersion) showError(error, $("composerError")); }
    finally {
        publishing = false;
        fields.forEach((field, index) => { field.disabled = disabled[index]; });
        $("attachButton").disabled = !state.uid || Boolean(editingId);
        $("publishLabel").textContent = tr(editingId ? "Save changes" : "Create Post");
        updateComposerUI();
    }
});
$("confirmDelete").addEventListener("click", async () => {
    const target = $("confirmDelete");
    if (!state.connected) return showError(new Error(tr("You are offline. Reconnect before making changes.")), $("deleteError"));
    target.disabled = true;
    try {
        await removePost(deleteId);
        $("deleteDialog").close();
        $("liveStatus").textContent = tr("Post removed.");
        if (editingId === deleteId) resetComposer();
    } catch (error) { showError(error, $("deleteError")); }
    finally { target.disabled = false; }
});
document.querySelectorAll("[data-close-dialog]").forEach((node) => node.addEventListener("click", () => node.closest("dialog").close()));
window.addEventListener("toefl-partner-directory-error", (event) => showError(new Error(event.detail.message)));
window.addEventListener("qc:langchange", () => { cards.clear(); $("postFeed").replaceChildren(); renderIdentity(); renderPeople(); renderFeed(); });
const clock = setInterval(() => {
    document.querySelectorAll(".post-card").forEach((node) => {
        const post = state.posts[node.id.slice(5)];
        if (!post) return;
        node.querySelector("time").textContent = `${relativeTime(post.createdAt, Date.now(), locale())}${post.updatedAt ? ` (${tr("edited")})` : ""}`;
    });
}, 60000);
window.addEventListener("pagehide", (event) => {
    if (event.persisted) return;
    clearInterval(viewClock);
    viewObserver.disconnect();
    visiblePosts.clear();
    clearInterval(clock);
    stopProfileDetails?.();
    moderationStop?.();
    privateMedia.forEach((_, id) => releasePrivateMedia(id));
    unsubscribe();
    subscriptions.forEach((stop) => stop());
    clearPreview();
});
