const DAYS = Array.from({ length: 7 }, (_, index) => index + 1);
const RACE_YEAR = 2027;
const $ = (selector) => document.querySelector(selector);
let supabase;

function message(element, text, isError = false) {
  element.textContent = text;
  element.classList.toggle("error", isError);
}

function dayDate(day) {
  return `${RACE_YEAR}-01-${String(day).padStart(2, "0")}`;
}

function setupEditor(days, questions, keys) {
  const dayRows = new Map((days || []).map((row) => [row.day_number, row]));
  const questionRows = new Map((questions || []).map((row) => [row.question_number, row]));
  const answerRows = new Map((keys || []).map((row) => [row.question_number, row]));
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
    const answers = answerRows.get(number)?.accepted_answers || [];
    return `<article class="admin-question">
      <h3>QUESTION ${number}</h3>
      <div class="admin-form-grid">
        <div class="admin-field full"><label for="question-${number}">QUESTION FOR JOSEPH</label><textarea id="question-${number}" placeholder="Type the question…">${escapeHtml(question.prompt || "")}</textarea></div>
        <div class="admin-field full"><label for="answers-${number}">ACCEPTED ANSWERS (PRIVATE)</label><input id="answers-${number}" type="text" value="${escapeAttribute(answers.join(", "))}" placeholder="Answer, another accepted answer"></div>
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

async function loadEditor() {
  const [daysResult, questionsResult, answersResult] = await Promise.all([
    supabase.from("day_content").select("*").order("day_number"),
    supabase.from("birthday_questions").select("*").order("question_number"),
    supabase.from("birthday_answer_keys").select("*").order("question_number")
  ]);
  if (daysResult.error) throw daysResult.error;
  if (questionsResult.error) throw questionsResult.error;
  if (answersResult.error) throw answersResult.error;
  setupEditor(daysResult.data, questionsResult.data, answersResult.data);
  $("#login-card").hidden = true;
  $("#editor-card").hidden = false;
}

function splitAnswers(value) {
  return [...new Set(value.split(/[,，、|]/).map((answer) => answer.trim()).filter(Boolean))];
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
  const answers = [1, 2, 3].map((questionNumber) => ({
    question_number: questionNumber,
    accepted_answers: splitAnswers($(`#answers-${questionNumber}`).value)
  }));
  const dayResult = await supabase.from("day_content").upsert(days, { onConflict: "day_number" });
  if (dayResult.error) throw dayResult.error;
  const questionResult = await supabase.from("birthday_questions").upsert(questions, { onConflict: "question_number" });
  if (questionResult.error) throw questionResult.error;
  const answerResult = await supabase.from("birthday_answer_keys").upsert(answers, { onConflict: "question_number" });
  if (answerResult.error) throw answerResult.error;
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
