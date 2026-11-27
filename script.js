const tracks = [
  { src: "./assets2/track1.mp3", title: "Flower In Hurricane", artist: "Justice" },
  { src: "./assets2/track3.mp3", title: "Anti-Hero", artist: "Taylor Swift" },
  { src: "./assets2/track2.mp3", title: "Ultraviolence", artist: "Lana Del Rey" }
];

const scene = document.getElementById("scene");
const testButton = document.getElementById("testButton");
const testPosition = document.getElementById("testPosition");
const testLabel = document.getElementById("testLabel");
const testStep = document.getElementById("testStep");
const hint = document.getElementById("hint");

const terminal = document.getElementById("terminal");
const typedText = document.getElementById("typedText");
const accessibleOutput = document.getElementById("accessibleOutput");
const imageStatus = document.getElementById("imageStatus");
const audioStatus = document.getElementById("audioStatus");

const audio = document.getElementById("audio");
const playButton = document.getElementById("playButton");
const nextButton = document.getElementById("nextButton");
const trackTitle = document.getElementById("trackTitle");
const trackCounter = document.getElementById("trackCounter");
const playerStatus = document.getElementById("playerStatus");
const seek = document.getElementById("seek");
const currentTime = document.getElementById("currentTime");
const durationLabel = document.getElementById("duration");

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

const wait = (milliseconds) =>
  new Promise((resolve) => setTimeout(resolve, milliseconds));

let state = "idle";
let trackIndex = 0;
let typingFinished = false;
let resizeTimer;
let playbackRequest = 0;

const images = Array.from(scene.querySelectorAll("img"));

function updateImageStatus() {
  const loaded = images.filter(
    (image) => image.complete && image.naturalWidth > 0
  ).length;

  const failed = images.filter(
    (image) => image.complete && image.naturalWidth === 0
  ).length;

  imageStatus.textContent =
    `Images: ${loaded}/${images.length} loaded` +
    (failed ? ` • ${failed} failed` : "");
}

images.forEach((image) => {
  image.addEventListener("load", updateImageStatus);
  image.addEventListener("error", updateImageStatus);
});

updateImageStatus();

function detectBrowser() {
  const ua = navigator.userAgent;

  if (/EdgiOS|EdgA|Edg\//.test(ua)) return "Edge";
  if (/OPR\/|Opera/.test(ua)) return "Opera";
  if (/Firefox\/|FxiOS\//.test(ua)) return "Firefox";
  if (/Chrome\/|CriOS\//.test(ua)) return "Chrome";
  if (/Safari\//.test(ua)) return "Safari";

  return "Unknown";
}

function diagnosticText() {
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;
  const visible = window.visualViewport;

  const visibleWidth = visible
    ? Math.round(visible.width)
    : viewportWidth;

  const visibleHeight = visible
    ? Math.round(visible.height)
    : viewportHeight;

  const orientation =
    viewportWidth >= viewportHeight ? "Landscape" : "Portrait";

  return [
    `Screen: ${screen.width} × ${screen.height}`,
    `Viewport: ${viewportWidth} × ${viewportHeight}`,
    `Visible: ${visibleWidth} × ${visibleHeight}`,
    `Pixel ratio: ${window.devicePixelRatio || 1}`,
    `Browser*: ${detectBrowser()}`,
    `Orientation: ${orientation}`,
    `Motion: ${reducedMotion.matches ? "Reduced" : "Enabled"}`,
    "* Browser detected from user agent"
  ].join("\n");
}

async function typeDiagnostics() {
  const text = diagnosticText();
  accessibleOutput.textContent = text;
  typedText.textContent = "";

  if (reducedMotion.matches) {
    typedText.textContent = text;
  } else {
    const node = document.createTextNode("");
    typedText.appendChild(node);

    for (const character of Array.from(text)) {
      node.appendData(character);
      await wait(character === "\n" ? 180 : 28);
    }
  }

  typingFinished = true;
  refreshDiagnostics();
}

function refreshDiagnostics() {
  if (!typingFinished) return;

  const text = diagnosticText();
  typedText.textContent = text;
  accessibleOutput.textContent = text;
}

function scheduleRefresh() {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(refreshDiagnostics, 150);
}

window.addEventListener("resize", scheduleRefresh);

if (window.visualViewport) {
  window.visualViewport.addEventListener("resize", scheduleRefresh);
}

if (reducedMotion.addEventListener) {
  reducedMotion.addEventListener("change", scheduleRefresh);
}

function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) {
    return "0:00";
  }

  const minutes = Math.floor(seconds / 60);
  const remainder = Math.floor(seconds % 60);

  return `${minutes}:${String(remainder).padStart(2, "0")}`;
}

function setAudioStatus(message) {
  playerStatus.textContent = message;
  audioStatus.textContent = `Audio: ${message}`;
}

function updatePlayButton() {
  const playing = !audio.paused && !audio.ended;

  playButton.textContent = playing ? "Pause" : "Play";
  playButton.setAttribute("aria-label", playing ? "Pause music" : "Play music");
  playButton.setAttribute("aria-pressed", String(playing));
}

function updateTimeline() {
  const validDuration =
    Number.isFinite(audio.duration) && audio.duration > 0;

  currentTime.textContent = formatTime(audio.currentTime);
  durationLabel.textContent = formatTime(audio.duration);
  seek.disabled = !validDuration;

  seek.value = validDuration
    ? (audio.currentTime / audio.duration) * 100
    : 0;
}

function loadTrack(index) {
  playbackRequest++;
  trackIndex = (index + tracks.length) % tracks.length;

  const track = tracks[trackIndex];
  audio.pause();
  audio.src = track.src;

  trackTitle.textContent = track.artist
    ? `${track.title} — ${track.artist}`
    : track.title;

  trackTitle.title = trackTitle.textContent;

  trackCounter.textContent =
    `${String(trackIndex + 1).padStart(2, "0")} / ` +
    String(tracks.length).padStart(2, "0");

  seek.value = 0;
  seek.disabled = true;
  currentTime.textContent = "0:00";
  durationLabel.textContent = "0:00";

  setAudioStatus("Loading track…");
  audio.load();
  updatePlayButton();
}

function startAudio() {
  const request = ++playbackRequest;
  setAudioStatus("Starting…");

  const promise = audio.play();

  if (promise && typeof promise.catch === "function") {
    promise.catch((error) => {
      if (request !== playbackRequest) return;
      if (error.name === "AbortError") return;

      if (error.name === "NotAllowedError") {
        setAudioStatus("Tap Play to allow audio");
      } else {
        setAudioStatus(`Cannot play ${tracks[trackIndex].src}`);
      }

      updatePlayButton();
    });
  }
}

playButton.addEventListener("click", () => {
  if (audio.paused || audio.ended) {
    startAudio();
  } else {
    playbackRequest++;
    audio.pause();
  }
});

nextButton.addEventListener("click", () => {
  loadTrack(trackIndex + 1);
  startAudio();
});

seek.addEventListener("input", () => {
  if (Number.isFinite(audio.duration) && audio.duration > 0) {
    audio.currentTime = (Number(seek.value) / 100) * audio.duration;
    updateTimeline();
  }
});

audio.addEventListener("loadedmetadata", () => {
  updateTimeline();

  if (audio.paused) {
    setAudioStatus("Ready");
  }
});

audio.addEventListener("playing", () => {
  setAudioStatus("Playing");
  updatePlayButton();
});

audio.addEventListener("pause", () => {
  if (!audio.ended && !audio.error) {
    setAudioStatus("Paused");
  }
  updatePlayButton();
});

audio.addEventListener("waiting", () => {
  if (!audio.paused) {
    setAudioStatus("Buffering…");
  }
});

audio.addEventListener("timeupdate", updateTimeline);
audio.addEventListener("durationchange", updateTimeline);

audio.addEventListener("ended", () => {
  loadTrack(trackIndex + 1);
  startAudio();
});

audio.addEventListener("error", () => {
  setAudioStatus(`Check ${tracks[trackIndex].src}`);
  updatePlayButton();
});

loadTrack(0);

function moveTestSquare() {
  return new Promise((resolve) => {
    let completed = false;
    let fallback;

    function finish() {
      if (completed) return;
      completed = true;

      clearTimeout(fallback);
      testPosition.removeEventListener("transitionend", onEnd);
      resolve();
    }

    function onEnd(event) {
      if (
        event.target === testPosition &&
        event.propertyName === "top"
      ) {
        finish();
      }
    }

    testPosition.addEventListener("transitionend", onEnd);
    fallback = setTimeout(finish, reducedMotion.matches ? 50 : 1800);
    scene.classList.add("is-reading");
  });
}

testButton.addEventListener("click", async () => {
  if (state === "idle") {
    state = "active";
    startAudio();

    scene.classList.add("is-active");
    testLabel.textContent = "CONTINUE";
    testStep.textContent = "02 / 02";
    testButton.setAttribute("aria-label", "Continue to display diagnostics");

    hint.textContent = "Tap again to run the display sequence.";
    return;
  }

  if (state !== "active") return;

  state = "running";
  scene.classList.add("is-running");
  testButton.setAttribute("aria-disabled", "true");
  testButton.setAttribute("aria-label", "Display test running");

  testLabel.textContent = "RENDER TEST";
  testStep.textContent = "RUNNING";
  hint.textContent = "Preparing display diagnostics…";

  await wait(2000);
  await moveTestSquare();

  terminal.hidden = false;

  await new Promise((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(resolve));
  });

  terminal.classList.add("is-visible");

  await wait(reducedMotion.matches ? 0 : 500);
  await typeDiagnostics();

  state = "finished";
  testStep.textContent = "COMPLETE";
  testButton.setAttribute("aria-label", "Display sequence complete");
});