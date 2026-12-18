// The anatomy plate and its landmark labels share the image's coordinate system.
const landmarks = [...document.querySelectorAll('.landmark')];
let currentLandmark = 1;
function focusStructure(index) {
  currentLandmark = (index + landmarks.length) % landmarks.length;
  landmarks.forEach((button, i) => button.setAttribute('aria-pressed', i === currentLandmark));
  const selected = landmarks[currentLandmark];
  document.getElementById('part-name').textContent = selected.textContent;
  document.getElementById('part-description').textContent = selected.dataset.note;
}
landmarks.forEach((button, i) => button.addEventListener('click', () => focusStructure(i)));
document.getElementById('previous-part').onclick = () => focusStructure(currentLandmark - 1);
document.getElementById('next-part').onclick = () => focusStructure(currentLandmark + 1);
focusStructure(currentLandmark);
