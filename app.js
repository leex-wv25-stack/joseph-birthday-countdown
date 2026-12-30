const TEAM_NAMES = [
  "Ferrari", "Haas", "McLaren", "Red Bull", "Racing Bulls", "Alpine",
  "Audi", "Aston Martin", "Williams", "Cadillac", "Mercedes"
];
const TEAM_COLORS = [
  "#e33145", "#dce2e0", "#ff8e25", "#3f75ee", "#b8dc3c", "#317be8",
  "#ec3c3b", "#9acdb0", "#2c70ec", "#b3b8c2", "#51d8c6"
];
const RACE_YEAR = 2027;
const STORAGE_KEY = "joseph-birthday-gp-progress-v1";
const previewType = new URLSearchParams(window.location.search).get("preview");
const previewMode = previewType === "unlock" || previewType === "birthday";
const birthdayPreviewMode = previewType === "birthday";
const PREVIEW_PROGRESS = {
  year: String(RACE_YEAR),
  checkedIn: [1, 2, 3, 4, 5, 6, 7],
  answers: [true, true, true]
};
const EMPTY_CONTENT = {
  days: Array.from({ length: 7 }, () => ({ quote: "", letter: "" })),
  questions: Array.from({ length: 3 }, () => ({ question: "" })),
  gifts: Array.from({ length: 11 }, (_, index) => ({
    car_number: index + 1,
    gift_title: "",
    gift_description: ""
  }))
};
let content = structuredClone(EMPTY_CONTENT);
let celebrationMedia = { portrait: null, gallery: [], music: null, hero: null, selfies: [] };
let supabase = null;
let selectedDay = null;
let giftTrigger = null;
let toastTimer;
let activeCameraCleanup = null;
let birthdayDismissed = false;

const $ = (selector) => document.querySelector(selector);

function showToast(message) {
  const toast = $("#toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 3200);
}

function publicMediaUrl(path, bucket = "birthday-media") {
  return supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl;
}

async function listPublicMedia(prefix, bucket = "birthday-media") {
  const { data, error } = await supabase.storage.from(bucket).list(prefix, {
    limit: 100,
    sortBy: { column: "created_at", order: "desc" }
  });
  if (error) throw error;
  return (data || [])
    .filter((item) => item.id)
    .map((item) => ({ name: item.name, url: publicMediaUrl(`${prefix}/${item.name}`, bucket) }));
}

async function loadCelebrationMedia() {
  const [portrait, gallery, music, hero, selfies] = await Promise.all([
    listPublicMedia("portrait"),
    listPublicMedia("gallery"),
    listPublicMedia("music"),
    listPublicMedia("hero"),
    listPublicMedia("uploads", "birthday-selfies")
  ]);
  celebrationMedia = {
    portrait: portrait[0] || null,
    gallery,
    music: music[0] || null,
    hero: hero[0] || null,
    selfies
  };
  renderCelebrationMedia();
}

function renderCelebrationMedia() {
  const heroPhoto = $("#hero-background-photo");
  if (celebrationMedia.hero) {
    heroPhoto.src = celebrationMedia.hero.url;
    heroPhoto.hidden = false;
  } else {
    heroPhoto.removeAttribute("src");
    heroPhoto.hidden = true;
  }

  const portrait = $("#celebration-portrait");
  const placeholder = $("#portrait-placeholder");
  if (celebrationMedia.portrait) {
    portrait.src = celebrationMedia.portrait.url;
    portrait.hidden = false;
    placeholder.hidden = true;
  } else {
    portrait.removeAttribute("src");
    portrait.hidden = true;
    placeholder.hidden = false;
  }

  const gallery = $("#photo-gallery");
  gallery.replaceChildren();
  if (!celebrationMedia.gallery.length) {
    const empty = document.createElement("p");
    empty.className = "gallery-empty";
    empty.textContent = "The album is waiting for its first memories.";
    gallery.append(empty);
  } else {
    celebrationMedia.gallery.forEach((photo, index) => {
      const card = document.createElement("figure");
      card.className = "gallery-photo";
      const image = document.createElement("img");
      image.src = photo.url;
      image.alt = `Birthday album photo ${index + 1}`;
      image.loading = "lazy";
      card.append(image);
      gallery.append(card);
    });
  }

  renderLetterPhoto();
  renderBirthdayAlbum();
  if (celebrationMedia.selfies[0]) showBirthdaySelfie(celebrationMedia.selfies[0].url);

  const audio = $("#background-music");
  const musicButton = $("#celebration-music");
  const musicStatus = $("#music-status");
  if (celebrationMedia.music) {
    audio.src = celebrationMedia.music.url;
    musicButton.disabled = false;
    musicStatus.textContent = "Tap to play or pause the birthday music.";
  } else {
    audio.removeAttribute("src");
    musicButton.disabled = false;
    musicStatus.textContent = "Birthday music will play here when a song is uploaded.";
  }
}

function renderBirthdayAlbum() {
  const album = $("#birthday-photo-gallery");
  album.replaceChildren();
  const photos = [...celebrationMedia.gallery, ...celebrationMedia.selfies];
  if (!photos.length) {
    const empty = document.createElement("p");
    empty.className = "gallery-empty";
    empty.textContent = "The memory lane is waiting for its first photos.";
    album.append(empty);
    return;
  }
  photos.forEach((photo, index) => {
    const card = document.createElement("figure");
    card.className = "gallery-photo";
    const image = document.createElement("img");
    image.src = photo.url;
    image.alt = `Birthday memory ${index + 1}`;
    image.loading = "lazy";
    card.append(image);
    album.append(card);
  });
}

function showBirthdaySelfie(url) {
  const image = $("#birthday-selfie");
  image.src = url;
  image.hidden = false;
  $("#birthday-photo-placeholder").hidden = true;
}

function renderLetterPhoto() {
  const image = $("#letter-photo");
  const caption = $("#letter-photo-caption");
  const photo = celebrationMedia.portrait || celebrationMedia.gallery[0];
  if (photo) {
    image.src = photo.url;
    image.hidden = false;
    caption.textContent = "ONE OF MY FAVORITE MEMORIES";
  } else {
    image.removeAttribute("src");
    image.hidden = true;
    caption.textContent = "ADD A PHOTO IN TEAM RADIO";
  }
}

function displayProgress() {
  return previewMode ? PREVIEW_PROGRESS : currentProgress();
}

function currentProgress() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    const year = String(RACE_YEAR);
    if (raw.year !== year) return { year, checkedIn: [], answers: [] };
    return {
      year,
      checkedIn: Array.isArray(raw.checkedIn) ? raw.checkedIn.filter(Number.isInteger) : [],
      answers: Array.isArray(raw.answers) ? raw.answers.filter((answer) => answer === true) : []
    };
  } catch (error) {
    console.error("Could not read saved race-week progress.", error);
    return { year: String(RACE_YEAR), checkedIn: [], answers: [] };
  }
}

function saveProgress(progress) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch (error) {
    console.error("Could not save race-week progress.", error);
    showToast("Progress could not be saved on this device. Check browser storage settings.");
  }
}

async function loadCloudContent() {
  const config = window.APP_CONFIG || {};
  if (!config.supabaseUrl || !config.supabaseAnonKey) return;
  try {
    const { createClient } = await import("https://esm.sh/@supabase/supabase-js@2");
    supabase = createClient(config.supabaseUrl, config.supabaseAnonKey);
    const [daysResult, questionsResult] = await Promise.all([
      supabase.from("day_content").select("day_number,quote,letter"),
      supabase.from("birthday_questions").select("question_number,prompt")
    ]);
    if (daysResult.error) throw daysResult.error;
    if (questionsResult.error) throw questionsResult.error;
    content = structuredClone(EMPTY_CONTENT);
    for (const row of daysResult.data) {
      content.days[row.day_number - 1] = { quote: row.quote || "", letter: row.letter || "" };
    }
    for (const row of questionsResult.data) {
      content.questions[row.question_number - 1] = { question: row.prompt || "" };
    }
    try {
      const { data: gifts, error } = await supabase.from("car_gifts").select("car_number,gift_title,gift_description,radio_message,radio_path").order("car_number");
      if (error) throw error;
      for (const row of gifts) content.gifts[row.car_number - 1] = row;
    } catch (error) {
      console.error("Could not load car gift descriptions. Run supabase-gifts-setup.sql.", error);
      showToast("Gift descriptions are not set up yet. The owner can run supabase-gifts-setup.sql.");
    }
    try {
      await loadCelebrationMedia();
    } catch (error) {
      console.error("Could not load birthday photos and music.", error);
      showToast("Birthday photos and music are not available. Check the media setup.");
    }
    renderDays();
    renderGarage();
    if (selectedDay) renderReveal(selectedDay);
  } catch (error) {
    console.error("Could not load the published birthday content.", error);
    showToast("Could not load the latest love notes. Please refresh in a moment.");
  }
}

function kualaLumpurDateParts() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kuala_Lumpur",
    year: "numeric",
    month: "numeric",
    day: "numeric"
  }).formatToParts(new Date());
  return Object.fromEntries(parts.filter((part) => part.type !== "literal").map((part) => [part.type, Number(part.value)]));
}

function availableDays() {
  const { year, month, day } = kualaLumpurDateParts();
  if (year < RACE_YEAR || (year === RACE_YEAR && month === 12)) return 0;
  if (year === RACE_YEAR && month === 1) return Math.min(day, 7);
  return 7;
}

function carsEarned(progress = currentProgress()) {
  let cars = 0;
  for (let day = 1; day <= 6; day++) {
    if (progress.checkedIn.includes(day)) cars += day <= 3 ? 1 : 2;
  }
  if (progress.checkedIn.includes(7) && progress.answers.filter(Boolean).length === 3) cars += 2;
  return Math.min(11, cars);
}

function carsEarnedThroughDay(day, progress) {
  let cars = 0;
  for (let stage = 1; stage <= Math.min(day, 6); stage++) {
    if (progress.checkedIn.includes(stage)) cars += stage <= 3 ? 1 : 2;
  }
  if (day >= 7 && progress.checkedIn.includes(7) && progress.answers.filter(Boolean).length === 3) cars += 2;
  return cars;
}

function renderDays() {
  const available = previewMode ? 7 : availableDays();
  const progress = displayProgress();
  const grid = $("#day-grid");
  grid.innerHTML = "";
  for (let day = 1; day <= 7; day++) {
    const open = day <= available;
    const complete = day <= 6 ? progress.checkedIn.includes(day) : progress.answers.filter(Boolean).length === 3;
    const cars = day <= 3 ? 1 : 2;
    const button = document.createElement("button");
    button.className = `day-card${open ? "" : " is-locked"}${day === available && available < 8 ? " is-today" : ""}${complete ? " is-done" : ""}${day === 7 ? " is-final" : ""}`;
    button.type = "button";
    button.disabled = !open;
    button.setAttribute("aria-label", `Day ${day}${open ? "" : ", locked until January " + day}`);
    button.innerHTML = `
      <span class="day-topline"><span>STAGE ${String(day).padStart(2, "0")}</span><span>${day === 7 ? "FINAL" : "JAN"}</span></span>
      <span class="day-date">${String(day).padStart(2, "0")}</span>
      <span class="day-month">JANUARY / JOSEPH'S BIRTHDAY WEEK</span>
      <span class="day-status ${open ? "" : "locked"}"><span class="status-icon">${complete ? "✓" : open ? "↗" : "⌑"}</span>${complete ? "COMPLETED" : open ? "OPEN PIT LANE" : `LOCKED / JAN ${String(day).padStart(2, "0")}`}</span>
      <span class="day-car-count">${day === 7 ? "2 CARS / 3 QUESTIONS" : `${cars} ${cars === 1 ? "CAR" : "CARS"} TO WIN`}</span>`;
    if (open) button.addEventListener("click", () => openDay(day));
    grid.append(button);
  }
}

function renderGarage() {
  const progress = displayProgress();
  const unlocked = carsEarned(progress);
  $("#celebration").hidden = unlocked < 11;
  $("#garage-progress").textContent = `${String(unlocked).padStart(2, "0")} / 11`;
  const garage = $("#garage-grid");
  garage.innerHTML = "";
  TEAM_NAMES.forEach((name, index) => {
    const isUnlocked = index < unlocked;
    const item = document.createElement("button");
    item.className = `team-card${isUnlocked ? "" : " locked"}`;
    item.type = "button";
    item.disabled = !isUnlocked;
    item.setAttribute("aria-label", isUnlocked ? `Open gift for car ${index + 1}, ${name}` : `Car ${index + 1}, ${name}, locked`);
    item.style.setProperty("--team-color", TEAM_COLORS[index]);
    item.innerHTML = `
      <span class="team-number">CAR ${String(index + 1).padStart(2, "0")} / ${isUnlocked ? "UNLOCKED" : "LOCKED"}</span>
      <span class="team-car" aria-hidden="true"><i class="mini-car-body"></i><i class="mini-car-wing"></i><i class="mini-wheel rear"></i><i class="mini-wheel front"></i></span>
      <span class="team-name">${name}<span class="team-state">${isUnlocked ? "✓" : "—"}</span></span>`;
    if (isUnlocked) item.addEventListener("click", () => openGift(index + 1));
    garage.append(item);
  });
  renderCelebrationMedia();
}

function openGift(carNumber) {
  const gift = content.gifts[carNumber - 1] || {};
  giftTrigger = document.activeElement;
  $("#gift-reveal").style.setProperty("--gift-team-color", TEAM_COLORS[carNumber - 1]);
  $("#gift-car-label").textContent = `CAR ${String(carNumber).padStart(2, "0")} / ${TEAM_NAMES[carNumber - 1]}`;
  $("#gift-radio-team").textContent = `${TEAM_NAMES[carNumber - 1]} TEAM RADIO`;
  $("#gift-radio-message").textContent = gift.radio_message || "Team radio is quiet for now. Add a message in your private editor.";
  const radioAudio = $("#gift-radio-audio");
  if (gift.radio_path && supabase) {
    radioAudio.src = publicMediaUrl(gift.radio_path);
    radioAudio.hidden = false;
  } else {
    radioAudio.pause();
    radioAudio.removeAttribute("src");
    radioAudio.hidden = true;
  }
  $("#gift-title").textContent = gift.gift_title || "A surprise for you";
  $("#gift-description").textContent = gift.gift_description || "Your gift details will appear here. I can't wait for you to open it.";
  $("#gift-reveal").hidden = false;
  $("#close-gift").focus();
}

function closeGift() {
  $("#gift-reveal").hidden = true;
  giftTrigger?.focus();
  giftTrigger = null;
}

function openDay(day) {
  selectedDay = day;
  $("#daily-reveal").hidden = false;
  $("#reveal-eyebrow").textContent = `STAGE ${String(day).padStart(2, "0")}`;
  $("#reveal-title").innerHTML = day === 7 ? `THE FINAL <em>LAP</em>` : `TODAY'S <em>GIFT</em>`;
  renderReveal(day);
  $("#daily-reveal").scrollIntoView({ behavior: "smooth", block: "start" });
}

function renderReveal(day) {
  const progress = displayProgress();
  const checkedIn = progress.checkedIn.includes(day);
  const data = content.days[day - 1] || { quote: "", letter: "" };
  const quote = $("#daily-quote");
  const letter = $("#daily-letter");
  const unlock = $("#car-unlock");
  document.querySelector(".letter-desk").dataset.day = String(day);
  if (checkedIn) {
    quote.textContent = data.quote || "A little quote from your favourite person will be here soon.";
    letter.textContent = data.letter || "Your letter for today will appear here soon.";
    quote.closest(".reveal-copy").classList.remove("awaiting-checkin");
    const count = carsEarnedThroughDay(day, progress) - carsEarnedThroughDay(day - 1, progress);
    unlock.innerHTML = count > 0 ? `<span class="unlocked-tag">PIT STOP COMPLETE <strong>+${count} ${count === 1 ? "CAR" : "CARS"}</strong></span>` : "";
    renderCheckin(day, true);
  } else {
    quote.textContent = "Your little surprise is waiting at the finish line.";
    letter.textContent = "Make a heart with both hands to open today's pit stop.";
    unlock.innerHTML = "";
    quote.closest(".reveal-copy").classList.add("awaiting-checkin");
    renderCheckin(day, false);
  }
}

function renderCheckin(day, checkedIn) {
  const panel = $("#checkin-panel");
  if (!checkedIn) {
    panel.innerHTML = `
      <span class="checkin-title">YOUR PIT CREW IS READY</span>
      <h3>Show me a<br>two-hand heart.</h3>
      <p>Allow camera access only if you want to check in with the gesture. The camera feed is processed on this device and is not recorded or uploaded.</p>
      <button class="camera-button" type="button" id="start-camera">♡ &nbsp; START CAMERA CHECK-IN</button>
      <button class="fallback-button" type="button" id="tap-checkin">USE TAP INSTEAD</button>
      <div id="camera-slot"></div>`;
    $("#start-camera").addEventListener("click", () => startCameraCheckin(day));
    $("#tap-checkin").addEventListener("click", () => completeCheckin(day));
    return;
  }
  if (day < 7) {
    panel.innerHTML = `
      <span class="checkin-title">STAGE ${String(day).padStart(2, "0")} / COMPLETE</span>
      <h3>You're racing<br>with my heart.</h3>
      <p>Your surprise is unlocked. Come back tomorrow for the next stop, 宝贝.</p>
      <span class="unlocked-tag">GARAGE STATUS <strong>${String(carsEarned(displayProgress())).padStart(2, "0")} / 11 CARS</strong></span>`;
    return;
  }
  renderFinalQuiz(panel);
}

function renderFinalQuiz(panel) {
  const progress = displayProgress();
  const completed = progress.answers.filter(Boolean).length;
  if (completed === 3) {
    panel.innerHTML = `
      <span class="checkin-title">PIT WALL / CHAMPIONSHIP SECURED</span>
      <h3>Happy birthday,<br>my love.</h3>
      <p>You answered all three. Every car is yours. I love doing life with you, 老板.</p>
      <span class="unlocked-tag">FULL GRID COMPLETE <strong>11 / 11</strong></span>`;
    return;
  }
  const index = progress.answers.findIndex((answer) => !answer);
  const item = content.questions[index] || { question: "" };
  panel.innerHTML = `
    <span class="checkin-title">FINAL LAP / QUESTION ${index + 1} OF 3</span>
    <h3>One last<br>challenge.</h3>
    <div class="question-block">
      <label for="final-answer">YOUR QUESTION</label>
      <p>${escapeHtml(item.question || "Your question will appear here when it is published.")}</p>
      <input id="final-answer" type="text" autocomplete="off" placeholder="Type your answer…">
    </div>
    <button class="answer-button" id="submit-answer" type="button">SUBMIT ANSWER &nbsp; ↗</button>
    <div class="camera-status" id="answer-status" role="status"></div>
    <p class="admin-help">${completed} of 3 answers entered · answer all three to unlock the last 2 cars</p>`;
  $("#submit-answer").addEventListener("click", () => submitFinalAnswer(index));
  $("#final-answer").addEventListener("keydown", (event) => {
    if (event.key === "Enter") submitFinalAnswer(index);
  });
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

async function submitFinalAnswer(index) {
  if (previewMode) {
    showToast("This is a preview. Your real race progress is unchanged.");
    return;
  }
  const answer = $("#final-answer").value;
  if (!content.questions[index]?.question) {
    showToast("The final-day questions aren't published yet. Check back soon.");
    return;
  }
  if (!answer.trim()) {
    $("#answer-status").textContent = "Please enter an answer to continue.";
    return;
  }
  const progress = currentProgress();
  progress.answers[index] = true;
  saveProgress(progress);
  renderGarage();
  renderDays();
  if (selectedDay) renderReveal(selectedDay);
  if (carsEarned(progress) === 11) {
    $("#celebration").scrollIntoView({ behavior: "smooth", block: "start" });
  }
  showToast(progress.answers.filter(Boolean).length === 3
    ? "You answered all three! The final two cars are yours."
    : `Answer saved! ${3 - progress.answers.filter(Boolean).length} more to go.`);
}

function completeCheckin(day) {
  if (previewMode) {
    showToast("This is a preview. Your real race progress is unchanged.");
    return;
  }
  activeCameraCleanup?.();
  const progress = currentProgress();
  if (!progress.checkedIn.includes(day)) progress.checkedIn.push(day);
  saveProgress(progress);
  renderDays();
  renderGarage();
  renderReveal(day);
  showToast(day === 7 ? "Final pit stop open. Take on the three questions!" : "Pit stop complete. Your car is unlocked!");
}

async function startCameraCheckin(day) {
  const slot = $("#camera-slot");
  if (!navigator.mediaDevices?.getUserMedia) {
    slot.innerHTML = `<p class="camera-status">Camera access isn't available in this browser. Use the tap alternative instead.</p>`;
    return;
  }
  slot.innerHTML = `<div class="camera-area"><video autoplay muted playsinline></video><span class="camera-guide"></span></div><div class="camera-status" id="camera-status">Requesting camera permission…</div>`;
  $("#start-camera").disabled = true;
  const video = slot.querySelector("video");
  const status = $("#camera-status");
  let stream;
  let landmarker;
  let frameId;
  let consecutiveMatches = 0;
  let stopped = false;
  const cleanup = () => {
    if (stopped) return;
    stopped = true;
    if (frameId) cancelAnimationFrame(frameId);
    if (stream) stream.getTracks().forEach((track) => track.stop());
    landmarker?.close();
    if (activeCameraCleanup === cleanup) activeCameraCleanup = null;
  };
  activeCameraCleanup = cleanup;
  slot.dataset.cleanup = "active";
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } }, audio: false });
    if (stopped) {
      stream.getTracks().forEach((track) => track.stop());
      return;
    }
    video.srcObject = stream;
    await video.play();
    status.textContent = "Loading hand tracking…";
    const { HandLandmarker, FilesetResolver } = await import("https://esm.sh/@mediapipe/tasks-vision@0.10.14");
    if (stopped) return;
    const files = await FilesetResolver.forVisionTasks("https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm");
    landmarker = await HandLandmarker.createFromOptions(files, {
      baseOptions: { modelAssetPath: "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task" },
      runningMode: "VIDEO",
      numHands: 2,
      minHandDetectionConfidence: .55,
      minHandPresenceConfidence: .55,
      minTrackingConfidence: .5
    });
    if (stopped) {
      cleanup();
      return;
    }
    status.textContent = "Make a heart shape with both hands in the frame.";
    const detect = () => {
      if (stopped || video.readyState < 2) {
        if (!stopped) frameId = requestAnimationFrame(detect);
        return;
      }
      const result = landmarker.detectForVideo(video, performance.now());
      if (isTwoHandHeart(result.landmarks || [])) {
        consecutiveMatches += 1;
        status.textContent = consecutiveMatches > 6 ? "Heart detected — great job!" : "Hold that heart…";
        if (consecutiveMatches > 14) {
          cleanup();
          completeCheckin(day);
          return;
        }
      } else {
        consecutiveMatches = 0;
        status.textContent = (result.landmarks || []).length === 2 ? "Bring your fingertips together to make a heart." : "Show both hands in the frame.";
      }
      frameId = requestAnimationFrame(detect);
    };
    detect();
  } catch (error) {
    cleanup();
    console.error("Camera gesture check-in could not start.", error);
    const message = error.name === "NotAllowedError" ? "Camera permission was denied. You can use the tap alternative instead." : "Gesture check-in couldn't start. You can use the tap alternative instead.";
    slot.innerHTML = `<p class="camera-status">${message}</p>`;
  }
}

function isTwoHandHeart(hands) {
  if (hands.length !== 2) return false;
  const [first, second] = hands;
  if (!first?.[8] || !second?.[8] || !first?.[4] || !second?.[4]) return false;
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const indexTipsNear = distance(first[8], second[8]) < .2;
  const thumbTipsNear = distance(first[4], second[4]) < .23;
  const fingersAboveThumbs = (first[8].y + second[8].y) / 2 < (first[4].y + second[4].y) / 2 + .08;
  const handsMakeWideTop = Math.abs(first[8].x - second[8].x) > .035;
  return indexTipsNear && thumbTipsNear && fingersAboveThumbs && handsMakeWideTop;
}

function nextBirthday() {
  const { year } = kualaLumpurDateParts();
  let targetYear = Math.max(year, RACE_YEAR);
  let time = Date.UTC(targetYear, 0, 6, 16, 0, 0);
  if (Date.now() >= time) {
    targetYear += 1;
    time = Date.UTC(targetYear, 0, 6, 16, 0, 0);
  }
  return { year: targetYear, time };
}

function currentBirthdayIsToday() {
  if (birthdayPreviewMode) return true;
  const { month, day } = kualaLumpurDateParts();
  return month === 1 && day === 7;
}

function openBirthdayExperience() {
  if (birthdayDismissed || !$("#birthday-experience").hidden) return;
  $("#birthday-experience").hidden = false;
  $("#birthday-envelope-screen").hidden = false;
  $("#birthday-envelope-screen").classList.remove("envelope-opening");
  $("#birthday-full-page").hidden = true;
  document.body.classList.add("birthday-open");
  $("#open-birthday-letter").focus();
}

function closeBirthdayExperience() {
  $("#birthday-experience").hidden = true;
  document.body.classList.remove("birthday-open");
  birthdayDismissed = true;
}

function enterBirthdayPage() {
  const envelope = $("#birthday-envelope-screen");
  envelope.classList.add("envelope-opening");
  window.setTimeout(() => {
    envelope.hidden = true;
    $("#birthday-full-page").hidden = false;
    $("#close-birthday-page").focus();
    $("#birthday-full-page").scrollTop = 0;
  }, 650);
}

async function uploadBirthdaySelfie(file) {
  const status = $("#birthday-upload-status");
  if (!supabase) {
    status.textContent = "Birthday photo upload is not configured yet.";
    return;
  }
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 8 * 1024 * 1024) {
    status.textContent = "Choose a JPG, PNG or WebP image up to 8 MB.";
    return;
  }
  status.textContent = "Uploading your birthday photo…";
  const filename = file.name.toLowerCase().replace(/[^a-z0-9._-]+/g, "-") || "birthday-photo";
  const path = `uploads/${crypto.randomUUID()}-${filename}`;
  const { error } = await supabase.storage.from("birthday-selfies").upload(path, file, {
    cacheControl: "3600", contentType: file.type, upsert: false
  });
  if (error) {
    console.error("Could not upload the birthday photo.", error);
    status.textContent = error.message || "Photo upload failed. Please try again.";
    return;
  }
  const url = supabase.storage.from("birthday-selfies").getPublicUrl(path).data.publicUrl;
  status.textContent = "Uploaded publicly. Thank you for sharing your birthday moment!";
  showBirthdaySelfie(url);
  try {
    celebrationMedia.selfies = await listPublicMedia("uploads", "birthday-selfies");
    renderBirthdayAlbum();
  } catch (listError) {
    console.error("Could not refresh the public birthday album.", listError);
  }
}

function updateCountdown() {
  const now = Date.now();
  const target = nextBirthday();
  const remaining = Math.max(0, target.time - now);
  const days = Math.floor(remaining / 86400000);
  const hours = Math.floor((remaining % 86400000) / 3600000);
  const minutes = Math.floor((remaining % 3600000) / 60000);
  const seconds = Math.floor((remaining % 60000) / 1000);
  const values = [days, hours, minutes, seconds];
  $("#countdown").querySelectorAll("strong").forEach((element, index) => {
    element.textContent = String(values[index]).padStart(2, "0");
  });
  $("#countdown-label").textContent = days === 0 && hours === 0 && minutes === 0 && seconds === 0 ? "HAPPY BIRTHDAY, LIGHTS OUT!" : "LIGHTS OUT IN";
  $(".year-label").textContent = target.year;
}

$("#celebration-music").addEventListener("click", async () => {
  const audio = $("#background-music");
  const button = $("#celebration-music");
  const status = $("#music-status");
  if (!audio.src) {
    status.textContent = "No birthday song has been uploaded yet.";
    return;
  }
  if (!audio.paused) {
    audio.pause();
    button.textContent = "♫  RESUME THE MUSIC";
    status.textContent = "Music paused.";
    return;
  }
  try {
    await audio.play();
    button.textContent = "Ⅱ  PAUSE THE MUSIC";
    status.textContent = "Playing your birthday song.";
  } catch (error) {
    console.error("Birthday music could not be played.", error);
    status.textContent = "Music could not start. Tap to try again.";
  }
});

$("#birthday-music-button").addEventListener("click", () => $("#celebration-music").click());
$("#open-birthday-letter").addEventListener("click", enterBirthdayPage);
$("#close-birthday-page").addEventListener("click", closeBirthdayExperience);
$("#birthday-photo-upload").addEventListener("change", async (event) => {
  const file = event.target.files[0];
  event.target.value = "";
  if (!file) return;
  try {
    await uploadBirthdaySelfie(file);
  } catch (error) {
    console.error("Birthday photo upload failed.", error);
    $("#birthday-upload-status").textContent = error.message || "Photo upload failed. Please try again.";
  }
});
$("#close-gift").addEventListener("click", closeGift);
$("#gift-reveal").addEventListener("click", (event) => {
  if (event.target === $("#gift-reveal")) closeGift();
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !$("#birthday-experience").hidden) closeBirthdayExperience();
  if (event.key === "Escape" && !$("#gift-reveal").hidden) closeGift();
});

$("#close-reveal").addEventListener("click", () => {
  activeCameraCleanup?.();
  $("#daily-reveal").hidden = true;
  selectedDay = null;
  $("#race-week").scrollIntoView({ behavior: "smooth" });
});
window.addEventListener("pagehide", () => activeCameraCleanup?.());

document.querySelectorAll(".year-label").forEach((label) => { label.textContent = String(nextBirthday().year); });
if (previewMode) $("#preview-banner").hidden = false;
renderBirthdayAlbum();
if (currentBirthdayIsToday()) openBirthdayExperience();
updateCountdown();
renderDays();
renderGarage();
loadCloudContent();
if (previewMode) {
  window.addEventListener("load", () => {
    if (!birthdayPreviewMode) document.querySelector("#celebration").scrollIntoView({ behavior: "smooth", block: "start" });
  }, { once: true });
}
setInterval(updateCountdown, 1000);
setInterval(() => {
  if (currentBirthdayIsToday()) openBirthdayExperience();
  const date = new Date().toDateString();
  if (date !== window.lastRenderedDate) {
    window.lastRenderedDate = date;
    renderDays();
  }
}, 60000);
window.lastRenderedDate = new Date().toDateString();
