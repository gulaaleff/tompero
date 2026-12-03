import { useEffect, useState } from 'preact/hooks';
import { Logo, Marca, Icone } from '../components/Icone';
import { sb, temNuvem } from '../lib/supabase';
import { ir } from '../lib/hooks';

export function usarSemConta() { localStorage.setItem('tompero:local', '1'); }

const REMETENTE = 'noreply@mail.app.supabase.io';

export function Entrar() {
  const [etapa, setEtapa] = useState<1 | 2>(1);
  const [email, setEmail] = useState(localStorage.getItem('tompero:ultimoEmail') ?? '');
  const [nome, setNome] = useState('');
  const [erro, setErro] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [espera, setEspera] = useState(0);
  useEffect(() => { if (espera <= 0) return; const t = setTimeout(() => setEspera(espera - 1), 1000); return () => clearTimeout(t); }, [espera]);

  async function enviar(e?: Event) {
    e?.preventDefault(); setErro('');
    if (!sb) return;
    setOcupado(true);
    if (nome.trim()) localStorage.setItem('tompero:nomePendente', nome.trim());
    localStorage.setItem('tompero:ultimoEmail', email.trim());
    const { error } = await sb.auth.signInWithOtp({ email: email.trim(), options: { shouldCreateUser: true, emailRedirectTo: location.origin + location.pathname } });
    setOcupado(false);
    if (error) {
      const m = error.message.toLowerCase();
      setErro(m.includes('rate') || m.includes('limit') || error.status === 429
        ? 'Limite de envios atingido. Espere alguns minutos antes de pedir outro link.'
        : m.includes('not authorized') || m.includes('not allowed')
          ? 'Este e-mail ainda não está liberado para receber o link de acesso.'
          : 'Não foi possível enviar o link. Confira o e-mail digitado.');
    } else { setEtapa(2); setEspera(60); }
  }

  return <main class="tela sem-nav" style={{ gap: 18 }}>
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, padding: '40px 0 8px' }}>
      <Logo s={80} /><Marca tam={40} /><p class="mudo" style={{ margin: 0 }}>Falta tompero? Aqui não.</p>
    </div>
    {!temNuvem && <div class="aviso">A conta na nuvem ainda não foi configurada. Você pode usar o app normalmente; os dados ficam só neste aparelho.</div>}

    {temNuvem && etapa === 1 && <form class="card pad" style={{ display: 'flex', flexDirection: 'column', gap: 14 }} onSubmit={enviar}>
      <h2 style={{ fontSize: 18 }}>Entrar no Tômpero</h2>
      <label class="campo"><span>E-mail</span><input type="email" required autoComplete="email" value={email} onInput={(e) => setEmail((e.target as HTMLInputElement).value)} placeholder="voce@email.com" /></label>
      <label class="campo"><span>Como quer ser chamado? <span class="mudo" style={{ fontWeight: 400 }}>(só no primeiro acesso)</span></span><input value={nome} autoComplete="given-name" onInput={(e) => setNome((e.target as HTMLInputElement).value)} placeholder="Seu nome" /></label>
      <button class="btn" disabled={ocupado}>{ocupado ? 'Enviando…' : 'Receber link de acesso'}</button>
      <ul class="peq mudo" style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 4 }}>
        <li>Não tem senha: você recebe um link por e-mail e toca nele para entrar.</li>
        <li>É só uma vez em cada aparelho. Depois o Tômpero lembra de você.</li>
      </ul>
    </form>}

    {temNuvem && etapa === 2 && <section class="card pad" style={{ display: 'flex', flexDirection: 'column', gap: 14 }} aria-live="polite">
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <div style={{ width: 48, height: 48, borderRadius: 14, background: 'var(--pri-suave)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><Icone n="chat" s={24} cor="var(--pri)" /></div>
        <div><h2 style={{ fontSize: 18 }}>Confira seu e-mail</h2><div class="peq mudo">Enviamos o link para {email}</div></div>
      </div>
      <div style={{ background: 'var(--fundo)', borderRadius: 12, padding: 12, display: 'flex', flexDirection: 'column', gap: 6, fontSize: 14 }}>
        <div><span class="mudo">De:</span> <strong>Supabase</strong> ({REMETENTE})</div>
        <div><span class="mudo">Assunto:</span> <strong>Your sign-in link</strong></div>
        <div class="peq mudo">O e-mail vem em inglês porque é enviado pelo serviço de login que o Tômpero usa.</div>
      </div>
      <ol class="peq" style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 4 }}>
        <li>Abra o e-mail <strong>neste aparelho</strong>.</li>
        <li>Toque em <strong>“Sign in”</strong>. O Tômpero abre já conectado.</li>
        <li>Não chegou em alguns minutos? Olhe o spam ou lixo eletrônico.</li>
      </ol>
      <button class="btn ghost" disabled={ocupado || espera > 0} onClick={() => enviar()}>{espera > 0 ? `Reenviar link em ${espera}s` : ocupado ? 'Enviando…' : 'Reenviar link'}</button>
      <button class="btn txt" onClick={() => { setEtapa(1); setErro(''); }}>Usar outro e-mail</button>
    </section>}

    {erro && <p class="aviso" role="alert" style={{ margin: 0 }}>{erro}</p>}
    <button class="btn ghost" onClick={() => { usarSemConta(); ir('/'); }}>Usar sem conta (só neste aparelho)</button>
  </main>;
}
