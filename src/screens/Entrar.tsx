import { useState } from 'preact/hooks';
import { Logo, Marca } from '../components/Icone';
import { sb, temNuvem } from '../lib/supabase';
import { ir } from '../lib/hooks';
import { problemaSenha, traduzirErroAuth, VERSAO_PRIVACIDADE } from '../lib/senha';

export function usarSemConta() { localStorage.setItem('tompero:local', '1'); }

export function CampoSenha({ rotulo, valor, onInput, novo = false }: { rotulo: string; valor: string; onInput: (v: string) => void; novo?: boolean }) {
  const [ver, setVer] = useState(false);
  return <label class="campo"><span>{rotulo}</span>
    <div style={{ display: 'flex', gap: 8 }}>
      <input type={ver ? 'text' : 'password'} required minLength={novo ? 8 : undefined} autoComplete={novo ? 'new-password' : 'current-password'} value={valor} onInput={(e) => onInput((e.target as HTMLInputElement).value)} style={{ flex: 1 }} />
      <button type="button" class="btn pequeno ghost" style={{ minHeight: 48 }} aria-pressed={ver} onClick={() => setVer(!ver)}>{ver ? 'Ocultar' : 'Mostrar'}</button>
    </div>
  </label>;
}

export function Entrar() {
  const [modo, setModo] = useState<'entrar' | 'criar'>(localStorage.getItem('tompero:ultimoEmail') ? 'entrar' : 'criar');
  const [email, setEmail] = useState(localStorage.getItem('tompero:ultimoEmail') ?? '');
  const [senha, setSenha] = useState('');
  const [senha2, setSenha2] = useState('');
  const [nome, setNome] = useState('');
  const [aceite, setAceite] = useState(false);
  const [erro, setErro] = useState('');
  const [info, setInfo] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [esqueci, setEsqueci] = useState(false);

  async function enviar(e: Event) {
    e.preventDefault(); setErro(''); setInfo('');
    if (!sb) return;
    if (modo === 'criar') {
      const p = problemaSenha(senha); if (p) { setErro(p); return; }
      if (senha !== senha2) { setErro('As senhas não conferem.'); return; }
      if (!aceite) { setErro('Para criar a conta, leia e aceite o aviso de privacidade.'); return; }
    }
    setOcupado(true);
    localStorage.setItem('tompero:ultimoEmail', email.trim());
    if (modo === 'criar') {
      if (nome.trim()) localStorage.setItem('tompero:nomePendente', nome.trim());
      const { data, error } = await sb.auth.signUp({ email: email.trim(), password: senha, options: { data: { nome: nome.trim(), consentimento: { em: new Date().toISOString(), versao: VERSAO_PRIVACIDADE } } } });
      setOcupado(false);
      if (error) { setErro(traduzirErroAuth(error.message)); return; }
      if (!data.session) { setInfo('Conta criada, mas o projeto ainda exige confirmação por e-mail. Avise o responsável pelo app para liberar o acesso.'); return; }
    } else {
      const { error } = await sb.auth.signInWithPassword({ email: email.trim(), password: senha });
      setOcupado(false);
      if (error) { setErro(traduzirErroAuth(error.message)); return; }
    }
    localStorage.removeItem('tompero:local');
    ir('/');
  }

  const aba = (m: 'entrar' | 'criar', t: string) => <button type="button" aria-pressed={modo === m} onClick={() => { setModo(m); setErro(''); setInfo(''); }} style={{ flex: 1, minHeight: 40, border: 0, borderRadius: 10, fontWeight: 600, cursor: 'pointer', background: modo === m ? '#fff' : 'transparent', color: modo === m ? 'var(--txt)' : 'var(--mudo)', boxShadow: modo === m ? '0 1px 2px rgba(30,27,24,.12)' : 'none' }}>{t}</button>;

  return <main class="tela sem-nav" style={{ gap: 18 }}>
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, padding: '32px 0 4px' }}>
      <Logo s={80} /><Marca tam={40} /><p class="mudo" style={{ margin: 0 }}>Falta tompero? Aqui não.</p>
    </div>
    {!temNuvem && <div class="aviso">A conta na nuvem ainda não foi configurada. Você pode usar o app normalmente; os dados ficam só neste aparelho.</div>}
    {temNuvem && <form class="card pad" style={{ display: 'flex', flexDirection: 'column', gap: 14 }} onSubmit={enviar}>
      <div style={{ display: 'flex', gap: 4, padding: 4, background: 'var(--cinza)', borderRadius: 14 }}>{aba('entrar', 'Entrar')}{aba('criar', 'Criar conta')}</div>
      <label class="campo"><span>E-mail</span><input type="email" required autoComplete="email" value={email} onInput={(e) => setEmail((e.target as HTMLInputElement).value)} placeholder="voce@email.com" /></label>
      {modo === 'criar' && <label class="campo"><span>Como quer ser chamado?</span><input value={nome} autoComplete="given-name" onInput={(e) => setNome((e.target as HTMLInputElement).value)} placeholder="Seu nome" /></label>}
      <CampoSenha rotulo="Senha" valor={senha} onInput={setSenha} novo={modo === 'criar'} />
      {modo === 'criar' && <>
        <span class="peq mudo" style={{ marginTop: -8 }}>Pelo menos 8 caracteres, com letras e números.</span>
        <CampoSenha rotulo="Repita a senha" valor={senha2} onInput={setSenha2} novo />
        <label class="check" style={{ borderBottom: 0, alignItems: 'flex-start' }}>
          <input type="checkbox" checked={aceite} onChange={(e) => setAceite((e.target as HTMLInputElement).checked)} style={{ marginTop: 2 }} />
          <span class="peq">Li e concordo com o <a href="#/privacidade">aviso de privacidade</a>: o Tômpero guarda meu nome, e-mail e o que eu cadastrar para sincronizar entre aparelhos.</span>
        </label>
      </>}
      <button class="btn" disabled={ocupado}>{ocupado ? 'Aguarde…' : modo === 'criar' ? 'Criar conta' : 'Entrar'}</button>
      {modo === 'entrar' && <button type="button" class="btn txt" onClick={() => setEsqueci(!esqueci)}>Esqueci a senha</button>}
      {esqueci && modo === 'entrar' && <p class="peq mudo" style={{ margin: 0 }}>Se você estiver conectado em outro aparelho, troque a senha em Perfil. Se não, fale com o responsável pelo app para redefinir.</p>}
      <p class="peq mudo" style={{ margin: 0 }}>Você entra uma vez em cada aparelho; depois o Tômpero lembra de você.</p>
    </form>}
    {erro && <p class="aviso" role="alert" style={{ margin: 0 }}>{erro}</p>}
    {info && <p class="aviso" role="status" style={{ margin: 0 }}>{info}</p>}
    <button class="btn ghost" onClick={() => { usarSemConta(); ir('/'); }}>Usar sem conta (só neste aparelho)</button>
    <a href="#/privacidade" class="peq" style={{ textAlign: 'center' }}>Aviso de privacidade</a>
  </main>;
}
