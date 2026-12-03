import { Topo } from '../components/ui';
import { VERSAO_PRIVACIDADE } from '../lib/senha';

const S = ({ t, children }: { t: string; children: any }) => <section style={{ display: 'flex', flexDirection: 'column', gap: 6 }}><h2>{t}</h2>{children}</section>;

export function Privacidade() {
  return <main class="tela sem-nav" style={{ lineHeight: 1.55 }}>
    <Topo titulo="Aviso de privacidade" padrao="/entrar" />
    <p class="peq mudo" style={{ margin: 0 }}>Versão {VERSAO_PRIVACIDADE}. Este aviso segue a Lei Geral de Proteção de Dados (Lei nº 13.709/2018).</p>
    <S t="Quem cuida dos dados"><p style={{ margin: 0 }}>O Tômpero é um projeto pessoal, sem fins comerciais. O responsável (controlador) pode ser contatado pela página do projeto: <a href="https://github.com/gulaaleff/tompero/issues" target="_blank" rel="noopener">github.com/gulaaleff/tompero</a>.</p></S>
    <S t="Quais dados guardamos">
      <ul style={{ margin: 0, paddingLeft: 18 }}>
        <li><strong>Conta:</strong> nome, e-mail e senha. A senha é guardada só em forma cifrada (hash) pelo serviço de login; ninguém consegue lê-la.</li>
        <li><strong>O que você cadastra:</strong> receitas, fotos, coleções, eventos, listas de compras e ajustes.</li>
        <li><strong>Registro do aceite:</strong> data e versão deste aviso.</li>
      </ul>
      <p style={{ margin: 0 }}>Não coletamos localização, contatos, dados de pagamento nem dados de navegação. Não há anúncios, rastreamento ou análise de uso.</p>
    </S>
    <S t="Para quê"><p style={{ margin: 0 }}>Para você entrar na sua conta, ver o mesmo caderno em qualquer aparelho e gerar links de compartilhamento quando pedir. Os dados não são vendidos nem usados para outra finalidade. A base legal é o seu consentimento e a prestação do serviço que você solicita (art. 7º, I e V).</p></S>
    <S t="Onde ficam e com quem são compartilhados">
      <ul style={{ margin: 0, paddingLeft: 18 }}>
        <li><strong>Supabase</strong> (login, banco de dados e fotos), que atua como operador e guarda os dados em servidores nos Estados Unidos (transferência internacional, art. 33).</li>
        <li><strong>Serviço de envio de e-mail</strong>, que recebe apenas o seu endereço para entregar os e-mails de confirmação de cadastro e de nova senha. O Tômpero não manda propaganda.</li>
        <li><strong>No seu aparelho</strong>, uma cópia para o app funcionar sem internet.</li>
        <li>Para buscar e traduzir receitas, o app consulta TheMealDB, MyMemory e Wikimedia Commons enviando apenas o termo da busca ou o texto da receita, nunca dados pessoais.</li>
        <li><strong>Links compartilhados:</strong> quem tiver o link vê apenas aquela receita ou lista. Você pode desativar o link a qualquer momento no Perfil.</li>
      </ul>
    </S>
    <S t="Como protegemos">
      <ul style={{ margin: 0, paddingLeft: 18 }}>
        <li>Conexão sempre criptografada (HTTPS).</li>
        <li>Cada conta só acessa os próprios dados, por regras de acesso no banco.</li>
        <li>Senha com pelo menos 8 caracteres, com letras e números, guardada cifrada.</li>
      </ul>
    </S>
    <S t="Seus direitos (art. 18)">
      <ul style={{ margin: 0, paddingLeft: 18 }}>
        <li><strong>Acessar e levar seus dados:</strong> Perfil › Exportar backup.</li>
        <li><strong>Corrigir:</strong> edite nome, receitas e demais dados a qualquer momento.</li>
        <li><strong>Excluir e revogar o consentimento:</strong> Perfil › Excluir conta e todos os dados. A exclusão é imediata e definitiva.</li>
        <li>Para qualquer outro pedido, use o contato acima.</li>
      </ul>
    </S>
    <S t="Por quanto tempo"><p style={{ margin: 0 }}>Enquanto a conta existir. Ao excluir a conta, os dados saem do servidor na hora. A cópia no aparelho é apagada junto; em outros aparelhos, some ao sair da conta ou limpar os dados do navegador.</p></S>
  </main>;
}
