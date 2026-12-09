export function mountAuthorMenu() {
  const launcher = document.querySelector('#cabin-author');
  const dialog = document.querySelector('#author-dialog');
  const choices = [...dialog.querySelectorAll('.author-switch button')];

  function showSection(id) {
    for (const choice of choices) {
      const panel = choice.getAttribute('aria-controls');
      const active = id === panel;
      choice.setAttribute('aria-pressed', String(active));
      document.getElementById(panel).hidden = !active;
    }
    dialog.scrollTop = 0;
  }

  for (const choice of choices) {
    choice.addEventListener('click', () => showSection(choice.getAttribute('aria-controls')));
  }
  launcher.addEventListener('click', () => {
    showSection('author-sponsor');
    dialog.showModal();
  });
}
