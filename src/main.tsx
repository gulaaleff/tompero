import { render } from 'preact';
import { App } from './app';
import './theme.css';
import { iniciarSync, sincronizar } from './lib/sync';
import { sb } from './lib/supabase';
import { salvar } from './lib/db';
import { db } from './lib/db';
import { registerSW } from 'virtual:pwa-register';

registerSW({ immediate: true });
navigator.storage?.persist?.().catch(() => {});
db.open().then(() => iniciarSync());

// Volta dos links enviados por e-mail (confirmação de cadastro e nova senha): aplica o nome informado e limpa o endereço
if (sb) {
  sb.auth.onAuthStateChange(async (ev, s) => {
    if (ev === 'PASSWORD_RECOVERY') {
      // Veio do link "Esqueci a senha": leva direto para criar a senha nova
      sessionStorage.setItem('tompero:recuperacao', String(Date.now()));
      localStorage.removeItem('tompero:local');
      history.replaceState(null, '', location.pathname + '#/nova-senha');
      dispatchEvent(new HashChangeEvent('hashchange'));
    }
    if ((ev === 'SIGNED_IN' || ev === 'PASSWORD_RECOVERY') && s) {
      localStorage.removeItem('tompero:local');
      if (/access_token|error_description/.test(location.hash)) history.replaceState(null, '', location.pathname + '#/');
      const pend = localStorage.getItem('tompero:nomePendente');
      await sincronizar();
      const p: any = await db.config.get('perfil');
      if (pend || !p) {
        await salvar('config', { id: 'perfil', nome: pend || p?.nome || (s.user.user_metadata as any)?.nome || '', email: s.user.email, fotoId: p?.fotoId, alteradoEm: Date.now() });
        if (pend) await sb!.auth.updateUser({ data: { nome: pend } });
        localStorage.removeItem('tompero:nomePendente');
        sincronizar();
      }
    }
  });
}
render(<App />, document.getElementById('app')!);
