// The frame rots in 1 minute while its video plays (home.js calls rot). It stays rotten until the page loads again, also when
// the other video plays. The pictures load only after the click. Without them, the frame is only darker
const ROT_TIME = 60000;
const rotting = new Map(); // for each .video: the time it has rotted, and its canvas

/** The frame and its 8 rotten pictures, in the width that the browser chose for the frame. Tries again until all are there. */
async function rotPictures(box, whole) {
  for (let wait = 1000; ; wait = Math.min(2 * wait, 60000)) {
    try {
      await whole.decode();
      const end = whole.currentSrc.match(/-\d+\.webp$/)[0];
      const rotten = await Promise.all(box.dataset.rot.split(' ').map(async name => {
        const picture = Object.assign(new Image(), { src: name + end });
        await picture.decode();
        return picture;
      }));
      return { pictures: [whole, ...rotten], width: parseInt(end.slice(1)) };
    } catch { await new Promise(done => setTimeout(done, wait)); }
  }
}

async function rotCanvas(box, whole, state) {
  const { pictures, width } = await rotPictures(box, whole);
  const canvas = Object.assign(document.createElement('canvas'), { width, height: Math.round(width * whole.getAttribute('height') / whole.getAttribute('width')) });
  const pen = canvas.getContext('2d');
  // 2 pictures mixed. "lighter" adds them, so that the broken edges stay open
  state.draw = () => {
    const at = state.time / ROT_TIME * (pictures.length - 1), i = Math.min(pictures.length - 2, Math.floor(at));
    for (const [picture, part, way] of [[pictures[i], i + 1 - at, 'copy'], [pictures[i + 1], at - i, 'lighter']]) {
      pen.globalCompositeOperation = way;
      pen.globalAlpha = part;
      pen.drawImage(picture, 0, 0, canvas.width, canvas.height);
    }
  };
  state.draw();
  whole.after(canvas);
  whole.style.visibility = 'hidden';
}

function rot(box) {
  const whole = box.querySelector(':scope > img');
  if (!rotting.has(box)) rotting.set(box, { time: 0 });
  const state = rotting.get(box);
  let before = performance.now();
  const timer = setInterval(() => {
    const now = performance.now(), passed = now - before;
    before = now;
    if (!box.querySelector('iframe') || state.time >= ROT_TIME) return clearInterval(timer);
    if (state.draw) {
      state.time = Math.min(ROT_TIME, state.time + passed);
      state.draw();
    } else if (!state.loading && whole.offsetParent) { // an upright phone shows no frame while the video plays
      state.loading = true;
      rotCanvas(box, whole, state);
    }
  }, 100);
}
