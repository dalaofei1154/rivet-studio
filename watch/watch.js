const video = document.querySelector('video');
for (const button of document.querySelectorAll('[data-time]')) {
  button.addEventListener('click', () => {
    video.currentTime = Number(button.dataset.time);
    video.play().catch(() => video.focus());
  });
}
