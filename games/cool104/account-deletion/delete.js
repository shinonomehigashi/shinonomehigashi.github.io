// Set both public values only after the dedicated deletion function is verified.
(() => {
  const clientId = '';
  const project = '';
  if (!clientId || !project) return;
  const el = id => document.getElementById(id);
  const say = (ja, en) => { el('status').textContent = document.documentElement.lang === 'ja' ? ja : en; };
  const endpoint = 'https://asia-northeast1-' + project + '.cloudfunctions.net/deleteRanking';
  const post = body => fetch(endpoint, {
    method: 'POST', headers: {'X-Requested-With': 'Cool104'},
    credentials: 'omit', redirect: 'error', cache: 'no-store',
    body: new URLSearchParams(body), signal: AbortSignal.timeout(60000)
  });
  let ticket = '';
  function reset() {
    ticket = '';
    el('profile').textContent = '';
    el('confirm').hidden = true;
    el('verify').disabled = false;
    say('', '');
  }
  function failed() {
    reset();
    say('完了を確認できません。通信とプロフィールを確認して、再度お試しください。', 'Could not confirm completion. Check your connection and profile, then try again.');
  }
  el('offline').hidden = true;
  el('online').hidden = false;
  el('cancel').onclick = reset;
  el('erase').onclick = async () => {
    if (!ticket) return;
    const proof = ticket;
    ticket = '';
    el('confirm').hidden = true;
    say('削除中…', 'Deleting…');
    try {
      const res = await post({ticket: proof, confirm: 'DELETE'});
      if (!res.ok || await res.text() !== 'deleted') throw Error();
      reset();
      say('Cool104 のランキング記録とアカウントを削除しました。', 'Cool104 scores and account deleted.');
    } catch { failed(); }
  };
  async function verified(result) {
    try {
      if (!result.code) throw Error();
      const res = await post({code: result.code});
      if (res.status === 404) {
        reset();
        say('このプロフィールに対応するランキングアカウントが見つかりません。', 'No ranking account found for this profile.');
        return;
      }
      if (!res.ok) throw Error();
      const data = await res.json();
      if (!data.ticket) throw Error();
      ticket = data.ticket;
      el('profile').textContent = data.name || 'Cool104';
      el('confirm').hidden = false;
      say('', '');
      el('cancel').focus();
    } catch { failed(); }
  }
  const sdk = document.createElement('script');
  sdk.src = 'https://accounts.google.com/gsi/client';
  sdk.onerror = () => say('本人確認を読み込めません。再読み込みしてください。', 'Unable to load verification. Reload the page.');
  sdk.onload = () => {
    const googleClient = google.accounts.oauth2.initCodeClient({
      client_id: clientId, scope: 'https://www.googleapis.com/auth/games_lite',
      ux_mode: 'popup', select_account: true, include_granted_scopes: false,
      callback: verified, error_callback: failed
    });
    el('verify').onclick = () => {
      el('verify').disabled = true;
      say('本人確認中…', 'Verifying…');
      try { googleClient.requestCode(); } catch { failed(); }
    };
    reset();
  };
  document.head.appendChild(sdk);
})();
