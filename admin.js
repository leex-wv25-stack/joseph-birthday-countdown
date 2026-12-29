const DAYS = Array.from({ length: 7 }, (_, index) => index + 1);
const CARS = Array.from({ length: 11 }, (_, index) => index + 1);
const RACE_YEAR = 2027;
const MEDIA_BUCKET = "birthday-media";
const IMAGE_LIMIT = 8 * 1024 * 1024;
const AUDIO_LIMIT = 20 * 1024 * 1024;
const $ = (selector) => document.querySelector(selector);
let supabase;
let mediaFiles = { portrait: [], gallery: [], music: [], hero: [] };
let mediaUploadsReady = false;
let radioUploadsReady = false;
let radioPaths = new Map();

function message(element, text, isError = false) {
  element.textContent = text;
  element.classList.toggle("error", isError);
}

function dayDate(day) {
  return `${RACE_YEAR}-01-${String(day).padStart(2, "0")}`;
}

function carUnlockDay(carNumber) {
  return carNumber <= 3 ? carNumber : 4 + Math.floor((carNumber - 4) / 2);
}

function setupEditor(days, questions, gifts) {
  const dayRows = new Map((days || []).map((row) => [row.day_number, row]));
  const questionRows = new Map((questions || []).map((row) => [row.question_number, row]));
  const giftRows = new Map((gifts || []).map((row) => [row.car_number, row]));
  $("#day-editor").innerHTML = DAYS.map((day) => {
    const row = dayRows.get(day) || {};
    return `<article class="admin-day">
      <h3>DAY ${String(day).padStart(2, "0")} <span class="team-colors"><i style="background:#4de0c5"></i> OPENS JAN ${String(day).padStart(2, "0")}, ${RACE_YEAR}</span></h3>
      <div class="admin-form-grid">
        <div class="admin-field full"><label for="quote-${day}">DAILY QUOTE</label><textarea id="quote-${day}" placeholder="Type a quote for him…">${escapeHtml(row.quote || "")}</textarea></div>
        <div class="admin-field full"><label for="letter-${day}">YOUR LETTER</label><textarea id="letter-${day}" placeholder="Write your letter for this day…">${escapeHtml(row.letter || "")}</textarea></div>
      </div>
    </article>`;
  }).join("");
  $("#question-editor").innerHTML = [1, 2, 3].map((number) => {
    const question = questionRows.get(number) || {};
    return `<article class="admin-question">
      <h3>QUESTION ${number}</h3>
      <div class="admin-form-grid">
        <div class="admin-field full"><label for="question-${number}">QUESTION FOR JOSEPH</label><textarea id="question-${number}" placeholder="Type the question…">${escapeHtml(question.prompt || "")}</textarea></div>
      </div>
    </article>`;
  }).join("");
  $("#gift-editor").innerHTML = CARS.map((carNumber) => {
    const gift = giftRows.get(carNumber) || {};
    return `<article class="admin-question admin-gift">
      <h3>CAR ${String(carNumber).padStart(2, "0")} <span class="team-colors">UNLOCKS DAY ${String(carUnlockDay(carNumber)).padStart(2, "0")}</span></h3>
      <div class="admin-form-grid">
        <div class="admin-field full"><label for="gift-title-${carNumber}">GIFT TITLE</label><input id="gift-title-${carNumber}" type="text" maxlength="100" value="${escapeAttribute(gift.gift_title || "")}" placeholder="Give this present a name"></div>
        <div class="admin-field full"><label for="gift-description-${carNumber}">GIFT DETAILS / MESSAGE</label><textarea id="gift-description-${carNumber}" maxlength="1500" placeholder="Describe the surprise or write a little message…">${escapeHtml(gift.gift_description || "")}</textarea></div>
        <div class="admin-field full"><label for="radio-message-${carNumber}">TEAM RADIO MESSAGE</label><textarea id="radio-message-${carNumber}" maxlength="1000" placeholder="Write an original radio-style message for ${escapeAttribute(gift.team_name || `CAR ${carNumber}`)}…">${escapeHtml(gift.radio_message || "")}</textarea></div>
        <div class="admin-field full"><label for="radio-audio-${carNumber}">YOUR RECORDED RADIO CLIP (MP3, UP TO 20 MB)</label><div class="admin-actions"><label class="camera-button file-picker" for="radio-audio-${carNumber}">UPLOAD VOICE CLIP</label><input id="radio-audio-${carNumber}" class="visually-hidden radio-audio-upload" data-car="${carNumber}" type="file" accept="audio/mpeg,.mp3">${gift.radio_path ? `<audio class="radio-audio-preview" controls preload="none" src="${escapeAttribute(mediaUrl(gift.radio_path))}"></audio><button class="secondary-button radio-remove" type="button" data-car="${carNumber}">REMOVE CLIP</button>` : `<span class="admin-help">No voice clip uploaded yet.</span>`}</div></div>
      </div>
    </article>`;
  }).join("");
}

function escapeHtml(text) {
  const node = document.createElement("div");
  node.textContent = text;
  return node.innerHTML;
}

function escapeAttribute(text) {
  return escapeHtml(text).replace(/"/g, "&quot;");
}

function mediaUrl(path) {
  return supabase.storage.from(MEDIA_BUCKET).getPublicUrl(path).data.publicUrl;
}

async function listMedia(prefix) {
  const { data, error } = await supabase.storage.from(MEDIA_BUCKET).list(prefix, {
    limit: 100,
    sortBy: { column: "created_at", order: "desc" }
  });
  if (error) throw error;
  return (data || []).filter((item) => item.id).map((item) => ({
    name: item.name,
    path: `${prefix}/${item.name}`,
    url: mediaUrl(`${prefix}/${item.name}`)
  }));
}

function renderMediaPreview(container, files, kind) {
  container.replaceChildren();
  for (const file of files) {
    const item = document.createElement("div");
    item.className = "media-preview-item";
    if (kind === "music") {
      const audio = document.createElement("audio");
      audio.controls = true;
      audio.src = file.url;
      item.append(audio);
    } else {
      const image = document.createElement("img");
      image.src = file.url;
      image.alt = kind === "portrait" ? "Current birthday portrait" : "Photo album image";
      item.append(image);
    }
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "secondary-button";
    remove.textContent = "REMOVE";
    remove.addEventListener("click", () => removeMedia(file));
    item.append(remove);
    container.append(item);
  }
}

async function refreshMediaEditor() {
  mediaFiles = {
    portrait: await listMedia("portrait"),
    gallery: await listMedia("gallery"),
    music: await listMedia("music"),
    hero: await listMedia("hero")
  };
  renderMediaPreview($("#portrait-preview"), mediaFiles.portrait, "portrait");
  renderMediaPreview($("#gallery-preview"), mediaFiles.gallery, "gallery");
  renderMediaPreview($("#music-preview"), mediaFiles.music, "music");
  renderMediaPreview($("#hero-preview"), mediaFiles.hero, "hero");
}

async function uploadMedia(file, prefix, kind) {
  const isImage = kind !== "music";
  const validTypes = isImage ? ["image/jpeg", "image/png", "image/webp"] : ["audio/mpeg"];
  const sizeLimit = isImage ? IMAGE_LIMIT : AUDIO_LIMIT;
  if (!validTypes.includes(file.type) || file.size > sizeLimit) {
    throw new Error(isImage
      ? "Choose a JPG, PNG or WebP image no larger than 8 MB."
      : "Choose an MP3 file no larger than 20 MB.");
  }
  const name = file.name.toLowerCase().replace(/[^a-z0-9._-]+/g, "-").replace(/^-+|-+$/g, "") || "upload";
  const path = `${prefix}/${crypto.randomUUID()}-${name}`;
  const { error } = await supabase.storage.from(MEDIA_BUCKET).upload(path, file, {
    cacheControl: "3600",
    contentType: file.type,
    upsert: false
  });
  if (error) throw error;

  const previous = mediaFiles[kind] || [];
  if (["portrait", "music", "hero"].includes(kind) && previous.length) {
    const { error: removeError } = await supabase.storage.from(MEDIA_BUCKET).remove(previous.map((item) => item.path));
    if (removeError) throw removeError;
  }
  await refreshMediaEditor();
}

async function removeMedia(file) {
  const status = $("#media-message");
  status.classList.remove("error");
  message(status, "Removing…");
  try {
    const { error } = await supabase.storage.from(MEDIA_BUCKET).remove([file.path]);
    if (error) throw error;
    await refreshMediaEditor();
    message(status, "Removed.");
  } catch (error) {
    console.error("Could not remove birthday media.", error);
    message(status, error.message || "Could not remove this file.", true);
  }
}

function setupMediaUploads() {
  const controls = [
    { selector: "#portrait-upload", prefix: "portrait", kind: "portrait" },
    { selector: "#gallery-upload", prefix: "gallery", kind: "gallery" },
    { selector: "#music-upload", prefix: "music", kind: "music" },
    { selector: "#hero-upload", prefix: "hero", kind: "hero" }
  ];
  for (const control of controls) {
    const input = $(control.selector);
    input.addEventListener("change", async () => {
      const files = [...input.files];
      input.value = "";
      if (!files.length) return;
      const status = $("#media-message");
      status.classList.remove("error");
      message(status, "Uploading…");
      input.disabled = true;
      try {
        for (const file of files) await uploadMedia(file, control.prefix, control.kind);
        message(status, "Uploaded. The public birthday page is updated.");
      } catch (error) {
        console.error("Could not upload birthday media.", error);
        message(status, error.message || "Upload failed. Check the media setup and try again.", true);
        try {
          await refreshMediaEditor();
        } catch (refreshError) {
          console.error("Could not refresh birthday media previews.", refreshError);
        }
      } finally {
        input.disabled = false;
      }
    });
  }
}

function setupRadioUploads() {
  if (radioUploadsReady) return;
  const giftEditor = $("#gift-editor");
  giftEditor.addEventListener("change", async (event) => {
    const input = event.target.closest(".radio-audio-upload");
    if (!input) return;
      const file = input.files[0];
      input.value = "";
      if (!file) return;
      const carNumber = Number(input.dataset.car);
      if (file.type !== "audio/mpeg" || file.size > AUDIO_LIMIT) {
        message($("#publish-message"), "Radio clips must be MP3 files no larger than 20 MB.", true);
        return;
      }
      const status = $("#publish-message");
      status.classList.remove("error");
      message(status, `Uploading the car ${carNumber} radio clip…`);
      input.disabled = true;
      try {
        const name = file.name.toLowerCase().replace(/[^a-z0-9._-]+/g, "-") || "radio.mp3";
        const path = `radio/car-${String(carNumber).padStart(2, "0")}-${crypto.randomUUID()}-${name}`;
        const { error } = await supabase.storage.from(MEDIA_BUCKET).upload(path, file, {
          cacheControl: "3600", contentType: file.type, upsert: false
        });
        if (error) throw error;
        const previousPath = radioPaths.get(carNumber);
        const { error: saveError } = await supabase.from("car_gifts").upsert({
          car_number: carNumber,
          available_on: dayDate(carUnlockDay(carNumber)),
          radio_path: path
        }, { onConflict: "car_number" });
        if (saveError) throw saveError;
        radioPaths.set(carNumber, path);
        if (previousPath) {
          const { error: removeError } = await supabase.storage.from(MEDIA_BUCKET).remove([previousPath]);
          if (removeError) throw removeError;
        }
        message(status, `Car ${carNumber} radio clip saved.`);
        await loadEditor();
      } catch (error) {
        console.error("Could not save this team radio clip.", error);
        message(status, error.message || "Could not upload the radio clip.", true);
      } finally {
        input.disabled = false;
      }
  });
  giftEditor.addEventListener("click", async (event) => {
    const button = event.target.closest(".radio-remove");
    if (!button) return;
      const carNumber = Number(button.dataset.car);
      const radioPath = radioPaths.get(carNumber);
      if (!radioPath) return;
      const status = $("#publish-message");
      status.classList.remove("error");
      message(status, `Removing car ${carNumber} radio clip…`);
      try {
        const { error } = await supabase.storage.from(MEDIA_BUCKET).remove([radioPath]);
        if (error) throw error;
        const { error: saveError } = await supabase.from("car_gifts").upsert({
          car_number: carNumber,
          available_on: dayDate(carUnlockDay(carNumber)),
          radio_path: null
        }, { onConflict: "car_number" });
        if (saveError) throw saveError;
        radioPaths.delete(carNumber);
        message(status, `Car ${carNumber} radio clip removed.`);
        await loadEditor();
      } catch (error) {
        console.error("Could not remove this team radio clip.", error);
        message(status, error.message || "Could not remove the radio clip.", true);
      }
  });
  radioUploadsReady = true;
}

async function loadEditor() {
  const [daysResult, questionsResult] = await Promise.all([
    supabase.from("day_content").select("*").order("day_number"),
    supabase.from("birthday_questions").select("*").order("question_number")
  ]);
  if (daysResult.error) throw daysResult.error;
  if (questionsResult.error) throw questionsResult.error;
  let gifts = [];
  let giftSetupError = null;
  const giftsResult = await supabase.from("car_gifts").select("*").order("car_number");
  if (giftsResult.error) giftSetupError = giftsResult.error;
  else gifts = giftsResult.data;
  radioPaths = new Map(gifts.map((gift) => [gift.car_number, gift.radio_path]).filter(([, path]) => path));
  setupEditor(daysResult.data, questionsResult.data, gifts);
  setupRadioUploads();
  $("#login-card").hidden = true;
  $("#editor-card").hidden = false;
  if (giftSetupError) {
    console.error("Could not load editable car gifts. Run supabase-gifts-setup.sql.", giftSetupError);
    message($("#publish-message"), "Gift settings need setup. Run supabase-gifts-setup.sql in the Supabase SQL Editor.", true);
  }
  if (!mediaUploadsReady) {
    setupMediaUploads();
    mediaUploadsReady = true;
  }
  try {
    await refreshMediaEditor();
  } catch (error) {
    console.error("Could not load birthday media. Run supabase-media-setup.sql.", error);
    message($("#media-message"), "Media storage is not set up yet. Run supabase-media-setup.sql in the Supabase SQL Editor, then refresh.", true);
  }
}

async function publish() {
  const status = $("#publish-message");
  status.classList.remove("error");
  message(status, "Saving updates…");
  const days = DAYS.map((day) => ({
    day_number: day,
    available_on: dayDate(day),
    quote: $(`#quote-${day}`).value.trim(),
    letter: $(`#letter-${day}`).value.trim()
  }));
  const questions = [1, 2, 3].map((questionNumber) => ({
    question_number: questionNumber,
    available_on: dayDate(7),
    prompt: $(`#question-${questionNumber}`).value.trim()
  }));
  const { data: existingGifts, error: existingGiftsError } = await supabase
    .from("car_gifts").select("car_number,radio_path");
  if (existingGiftsError) throw existingGiftsError;
  const giftsByCar = new Map(existingGifts.map((gift) => [gift.car_number, gift]));
  const gifts = CARS.map((carNumber) => ({
    car_number: carNumber,
    available_on: dayDate(carUnlockDay(carNumber)),
    gift_title: $(`#gift-title-${carNumber}`).value.trim(),
    gift_description: $(`#gift-description-${carNumber}`).value.trim(),
    radio_message: $(`#radio-message-${carNumber}`).value.trim(),
    radio_path: giftsByCar.get(carNumber)?.radio_path || null
  }));
  const dayResult = await supabase.from("day_content").upsert(days, { onConflict: "day_number" });
  if (dayResult.error) throw dayResult.error;
  const questionResult = await supabase.from("birthday_questions").upsert(questions, { onConflict: "question_number" });
  if (questionResult.error) throw questionResult.error;
  const giftResult = await supabase.from("car_gifts").upsert(gifts, { onConflict: "car_number" });
  if (giftResult.error) throw giftResult.error;
  message(status, "Published. Joseph's shared link now has your latest updates.");
}

async function initialize() {
  const config = window.APP_CONFIG || {};
  const loginMessage = $("#login-message");
  if (!config.supabaseUrl || !config.supabaseAnonKey) {
    message(loginMessage, "Cloud storage isn't configured yet. Follow SETUP.md first.", true);
    $("#login-form").addEventListener("submit", (event) => event.preventDefault());
    return;
  }
  try {
    const { createClient } = await import("https://esm.sh/@supabase/supabase-js@2");
    supabase = createClient(config.supabaseUrl, config.supabaseAnonKey);
  } catch (error) {
    console.error("Could not load the secure editor.", error);
    message(loginMessage, "The editor could not start. Refresh and try again.", true);
    return;
  }

  $("#login-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    message(loginMessage, "Signing in…");
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: $("#email").value.trim(),
        password: $("#password").value
      });
      if (error) throw error;
      await loadEditor();
    } catch (error) {
      console.error("Admin sign-in or editor loading failed.", error);
      message(loginMessage, error.message || "Sign-in failed. Check your email and password.", true);
    }
  });

  $("#publish-button").addEventListener("click", async () => {
    try {
      await publish();
    } catch (error) {
      console.error("Could not publish birthday content.", error);
      message($("#publish-message"), error.message || "Publishing failed. Your previous content is unchanged.", true);
    }
  });

  $("#signout-button").addEventListener("click", async () => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      $("#editor-card").hidden = true;
      $("#login-card").hidden = false;
      message(loginMessage, "Signed out.");
    } catch (error) {
      console.error("Could not sign out.", error);
      message($("#publish-message"), error.message || "Sign out failed.", true);
    }
  });
}

initialize();
