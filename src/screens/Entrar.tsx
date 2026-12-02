import { useState } from 'preact/hooks';
import { Logo, Marca } from '../components/Icone';
import { sb, temNuvem } from '../lib/supabase';
import { salvar, db } from '../lib/db';
import { ir } from '../lib/hooks';
import { sincronizar } from '../lib/sync';
import type { Perfil } from '../lib/types';

export function usarSemConta() { localStorage.setItem('tompero:local', '1'); }

export function Entrar() {
  const [etapa, setEtapa] = useState<1 | 2>(1);
  const [email, setEmail] = useState('');
  const [codigo, setCodigo] = useState('');
  const [nome, setNome] = useState('');
  const [erro, setErro] = useState('');
  const [ocupado, setOcupado] = useState(false);
  async function enviar(e: Event) {
    e.preventDefault(); setErro('');
    if (!sb) return;
    setOcupado(true);
    if (nome.trim()) localStorage.setItem('tompero:nomePendente', nome.trim());
    const { error } = await sb.auth.signInWithOtp({ email: email.trim(), options: { shouldCreateUser: true, emailRedirectTo: location.origin + location.pathname } });
    setOcupado(false);
    if (error) setErro(error.message.includes('rate') ? 'Muitas tentativas seguidas. Espere um minuto e tente de novo.' : 'Não foi possível enviar o código. Confira o e-mail.');
    else setEtapa(2);
  }
  async function confirmar(e: Event) {
    e.preventDefault(); setErro('');
    if (!sb) return;
    setOcupado(true);
    const { data, error } = await sb.auth.verifyOtp({ email: email.trim(), token: codigo.trim(), type: 'email' });
    if (error || !data.session) { setOcupado(false); setErro('Código inválido ou vencido. Peça outro.'); return; }
    localStorage.removeItem('tompero:local');
    await sincronizar();
    const p = (await db.config.get('perfil')) as Perfil | undefined;
    const n = nome.trim() || p?.nome || (data.user?.user_metadata as any)?.nome || '';
    if (!p || (nome.trim() && p.nome !== nome.trim())) await salvar('config', { id: 'perfil', nome: n, email: email.trim(), fotoId: p?.fotoId, alteradoEm: Date.now() } as Perfil);
    if (nome.trim()) await sb.auth.updateUser({ data: { nome: nome.trim() } });
    await sincronizar();
    setOcupado(false);
    ir('/');
  }
  return <main class="tela sem-nav" style={{ gap: 18 }}>
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, padding: '40px 0 8px' }}>
      <Logo s={80} /><Marca tam={40} /><p class="mudo" style={{ margin: 0 }}>Falta tompero? Aqui não.</p>
    </div>
    {!temNuvem && <div class="aviso">A conta na nuvem ainda não foi configurada. Você pode usar o app normalmente; os dados ficam só neste aparelho.</div>}
    {temNuvem && etapa === 1 && <form class="card pad" style={{ display: 'flex', flexDirection: 'column', gap: 14 }} onSubmit={enviar}>
      <div style={{ fontWeight: 600 }}>Entrar com seu e-mail</div>
      <label class="campo"><span>E-mail</span><input type="email" required autoComplete="email" value={email} onInput={(e) => setEmail((e.target as HTMLInputElement).value)} placeholder="voce@email.com" /></label>
      <label class="campo"><span>Como quer ser chamado? <span class="mudo" style={{ fontWeight: 400 }}>(primeiro acesso)</span></span><input value={nome} autoComplete="given-name" onInput={(e) => setNome((e.target as HTMLInputElement).value)} placeholder="Seu nome" /></label>
      <button class="btn" disabled={ocupado}>{ocupado ? 'Enviando…' : 'Enviar link de acesso'}</button>
      <p class="peq mudo" style={{ margin: 0 }}>Sem senha: a cada acesso enviamos um link novo para o seu e-mail.</p>
    </form>}
    {temNuvem && etapa === 2 && <form class="card pad" style={{ display: 'flex', flexDirection: 'column', gap: 14 }} onSubmit={confirmar}>
      <div style={{ fontWeight: 600 }}>Link enviado para {email}</div>
      <p class="peq" style={{ margin: 0 }}>Abra o e-mail <strong>neste aparelho</strong> e toque em “Sign in”. O Tômpero abre já conectado. Não chegou? Veja a caixa de spam.</p>
      <label class="campo"><span>Ou digite o código, se o e-mail trouxer um</span><input inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6,8}" maxLength={8} value={codigo} onInput={(e) => setCodigo((e.target as HTMLInputElement).value.replace(/\D/g, ''))} style={{ fontSize: 24, letterSpacing: 8, textAlign: 'center' }} /></label>
      <button class="btn" disabled={ocupado || codigo.length < 6}>{ocupado ? 'Entrando…' : 'Entrar com código'}</button>
      <button type="button" class="btn txt" onClick={() => { setEtapa(1); setCodigo(''); }}>Trocar e-mail ou reenviar</button>
    </form>}
    {erro && <p class="aviso" role="alert" style={{ margin: 0 }}>{erro}</p>}
    <button class="btn ghost" onClick={() => { usarSemConta(); ir('/'); }}>Usar sem conta (só neste aparelho)</button>
  </main>;
}
