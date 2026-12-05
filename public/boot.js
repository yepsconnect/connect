// Runs before the first paint. A home-screen app opens at its start_url, so reopen the last room
// with a real navigation: the server then renders the join screen and no create-call text flashes.
try {
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const lastRoom = localStorage.getItem('connect-last-room');
  if (standalone && location.pathname === '/' && !location.hash && /^[\w-]{24}$/.test(lastRoom || '')) location.replace(`/room/${lastRoom}`);
} catch {}
