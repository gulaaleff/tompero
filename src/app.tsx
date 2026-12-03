import { useEffect } from 'preact/hooks';
import { useRota, useSessao, ir } from './lib/hooks';
import { temNuvem, emRecuperacao } from './lib/supabase';
import { Toast } from './components/ui';
import { Bancada } from './screens/Bancada';
import { Explorar } from './screens/Explorar';
import { Catalogo } from './screens/Catalogo';
import { Caderno, Favoritos } from './screens/Caderno';
import { Ficha } from './screens/Ficha';
import { Editar } from './screens/Editar';
import { Porcoes } from './screens/Porcoes';
import { Banquetes, Banquete } from './screens/Banquete';
import { Feiras, Feira } from './screens/Feira';
import { Entrar } from './screens/Entrar';
import { Perfil } from './screens/Perfil';
import { Ajustes } from './screens/Ajustes';
import { Cozinhar } from './screens/Cozinhar';
import { Compartilhado } from './screens/Compartilhado';
import { Privacidade } from './screens/Privacidade';
import { NovaSenha } from './screens/NovaSenha';

function Tela({ rota }: { rota: string }) {
  const p = rota.split('?')[0].split('/').filter(Boolean).map(decodeURIComponent);
  switch (p[0]) {
    case undefined: return <Bancada />;
    case 'explorar': return <Explorar />;
    case 'catalogo': return <Catalogo id={p[1]} />;
    case 'caderno': return p[1] === 'favoritos' ? <Favoritos /> : <Caderno />;
    case 'nova': return <Editar />;
    case 'receita': return p[2] === 'editar' ? <Editar id={p[1]} /> : <Ficha id={p[1]} />;
    case 'porcoes': return <Porcoes id={p[1]} />;
    case 'cozinhar': return <Cozinhar id={p[1]} />;
    case 'banquete': return p[1] ? <Banquete id={p[1]} /> : <Banquetes />;
    case 'feira': return p[1] ? <Feira id={p[1]} /> : <Feiras />;
    case 'entrar': return <Entrar />;
    case 'perfil': return <Perfil />;
    case 'ajustes': return <Ajustes />;
    case 's': return <Compartilhado code={p[1]} />;
    case 'privacidade': return <Privacidade />;
    case 'nova-senha': return <NovaSenha />;
    default: return <Bancada />;
  }
}

export function App() {
  const rota = useRota();
  const sessao = useSessao();
  const local = localStorage.getItem('tompero:local') === '1';
  const publica = rota.startsWith('/s/') || rota.startsWith('/entrar') || rota.startsWith('/privacidade') || rota.startsWith('/nova-senha') || /access_token/.test(rota);
  const precisaEntrar = temNuvem && sessao === null && !local && !publica;
  useEffect(() => { if (precisaEntrar) ir('/entrar'); }, [precisaEntrar]);
  if (temNuvem && sessao === undefined && !publica && !emRecuperacao()) return null;
  // Entrou pelo link de nova senha: só libera o app depois de criar a senha
  if (temNuvem && sessao && emRecuperacao()) return <><NovaSenha /><Toast /></>;
  return <><Tela rota={precisaEntrar ? '/entrar' : rota} key={rota} /><Toast /></>;
}
